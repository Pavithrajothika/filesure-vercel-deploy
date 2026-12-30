import Fuse from 'fuse.js';
import { validateQuery } from './validation.js';

// Lower number ranks higher.
export const TIERS = {
  EXACT_CIN: 0,
  EXACT_NAME: 1,
  EXACT_OLD_NAME: 2,
  PARTIAL_NAME: 3,
  PARTIAL_OLD_NAME: 4,
  PARTIAL_CIN: 5,
  FUZZY_NAME: 6,
  FUZZY_OLD_NAME: 7,
};

const LEGAL_WORDS = new Set(['private', 'limited']); // alone, they identify nothing
const GENERIC_WORDS = new Set([...LEGAL_WORDS, 'india', 'and']); // never enough for a fuzzy match
const MIN_PARTIAL_CIN = 6;
const MIN_FUZZY_WORD = 4;
const FUZZY_THRESHOLD = 0.3; // Fuse score: 0 is perfect, 1 is no match

const words = (text) => (text ? text.split(' ') : []);
const startsLegalWord = (typed) => typed.length >= 2 && [...LEGAL_WORDS].some((w) => w.startsWith(typed));

// "ginrar" -> "girnar": one swap costs Fuse two errors, so check it separately.
function isSwap(a, b) {
  if (a.length !== b.length) return false;
  const i = [...a].findIndex((ch, k) => ch !== b[k]);
  return i >= 0 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

// A typed word matches the start of a name word, or (4+ letters) any part of it.
const wordMatches = (typed, word) =>
  word.startsWith(typed) || (typed.length >= 4 && word.includes(typed));

function isPartial(query, name) {
  if (!name) return false;
  const nameWords = words(name);
  if (words(query).every((typed) => nameWords.some((w) => wordMatches(typed, w)))) return true;
  // Handles missing or extra spaces: "blue peak" and "bluepeak".
  const joined = query.replaceAll(' ', '');
  return joined.length >= 6 && name.replaceAll(' ', '').includes(joined);
}

export function createSearchEngine(companies) {
  const vocabulary = [
    ...new Set(companies.flatMap((c) => [...words(c.search.name), ...words(c.search.oldName)])),
  ].sort();
  const known = new Set(vocabulary);
  const fuse = new Fuse(vocabulary, { includeScore: true, threshold: FUZZY_THRESHOLD, ignoreLocation: true });
  const cache = new Map();

  // Fuse.js corrects one typed word against the words that really occur in the data.
  function corrections(typed) {
    if (cache.has(typed)) return cache.get(typed);
    const found = new Map();
    if (known.has(typed)) found.set(typed, 0);
    else if (typed.length >= MIN_FUZZY_WORD) {
      for (const { item, score } of fuse.search(typed)) {
        if (Math.abs(item.length - typed.length) <= 2) found.set(item, score);
      }
      for (const word of vocabulary) {
        if (isSwap(typed, word)) found.set(word, Math.min(found.get(word) ?? 1, 0.2));
      }
    }
    cache.set(typed, found);
    return found;
  }

  // Every meaningful typed word must match. Returns an average score, or null.
  function fuzzyScore(query, name) {
    if (!name) return null;
    const nameWords = words(name);
    let total = 0;
    let counted = 0;
    let distinctive = false;
    for (const typed of words(query)) {
      const options = corrections(typed);
      // Ignore "private"/"limited", including misspellings of them.
      const best = [...options].sort((a, b) => a[1] - b[1])[0]?.[0];
      if (LEGAL_WORDS.has(typed) || LEGAL_WORDS.has(best)) continue;

      let score = nameWords.some((w) => wordMatches(typed, w)) ? 0 : Infinity;
      for (const w of nameWords) score = Math.min(score, options.get(w) ?? Infinity);
      if (score === Infinity) return null;
      const meant = best ?? typed;
      if (![...GENERIC_WORDS].some((g) => g.startsWith(meant))) distinctive = true;
      total += score;
      counted += 1;
    }
    return distinctive ? total / counted : null;
  }

  function classify(company, query) {
    const { name, oldName, cin } = company.search;
    const match = (tier, score = 0) => ({ company, tier, score });

    if (cin && query.cin === cin) return match(TIERS.EXACT_CIN);
    if (query.isCin) {
      // CINs are identifiers: exact or partial only, never fuzzy.
      return query.cin.length >= MIN_PARTIAL_CIN && cin.includes(query.cin)
        ? match(TIERS.PARTIAL_CIN) : null;
    }
    if (name === query.text) return match(TIERS.EXACT_NAME);
    if (oldName === query.text) return match(TIERS.EXACT_OLD_NAME);
    if (isPartial(query.text, name)) return match(TIERS.PARTIAL_NAME);
    if (isPartial(query.text, oldName)) return match(TIERS.PARTIAL_OLD_NAME);
    const current = fuzzyScore(query.text, name);
    if (current !== null) return match(TIERS.FUZZY_NAME, current);
    const previous = fuzzyScore(query.text, oldName);
    return previous !== null ? match(TIERS.FUZZY_OLD_NAME, previous) : null;
  }

  const matchedField = (tier) => {
    if (tier === TIERS.EXACT_CIN || tier === TIERS.PARTIAL_CIN) return 'cin';
    const old = [TIERS.EXACT_OLD_NAME, TIERS.PARTIAL_OLD_NAME, TIERS.FUZZY_OLD_NAME];
    return old.includes(tier) ? 'oldName' : 'name';
  };

  // Count of identifying words in the field that matched: fewer means a closer name.
  const extraWords = ({ company, tier }) =>
    words(matchedField(tier) === 'oldName' ? company.search.oldName : company.search.name)
      .filter((w) => !LEGAL_WORDS.has(w)).length;

  const compare = (a, b) =>
    a.tier - b.tier ||
    a.score - b.score ||
    extraWords(a) - extraWords(b) || // "Manthan Logistics" before "Manthan Logistics India"
    a.company.search.name.localeCompare(b.company.search.name, 'en') ||
    a.company.id.localeCompare(b.company.id, 'en');

  // Returns every match (no cap). The UI paginates after applying filters.
  function search(input) {
    const query = validateQuery(input);
    const respond = (status, results = []) => ({ status, results, truncated: query.truncated });

    if (query.status === 'empty') {
      return respond('empty', companies.map((company) => ({ company, matchedField: null, tier: null })));
    }
    if (query.status !== 'ok') return respond(query.status);
    if (words(query.text).every(startsLegalWord)) return respond('too-generic');

    query.isCin = /^[LU]\d/.test(query.cin);
    // A bare fragment such as "TG2000" contains a digit and no spaces.
    if (!query.isCin && /^[A-Z0-9]*\d[A-Z0-9]*$/.test(query.cin) && query.cin.length >= MIN_PARTIAL_CIN) {
      query.isCin = !query.text.includes(' ');
    }

    // One pass over unique records, one tier each, so there can be no duplicates.
    const results = companies
      .map((company) => classify(company, query))
      .filter(Boolean)
      .sort(compare)
      .map((r) => ({ ...r, matchedField: matchedField(r.tier) }));
    return respond('ok', results);
  }

  return { search };
}
