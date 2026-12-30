import { FileSearch } from 'lucide-react';

export default function Header() {
  return (
    <header className="header">
      <div className="wrap">
        <span className="brand"><FileSearch size={22} aria-hidden="true" /> FileSure</span>
        <span className="muted">Company search</span>
      </div>
    </header>
  );
}
