// Filters only narrow an already ranked list; they never reorder or change results.
export const EMPTY_FILTERS = Object.freeze({ state: '', status: '' }); // '' means "All"

const key = (value) => String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

// Unique, sorted values found in the data. Blank values are not offered as options.
function uniqueValues(companies, field) {
  const values = new Map();
  for (const company of companies) {
    const k = key(company[field]);
    if (k && !values.has(k)) values.set(k, company[field].trim().replace(/\s+/g, ' '));
  }
  return [...values.values()].sort((a, b) => a.localeCompare(b, 'en'));
}

export function getFilterOptions(companies) {
  return {
    states: uniqueValues(companies, 'state'),
    statuses: uniqueValues(companies, 'status'),
  };
}

export function hasActiveFilters(filters) {
  return Boolean(key(filters.state) || key(filters.status));
}

export function applyFilters(results, filters = EMPTY_FILTERS) {
  const state = key(filters.state);
  const status = key(filters.status);
  return results.filter(
    ({ company }) =>
      (!state || key(company.state) === state) && (!status || key(company.status) === status),
  );
}

// searchTotal is the count before filtering, so the UI can say why a list is empty.
export function filterSearchResponse(response, filters) {
  return {
    ...response,
    results: applyFilters(response.results, filters),
    searchTotal: response.results.length,
  };
}
