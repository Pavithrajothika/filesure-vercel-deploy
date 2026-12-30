import { useRef } from 'react';
import { EMPTY_FILTERS, hasActiveFilters } from '../lib/filterLogic.js';

function Select({ selectRef, label, allLabel, value, options, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select ref={selectRef} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function FilterPanel({ options, filters, onChange }) {
  const stateSelect = useRef(null);
  return (
    <div className="filters" role="group" aria-label="Filters">
      <Select selectRef={stateSelect} label="State" allLabel="All States" value={filters.state} options={options.states}
        onChange={(state) => onChange({ ...filters, state })} />
      <Select label="Status" allLabel="All Statuses" value={filters.status} options={options.statuses}
        onChange={(status) => onChange({ ...filters, status })} />
      <button type="button" className="button" disabled={!hasActiveFilters(filters)} onClick={() => { onChange(EMPTY_FILTERS); stateSelect.current.focus(); }}>
        Clear filters
      </button>
    </div>
  );
}
