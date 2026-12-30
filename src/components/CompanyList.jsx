import { useEffect, useRef, useState } from 'react';
import CompanyCard from './CompanyCard.jsx';

const PAGE = 24;

// The parent gives this a new key when query or filters change, which resets the page.
export default function CompanyList({ results, nameCounts }) {
  const [visible, setVisible] = useState(PAGE);
  const list = useRef(null);
  // After "Show more", focus the first new result so keyboard users continue from there.
  useEffect(() => {
    if (visible > PAGE) list.current.children[visible - PAGE]?.focus();
  }, [visible]);
  const remaining = results.length - visible;
  return (
    <>
      <ul className="list" ref={list}>
        {results.slice(0, visible).map(({ company, tier, matchedField }) => (
          <li key={company.id} tabIndex={-1}>
            <CompanyCard company={company} tier={tier} matchedField={matchedField}
              sameName={nameCounts.get(company.search.name)} />
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <button type="button" className="button more" onClick={() => setVisible(visible + PAGE)}>
          Show {Math.min(PAGE, remaining)} more
        </button>
      )}
    </>
  );
}
