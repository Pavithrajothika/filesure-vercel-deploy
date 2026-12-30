import { History } from 'lucide-react';
import CopyCin from './CopyCin.jsx';
import { formatCapitalCompact, formatCapitalExact, formatDate, NOT_AVAILABLE } from '../lib/format.js';
import { TIERS } from '../lib/searchEngine.js';

const MATCH_LABELS = {
  [TIERS.EXACT_CIN]: 'Exact CIN match',
  [TIERS.EXACT_NAME]: 'Exact name match',
  [TIERS.EXACT_OLD_NAME]: 'Matched previous name',
  [TIERS.PARTIAL_NAME]: 'Name match',
  [TIERS.PARTIAL_OLD_NAME]: 'Matched previous name',
  [TIERS.PARTIAL_CIN]: 'Partial CIN match',
  [TIERS.FUZZY_NAME]: 'Similar name',
  [TIERS.FUZZY_OLD_NAME]: 'Similar previous name',
};

export default function CompanyCard({ company, tier, matchedField, sameName }) {
  const status = company.status || NOT_AVAILABLE;
  return (
    <article className="card">
      <div className="card-main">
        <div className="card-top">
          <h3>{company.name || 'Name not available'}</h3>
          <span className={`status status-${status.toLowerCase().replace(/\s+/g, '-')}`}>{status}</span>
        </div>
        <div className="cin-row">
          <p className="cin"><span>CIN</span> {company.cin || NOT_AVAILABLE}</p>
          {company.cin && <CopyCin cin={company.cin} />}
        </div>
        {company.oldName && <p className="muted">Previously {company.oldName}</p>}
        {tier != null && (
          <p className={`badge ${matchedField === 'oldName' ? 'badge-old' : ''}`}>
            {matchedField === 'oldName' && <History size={14} aria-hidden="true" />}
            {MATCH_LABELS[tier]}
          </p>
        )}
        {sameName > 1 && <p className="muted small">{sameName} companies share this name. Check the CIN.</p>}
      </div>
      <dl>
        <div><dt>State</dt><dd>{company.state || NOT_AVAILABLE}</dd></div>
        <div><dt>Incorporated</dt><dd>{formatDate(company.incorporated)}</dd></div>
        <div>
          <dt>Paid-up capital</dt>
          <dd className="capital">{formatCapitalCompact(company.capital)}</dd>
          {company.capital != null && <dd className="muted small">{formatCapitalExact(company.capital)}</dd>}
        </div>
      </dl>
    </article>
  );
}
