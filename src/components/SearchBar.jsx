import { useRef } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange }) {
  const input = useRef(null);
  const clear = () => { onChange(''); input.current.focus(); };
  return (
    <div className="search" role="search">
      <Search size={20} aria-hidden="true" />
      <input ref={input} id="company-search" type="text" value={value} aria-label="Search companies"
        placeholder="Company name, previous name or CIN" autoComplete="off" spellCheck="false"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && clear()} />
      {value && (
        <button type="button" className="icon-button" aria-label="Clear search" onClick={clear}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
