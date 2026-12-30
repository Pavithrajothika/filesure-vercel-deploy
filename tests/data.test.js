import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseCompanies } from '../src/lib/parseCompanies.js';
import { normalizeText } from '../src/lib/normalize.js';
import { formatCapitalCompact, formatCapitalExact, formatDate, parseCapital } from '../src/lib/format.js';

const bytes = readFileSync(new URL('../public/data/companies.csv', import.meta.url));
const { companies, warnings } = parseCompanies(bytes.toString('utf8'));
const header = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr';

describe('real dataset', () => {
  it('is byte-identical to the uploaded file', () => {
    expect(createHash('sha256').update(bytes).digest('hex'))
      .toBe('fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09');
  });
  it('loads all records without warnings', () => {
    expect(companies).toHaveLength(600);
    expect(warnings).toEqual([]);
    expect(companies.filter((c) => c.oldName)).toHaveLength(90);
  });
  it('keeps duplicate names as separate records', () => {
    const same = companies.filter((c) => c.name === 'Manthan Logistics Private Limited');
    expect(same).toHaveLength(5);
    expect(new Set(same.map((c) => c.id)).size).toBe(5);
  });
  it('preserves original text beside the normalised copy', () => {
    const c = companies.find((x) => x.cin === 'U91543WB1991PTC100411');
    expect(c.oldName).toBe('Everline Foods Pvt Ltd');
    expect(c.search.oldName).toBe('everline foods private limited');
  });
});

describe('bad input', () => {
  it('handles missing values', () => {
    const [c] = parseCompanies(`${header}\nU1,,,,,,`).companies;
    expect(c.capital).toBeNull();
    expect(formatDate(c.incorporated)).toBe('Not available');
  });
  it('skips a repeated CIN and reports it', () => {
    const result = parseCompanies(`${header}\nU1,A,,,,,1\nU1,B,,,,,2`);
    expect(result.companies).toHaveLength(1);
    expect(result.warnings).toHaveLength(1);
  });
  it('rejects empty data and wrong files', () => {
    expect(() => parseCompanies(header)).toThrow('empty');
    expect(() => parseCompanies('<!doctype html>')).toThrow('missing columns');
  });
});

describe('formatting', () => {
  it('formats capital', () => {
    expect(formatCapitalCompact(23300000)).toBe('₹2.33 Cr');
    expect(formatCapitalExact(23300000)).toBe('₹2,33,00,000');
    expect(formatCapitalCompact(1500000)).toBe('₹15 L');
    expect(formatCapitalCompact(9999999)).toBe('₹1 Cr');
    expect(formatCapitalCompact(null)).toBe('Not available');
    expect(parseCapital('')).toBeNull();
  });
  it('formats and validates dates', () => {
    expect(formatDate('1988-03-18')).toBe('18 Mar 1988');
    expect(formatDate('2023-02-30')).toBe('Not available');
  });
  it('normalises case, spacing and punctuation', () => {
    expect(normalizeText('  ACME   (India) Pvt. Ltd. ')).toBe('acme india private limited');
    expect(normalizeText(null)).toBe('');
  });
});

describe('loader', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('retries after a failure, then fetches only once', async () => {
    const { loadCompanies } = await import('../src/lib/loadCompanies.js');
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValue({ ok: true, text: async () => bytes.toString('utf8') });
    vi.stubGlobal('fetch', fetch);
    await expect(loadCompanies()).rejects.toThrow('404');
    await loadCompanies();
    await loadCompanies();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
