import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { parseCompanies } from '../src/lib/parseCompanies.js';
import { createSearchEngine, TIERS } from '../src/lib/searchEngine.js';

const csv = readFileSync('public/data/companies.csv', 'utf8');
const { search } = createSearchEngine(parseCompanies(csv).companies);

it.each([
  ['EXACT_CIN', 'U91543WB1991PTC100411'], ['EXACT_NAME', 'Manthan Logistics Pvt Ltd'],
  ['EXACT_OLD_NAME', 'Harbourly Trading Pvt Ltd'], ['PARTIAL_NAME', 'quill agr'],
  ['PARTIAL_OLD_NAME', 'harbourly trad'], ['PARTIAL_CIN', 'tg1997'],
  ['FUZZY_NAME', 'manthen logistics'], ['FUZZY_OLD_NAME', 'harbourlly tradng'],
])('produces tier %s', (tier, query) => {
  expect(search(query).results.map((r) => r.tier)).toContain(TIERS[tier]);
});

it('never treats a blank CIN as an exact match', () => {
  const header = csv.split('\n')[0];
  const engine = createSearchEngine(parseCompanies(`${header}\n,Alpha Works,,,,,`).companies);
  expect(engine.search('éé').results).toEqual([]);
});

it('accepts a full-width CIN', () => {
  expect(search('Ｕ91543WB1991PTC100411').results[0].tier).toBe(TIERS.EXACT_CIN);
});

it('explains a download that breaks midway', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true, text: async () => { throw new TypeError('terminated'); } }));
  const { loadCompanies } = await import('../src/lib/loadCompanies.js');
  await expect(loadCompanies()).rejects.toThrow('Check your connection');
  vi.unstubAllGlobals();
});
