import { useCallback, useEffect, useMemo, useState } from 'react';
import CompanyList from './components/CompanyList.jsx';
import EmptyState from './components/EmptyState.jsx';
import FilterPanel from './components/FilterPanel.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import { EMPTY_FILTERS, filterSearchResponse, getFilterOptions, hasActiveFilters } from './lib/filterLogic.js';
import { loadCompanies } from './lib/loadCompanies.js';
import { createSearchEngine } from './lib/searchEngine.js';
import { MAX_QUERY_LENGTH } from './lib/validation.js';

const HELP = {
  invalid: ['Enter English letters or numbers', 'Symbols and other scripts cannot be searched. Try a company name or CIN.'],
  'too-short': ['Keep typing', 'Enter at least 2 characters.'],
  'too-generic': ['Add part of the company name', '“Private” and “Limited” appear in too many names to search alone.'],
};

export default function App() {
  const [data, setData] = useState({ status: 'loading' });
  const load = useCallback(() => {
    setData({ status: 'loading' });
    loadCompanies().then(
      ({ companies }) => setData({ status: 'ready', companies }),
      (error) => setData({ status: 'error', message: error.message }),
    );
  }, []);
  useEffect(load, [load]);

  return (
    <>
      <Header />
      <main>
        {data.status === 'ready' && <Explorer companies={data.companies} />}
        {data.status === 'loading' && <p className="wrap empty" role="status">Loading companies…</p>}
        {data.status === 'error' && (
          <div className="wrap" role="alert">
            <EmptyState title="Company data did not load" action="Try again" onAction={load}>{data.message}</EmptyState>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

function Explorer({ companies }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const engine = useMemo(() => createSearchEngine(companies), [companies]);
  const options = useMemo(() => getFilterOptions(companies), [companies]);
  const nameCounts = useMemo(
    () => companies.reduce((m, c) => (c.search.name ? m.set(c.search.name, (m.get(c.search.name) ?? 0) + 1) : m), new Map()),
    [companies],
  );
  const response = useMemo(() => engine.search(query), [engine, query]);
  const { status, results, searchTotal, truncated } = filterSearchResponse(response, filters);

  // The button that was pressed disappears, so move focus somewhere useful.
  const focusSearch = () => document.getElementById('company-search').focus();
  const clearFilters = () => { setFilters(EMPTY_FILTERS); focusSearch(); };
  const clearSearch = () => { setQuery(''); focusSearch(); };

  const hidden = searchTotal - results.length;
  const filtered = hasActiveFilters(filters);
  const count = results.length === 1 ? '1 company' : `${results.length} companies`;
  let summary = `${count} found`;
  if (status === 'empty') summary = filtered ? `${count} match your filters` : `Browse ${companies.length} companies`;
  else if (status !== 'ok') summary = '';
  else if (hidden && results.length) summary += `, ${hidden} more hidden by filters`;

  let empty = null;
  if (HELP[status]) empty = <EmptyState title={HELP[status][0]}>{HELP[status][1]}</EmptyState>;
  else if (!results.length && searchTotal) {
    empty = (
      <EmptyState title="Your filters hide the matches" action="Clear filters" onAction={clearFilters}>
        {searchTotal === 1 ? '1 company matches' : `${searchTotal} companies match`} your search, but not the selected filters.
      </EmptyState>
    );
  } else if (!results.length) {
    empty = status === 'empty' ? (
      <EmptyState title="No companies match these filters" action="Clear filters" onAction={clearFilters}>
        Try a different state or status.
      </EmptyState>
    ) : (
      <EmptyState title="No matching companies" action="Clear search" onAction={clearSearch}>
        Check the spelling, try fewer words or a previous name. For part of a CIN, enter at least 6 characters.
      </EmptyState>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Find the right company, even under its old name</h1>
          <p className="muted">Search {companies.length} companies by name, previous name or CIN.</p>
          <SearchBar value={query} onChange={setQuery} />
          {truncated && <p className="small muted">Only the first {MAX_QUERY_LENGTH} characters are searched.</p>}
          <FilterPanel options={options} filters={filters} onChange={setFilters} />
        </div>
      </section>
      <section className="wrap results" aria-label="Results">
        <h2 className={summary ? undefined : 'sr-only'}><span role="status">{summary || HELP[status][0]}</span></h2>
        {status === 'empty' && !filtered && <p className="muted">Showing a preview. Search or filter to narrow it down.</p>}
        {empty ?? <CompanyList key={`${query}|${filters.state}|${filters.status}`} results={results} nameCounts={nameCounts} />}
      </section>
    </>
  );
}
