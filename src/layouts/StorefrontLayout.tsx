import { Outlet } from 'react-router-dom';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import '@/components/storefront/storefront.css';

export function StorefrontLayout() {
  return (
    <div className="store-shell">
      <a href="#store-main-content" className="skip-link">
        Skip to storefront content
      </a>

      <StoreHeader />

      <main id="store-main-content" className="store-main" tabIndex={-1}>
        <Outlet />
      </main>

      <StoreFooter />
    </div>
  );
}
