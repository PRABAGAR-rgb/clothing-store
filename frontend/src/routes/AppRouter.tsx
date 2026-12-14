import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/layouts/AdminLayout';
import { StorefrontLayout } from '@/layouts/StorefrontLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminCollectionsPage } from '@/pages/admin/AdminCollectionsPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminOffersPage } from '@/pages/admin/AdminOffersPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminPricingPage } from '@/pages/admin/AdminPricingPage';
import { AdminProductEditorPage } from '@/pages/admin/AdminProductEditorPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminStoreSectionsPage } from '@/pages/admin/AdminStoreSectionsPage';
import { CheckoutPage } from '@/pages/storefront/CheckoutPage';
import { CollectionPage } from '@/pages/storefront/CollectionPage';
import { HomePage } from '@/pages/storefront/HomePage';
import { AccountPage } from '@/pages/storefront/AccountPage';
import { ProductDetailPage } from '@/pages/storefront/ProductDetailPage';
import { UtilityPlaceholderPage } from '@/pages/storefront/UtilityPlaceholderPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Customer Storefront Routes */}
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/collections" element={<Navigate to="/collections/all" replace />} />
        <Route path="/collections/:slug" element={<CollectionPage />} />
        <Route path="/products" element={<Navigate to="/collections/all" replace />} />
        <Route path="/products/:slugOrId" element={<ProductDetailPage />} />
        <Route path="/search" element={<UtilityPlaceholderPage mode="search" />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/cart" element={<UtilityPlaceholderPage mode="cart" />} />
        <Route path="/checkout" element={<CheckoutPage />} />
      </Route>

      {/* Admin Console Routes (9 Management Sections) */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminOverviewPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="products/new" element={<AdminProductEditorPage />} />
        <Route path="products/:productId/edit" element={<AdminProductEditorPage />} />
        <Route path="collections" element={<AdminCollectionsPage />} />
        <Route path="store-sections" element={<AdminStoreSectionsPage />} />
        <Route path="offers" element={<AdminOffersPage />} />
        <Route path="pricing" element={<AdminPricingPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />

        {/* Legacy foundation redirects */}
        <Route path="inventory" element={<Navigate to="/admin/products" replace />} />
        <Route path="content" element={<Navigate to="/admin/store-sections" replace />} />
      </Route>

      {/* Helpful redirects / 404 fallback */}
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
