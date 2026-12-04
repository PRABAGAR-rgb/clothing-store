import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export interface AdminTopBarProps {
  pageTitle: string;
  onOpenMenu: () => void;
  menuOpen: boolean;
  adminName: string;
  onLogout: () => void;
}

export function AdminTopBar({
  pageTitle,
  onOpenMenu,
  menuOpen,
  adminName,
  onLogout,
}: AdminTopBarProps) {
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith('SF-') && !q.includes(' ')) {
      navigate(`/admin/orders?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/admin/products?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header className="admin-topbar">
      <div className="admin-topbar__left">
        <button
          type="button"
          className="icon-btn admin-topbar__menu-btn"
          aria-label="Open admin sidebar navigation"
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-sidebar"
          onClick={onOpenMenu}
        >
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <h1 className="admin-topbar__title">{pageTitle}</h1>
      </div>

      <div className="admin-topbar__right">
        <form className="admin-topbar__search" onSubmit={handleQuickSearch}>
          <label htmlFor="admin-quick-search" className="sr-only">
            Search products or orders
          </label>
          <input
            id="admin-quick-search"
            type="search"
            className="admin-topbar__search-input"
            placeholder="Search products or SF- orders..."
            value={quickQuery}
            onChange={(event) => setQuickQuery(event.target.value)}
          />
        </form>

        <Badge tone="success">MySQL Live Data</Badge>
        <span className="admin-user-label">{adminName}</span>
        <button type="button" className="icon-btn" onClick={onLogout} aria-label="Sign out">
          <LogOut size={17} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
