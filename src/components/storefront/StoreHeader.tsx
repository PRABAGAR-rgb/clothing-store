import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { useCart } from '@/context/CartContext';
import { storefrontService } from '@/services/storefrontService';
import {
  CUSTOMER_NAV_ITEMS,
  STORE_BRAND_NAME,
  STORE_LOGO_URL,
} from '@/data/navigation';

export function StoreHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const location = useLocation();
  const { totalQuantity } = useCart();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    storefrontService.getHomeData().then((data) => {
      if (active) setAnnouncement(data.announcement);
    }).catch(() => {
      if (active) setAnnouncement('');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <>
      {announcement && <div className="announcement-bar" aria-live="polite">{announcement}</div>}

      <header className="store-header">
        <Container width="wide" className="store-header__inner">
          <div className="store-header__left">
            <button
              type="button"
              className="icon-btn store-header__menu-btn"
              aria-label="Open menswear navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="store-mobile-drawer"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={20} strokeWidth={1.6} aria-hidden="true" />
            </button>

            <Link to="/" className="store-logo" aria-label={`${STORE_BRAND_NAME} home`}>
              <img
                src={STORE_LOGO_URL}
                alt={STORE_BRAND_NAME}
                className="store-logo__img"
              />
              <span className="store-logo__sub">{STORE_BRAND_NAME}</span>
            </Link>
          </div>

          <nav className="store-nav" aria-label="Menswear categories">
            <ul className="store-nav__list">
              {CUSTOMER_NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className="store-nav__link"
                    aria-current={location.pathname === item.to ? 'page' : undefined}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="store-actions" role="group" aria-label="Customer controls">
            <Link
              to="/search"
              className="store-action-link"
              aria-label="Search menswear catalog"
            >
              <Search size={18} strokeWidth={1.6} aria-hidden="true" />
              <span className="store-action-link__label">Search</span>
            </Link>

            <Link
              to="/account"
              className="store-action-link"
              aria-label="Client account"
            >
              <User size={18} strokeWidth={1.6} aria-hidden="true" />
              <span className="store-action-link__label">Account</span>
            </Link>

            <Link
              to="/cart"
              className="store-action-link"
              aria-label={`Garment bag with ${totalQuantity} ${totalQuantity === 1 ? 'item' : 'items'}`}
            >
              <ShoppingBag size={18} strokeWidth={1.6} aria-hidden="true" />
              <span className="store-action-link__label">Bag</span>
              <span className="cart-count" aria-hidden="true">
                {totalQuantity}
              </span>
            </Link>
          </div>
        </Container>
      </header>

      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <div
            id="store-mobile-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menswear navigation"
          >
            <div className="mobile-drawer__top">
              <img
                src={STORE_LOGO_URL}
                alt={STORE_BRAND_NAME}
                className="store-logo__img"
              />
              <button
                type="button"
                className="icon-btn"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={20} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile menswear categories">
              <ul className="mobile-drawer__nav">
                {CUSTOMER_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="mobile-drawer__link">
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mobile-drawer__utilities">
              <Link to="/search" className="btn btn--secondary">
                Search Archive
              </Link>
              <Link to="/account" className="btn btn--secondary">
                Client Account
              </Link>
              <Link to="/cart" className="btn btn--primary">
                Garment Bag ({totalQuantity})
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
