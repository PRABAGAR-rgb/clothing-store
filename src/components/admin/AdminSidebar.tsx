import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  DollarSign,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LayoutTemplate,
  Package,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { ADMIN_NAV_ITEMS, STORE_BRAND_NAME } from '@/data/navigation';

const NAV_ICONS: Record<string, typeof LayoutDashboard> = {
  '/admin': LayoutDashboard,
  '/admin/products': Package,
  '/admin/collections': FolderKanban,
  '/admin/store-sections': LayoutTemplate,
  '/admin/offers': Tag,
  '/admin/pricing': DollarSign,
  '/admin/orders': ShoppingCart,
  '/admin/customers': Users,
  '/admin/analytics': BarChart3,
};

export interface AdminSidebarProps {
  isDrawer?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({ isDrawer = false, onClose }: AdminSidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={`admin-sidebar ${isDrawer ? 'admin-sidebar--drawer' : ''}`.trim()}
      aria-label="Admin navigation sidebar"
    >
      <div className="admin-sidebar__header">
        <div className="admin-brand">
          <span className="admin-brand__name">{STORE_BRAND_NAME}</span>
          <span className="admin-brand__env">Menswear Admin</span>
        </div>

        {isDrawer && onClose && (
          <button
            type="button"
            className="icon-btn"
            style={{ color: '#FFFFFF' }}
            aria-label="Close admin menu"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="admin-sidebar__nav" aria-label="Admin sections">
        <div className="admin-sidebar__section-label">Management</div>
        <ul className="admin-nav-list">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.to] ?? LayoutDashboard;
            const isActive = location.pathname === item.to;

            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className="admin-nav-link"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={onClose}
                >
                  <span className="admin-nav-link__left">
                    <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="admin-sidebar__footer">
        <Link to="/" className="admin-store-link" onClick={onClose}>
          <span>View Customer Storefront</span>
          <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
