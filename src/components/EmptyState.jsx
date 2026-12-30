import { SearchX } from 'lucide-react';

export default function EmptyState({ title, children, action, onAction }) {
  return (
    <div className="empty">
      <SearchX size={32} aria-hidden="true" />
      <h3>{title}</h3>
      <p className="muted">{children}</p>
      {action && <button type="button" className="button" onClick={onAction}>{action}</button>}
    </div>
  );
}
