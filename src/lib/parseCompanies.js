import Papa from 'papaparse';
import { normalizeCin, normalizeText } from './normalize.js';
import { parseCapital } from './format.js';

const COLUMNS = ['company_number', 'name', 'old_name', 'state', 'incorporated', 'status', 'paid_up_capital_inr'];

export function parseCompanies(csvText) {
  const { data, errors, meta } = Papa.parse(csvText, { header: true, skipEmptyLines: 'greedy' });

  const missing = COLUMNS.filter((column) => !meta.fields?.includes(column));
  if (missing.length) throw new Error(`Company data is missing columns: ${missing.join(', ')}`);

  const warnings = errors.map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`);
  const seen = new Set();
  const companies = [];

  data.forEach((row, index) => {
    const cin = normalizeCin(row.company_number);
    if (cin && seen.has(cin)) {
      warnings.push(`Row ${index + 2}: duplicate CIN ${cin} skipped`);
      return;
    }
    if (cin) seen.add(cin);

    companies.push({
      id: cin || `row-${index + 2}`,
      cin: row.company_number ?? '',
      name: row.name ?? '',
      oldName: row.old_name ?? '',
      state: row.state ?? '',
      status: row.status ?? '',
      incorporated: row.incorporated ?? '',
      capital: parseCapital(row.paid_up_capital_inr),
      search: { cin, name: normalizeText(row.name), oldName: normalizeText(row.old_name) },
    });
  });

  if (!companies.length) throw new Error('The company dataset is empty.');
  return { companies, warnings };
}
