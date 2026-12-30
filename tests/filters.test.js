import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCompanies } from '../src/lib/parseCompanies.js';
import { createSearchEngine } from '../src/lib/searchEngine.js';
import {
  applyFilters, EMPTY_FILTERS, filterSearchResponse, getFilterOptions, hasActiveFilters,
} from '../src/lib/filterLogic.js';

const { companies } = parseCompanies(
  readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8'));
const { search } = createSearchEngine(companies);
const options = getFilterOptions(companies);
const run = (query, filters) =>
  filterSearchResponse(search(query), { ...EMPTY_FILTERS, ...filters });

// Counted separately with pandas from the original CSV.
const STATES = {
  Delhi: 70, Gujarat: 67, Karnataka: 62, Kerala: 52, Maharashtra: 60,
  Rajasthan: 65, 'Tamil Nadu': 52, Telangana: 45, 'Uttar Pradesh': 70, 'West Bengal': 57,
};
const STATUSES = { Active: 339, Amalgamated: 91, 'Strike Off': 85, 'Under Liquidation': 85 };

describe('options and single filters', () => {
  it('builds options from the data', () => {
    expect(options.states).toEqual(Object.keys(STATES));
    expect(options.statuses).toEqual(Object.keys(STATUSES));
  });
  it.each(Object.entries(STATES))('state %s on an empty search', (state, count) => {
    const { results } = run('', { state });
    expect(results).toHaveLength(count);
    expect(results.every((r) => r.company.state === state)).toBe(true);
  });
  it.each(Object.entries(STATUSES))('status %s on an empty search', (status, count) => {
    const { results } = run('', { status });
    expect(results).toHaveLength(count);
    expect(results.every((r) => r.company.status === status)).toBe(true);
  });
  it('combines both, partitioning all 600 by CIN', () => {
    const ids = options.states.flatMap((state) => options.statuses.flatMap((status) => {
      const { results } = run('', { state, status });
      expect(results.every((r) => r.company.state === state && r.company.status === status)).toBe(true);
      return results.map((r) => r.company.id);
    }));
    expect(ids).toHaveLength(600);
    expect(new Set(ids).size).toBe(600);
  });
});

describe('filters with search', () => {
  // One query per kind of match, including exact and partial CIN and previous names.
  const queries = ['U91543WB1991PTC100411', 'Manthan Logistics Pvt Ltd', 'Harbourly Trading Pvt Ltd',
    'quill agr', 'tg1997', 'manthen logistics', 'vasundra', 'india'];
  const combos = [
    ...options.states.map((state) => ({ state })),
    ...options.statuses.map((status) => ({ status })),
    ...options.states.flatMap((state) => options.statuses.map((status) => ({ state, status }))),
  ];
  it.each(queries)('"%s" keeps order and match details under every filter', (query) => {
    const all = search(query).results;
    for (const filters of combos) {
      const expected = all.filter(({ company }) =>
        Object.entries(filters).every(([field, value]) => company[field] === value));
      // Same objects' content in the same order: rank, tier, score and matchedField survive.
      expect(run(query, filters).results).toEqual(expected);
    }
  });
  it('keeps the previous-name label', () => {
    const [first] = run('Harbourly Trading Pvt Ltd', { state: 'Telangana' }).results;
    expect(first).toMatchObject({ matchedField: 'oldName', company: { name: 'Manthan Logistics Private Limited' } });
  });
  it('keeps filters applied when the query changes', () => {
    const filters = { state: 'Karnataka' };
    for (const query of ['manthan', 'vasundhra', '']) {
      const { results } = run(query, filters);
      expect(results.length).toBeGreaterThan(0);
      expect(results.every((r) => r.company.state === 'Karnataka')).toBe(true);
    }
  });
});

describe('empty results, clearing and bad values', () => {
  it('reports matches hidden by a filter', () => {
    const response = run('Manthan Logistics', { state: 'Delhi' });
    expect(response.results).toEqual([]);
    expect(response.searchTotal).toBeGreaterThan(0);
  });
  it('returns nothing when the query itself has no match', () => {
    expect(run('qwertyuiop', { state: 'Delhi' })).toMatchObject({ results: [], searchTotal: 0 });
  });
  it('keeps the search status for invalid queries', () => {
    expect(run('@@', { state: 'Delhi' })).toMatchObject({ status: 'invalid', results: [] });
  });
  it('restores the unfiltered results when cleared', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(run('vasundhra', EMPTY_FILTERS).results).toEqual(search('vasundhra').results);
    expect(run('', EMPTY_FILTERS).results).toHaveLength(600);
  });
  it('returns nothing for a value not in the data', () => {
    expect(run('', { state: 'Goa' }).results).toEqual([]);
    expect(run('', { status: 'Dormant' }).results).toEqual([]);
  });
  it('handles missing, messy and unexpected values', () => {
    const rows = [
      { id: '1', state: '', status: undefined },
      { id: '2', state: ' goa ', status: 'Dormant' },
      { id: '3', state: 'Goa', status: null },
    ];
    expect(getFilterOptions(rows)).toEqual({ states: ['goa'], statuses: ['Dormant'] });
    const results = rows.map((company) => ({ company }));
    expect(applyFilters(results, EMPTY_FILTERS)).toHaveLength(3);
    expect(applyFilters(results, { state: 'Goa', status: '' })).toHaveLength(2);
  });
});
