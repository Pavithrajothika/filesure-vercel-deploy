import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCompanies } from '../src/lib/parseCompanies.js';
import { createSearchEngine, TIERS } from '../src/lib/searchEngine.js';
import { normalizeText } from '../src/lib/normalize.js';

const { companies } = parseCompanies(
  readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8'));
const { search } = createSearchEngine(companies);
const ids = (q) => search(q).results.map((r) => r.company.id);
const sameName = (name) => companies.filter((c) => c.search.name === normalizeText(name));

describe('every record in the real CSV', () => {
  it('is first for its own CIN', () => {
    for (const c of companies) {
      expect(ids(c.cin)).toEqual([c.id]);
      expect(search(c.cin).results[0].tier).toBe(TIERS.EXACT_CIN);
    }
  });
  it('lists all exact current-name matches first', () => {
    for (const c of companies) {
      const expected = sameName(c.name).map((x) => x.id).sort();
      const top = search(c.name).results.slice(0, expected.length);
      expect(top.map((r) => r.company.id).sort()).toEqual(expected);
      expect(top.every((r) => r.tier === TIERS.EXACT_NAME)).toBe(true);
    }
  });
  it('is found by its previous name', () => {
    for (const c of companies.filter((x) => x.oldName)) expect(ids(c.oldName)).toContain(c.id);
  });
  it('never appears twice', () => {
    for (const q of ['india', 'vasundhra', 'agro', 'manthan logistics']) {
      expect(new Set(ids(q)).size).toBe(ids(q).length);
    }
  });
});

describe('ranking and matching', () => {
  it('ranks current names above the same text used as a previous name', () => {
    const names = new Set(companies.map((c) => c.search.name));
    const clashes = companies.filter((c) => names.has(c.search.oldName));
    expect(clashes).toHaveLength(53); // counted after Pvt Ltd normalisation
    for (const c of clashes) {
      const { results } = search(c.oldName);
      const current = results.findLastIndex((r) => r.tier === TIERS.EXACT_NAME);
      const previous = results.findIndex((r) => r.company.id === c.id);
      expect(current).toBeGreaterThanOrEqual(0);
      expect(previous).toBeGreaterThan(current);
      expect(results[previous].matchedField).toBe('oldName');
    }
  });
  it('keeps every company sharing a name and state', () => {
    const groups = Map.groupBy(companies, (c) => `${c.search.name}|${c.state}`);
    const shared = [...groups.values()].filter((g) => g.length > 1);
    expect(shared.length).toBeGreaterThan(0);
    for (const g of shared) expect(ids(g[0].name)).toEqual(expect.arrayContaining(g.map((c) => c.id)));
  });
  it('treats Pvt Ltd and Private Limited alike', () => {
    expect(ids('Everline Foods Private Limited')).toEqual(ids('everline foods PVT. LTD.'));
    expect(ids('Everline Foods Pvt Ltd')).toContain('U91543WB1991PTC100411');
  });
  it('matches partial names', () => {
    const results = search('quill agr').results;
    expect(results.map((r) => r.company.id)).toContain('U91543WB1991PTC100411');
    expect(results.every((r) => r.company.search.name.includes('quillon agro')
      || r.company.search.oldName.includes('quillon agro'))).toBe(true);
  });
  it.each([
    ['manthen logistics', 'manthan logistics'],
    ['mnathan logistics', 'manthan logistics'],
    ['chandka textils pvt limted', 'chandika textiles'],
    ['blue peak infra', 'bluepeak infra'],
    ['ginrar infra', 'girnar infra'],
  ])('corrects "%s"', (typed, expected) => {
    const [first] = search(typed).results;
    expect(`${first.company.search.name} ${first.company.search.oldName}`).toContain(expected);
  });
  it('matches partial CINs but never guesses a wrong one', () => {
    expect(ids('tg1997')).toContain('U16488TG1997PTC100685');
    expect(ids(' u16488-tg1997 ptc100685 ')).toEqual(['U16488TG1997PTC100685']);
    expect(ids('U16488TG1997PTC100686')).toEqual([]);
  });
  it('is deterministic regardless of input order', () => {
    const reversed = createSearchEngine([...companies].reverse());
    for (const q of ['manthan', 'vasundra', 'india']) {
      expect(reversed.search(q).results.map((r) => r.company.id)).toEqual(ids(q));
    }
  });
});

describe('common words and bad input', () => {
  it.each(['private', 'limited', 'Pvt. Ltd.', 'priva'])('rejects "%s" alone', (q) => {
    expect(search(q)).toMatchObject({ status: 'too-generic', results: [] });
  });
  it('matches "india" only where it really occurs', () => {
    const { results } = search('india');
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => `${r.company.search.name} ${r.company.search.oldName}`.includes('india'))).toBe(true);
  });
  it('does not fuzzy-match on generic words', () => {
    expect(ids('zzzzqqq india private limited')).toEqual([]);
    expect(ids('qwertyuiop')).toEqual([]);
  });
  it.each([['', 'empty'], ['   ', 'empty'], [null, 'empty'], ['@#$%', 'invalid'], ['a', 'too-short']])(
    'handles %j', (q, status) => expect(search(q).status).toBe(status));
  it('previews all 600 for an empty query', () => expect(ids('')).toHaveLength(600));
  it('truncates very long input', () => {
    expect(search('x'.repeat(100_000))).toMatchObject({ truncated: true, results: [] });
  });
});
