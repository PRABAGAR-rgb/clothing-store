import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, LayoutTemplate, Plus, Tag } from 'lucide-react';
import { MetricCard } from '@/components/admin/MetricCard';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { adminService } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type { AdminDateRange, AdminOverviewPayload } from '@/types/admin';

export function AdminOverviewPage() {
  const [dateRange, setDateRange] = useState<AdminDateRange>('30d');
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    adminService
      .getOverview(dateRange)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dateRange, reloadToken]);

  const formatCurrency = (amount: number) => formatINR(amount);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Dashboard Overview</h2>
          <p className="admin-page-head__sub">
            {overview?.storefrontStatus ?? 'Loading live store data…'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '11.5rem' }}>
            <Select
              label="Date Range"
              labelTone="plain"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as AdminDateRange)}
              options={[
                { label: 'Last 7 Days', value: '7d' },
                { label: 'Last 30 Days', value: '30d' },
                { label: 'Last 90 Days', value: '90d' },
                { label: 'Year to Date', value: 'ytd' },
              ]}
            />
          </div>
          <Button to="/admin/analytics" variant="admin-secondary">
            Full Reports
          </Button>
          <Button to="/" variant="admin-primary">
            Preview Storefront
          </Button>
        </div>
      </div>

      {/* Quick Task Shortcuts */}
      <section aria-label="Common admin shortcuts" className="admin-shortcuts-grid">
        <Link to="/admin/products?action=new" className="admin-shortcut-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.875rem' }}>
            <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Add Product</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
            Create menswear SKU &amp; variant stock
          </span>
        </Link>

        <Link to="/admin/offers?action=new" className="admin-shortcut-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.875rem' }}>
            <Tag size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Create Offer</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
            Launch promo code or campaign
          </span>
        </Link>

        <Link to="/admin/pricing" className="admin-shortcut-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.875rem' }}>
            <DollarSign size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Update Pricing</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
            Review prices &amp; audit trail
          </span>
        </Link>

        <Link to="/admin/store-sections" className="admin-shortcut-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.875rem' }}>
            <LayoutTemplate size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>Store Sections</span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
            Edit banners &amp; homepage shelves
          </span>
        </Link>
      </section>

      {error && (
        <div className="admin-banner admin-banner--error" role="alert">
          <span>{error}</span>
          <Button
            variant="admin-secondary"
            size="sm"
            onClick={() => setReloadToken((t) => t + 1)}
          >
            Retry
          </Button>
        </div>
      )}

      {/* 5 Summary Metric Cards */}
      <section
        aria-label="Key store metrics"
        className="admin-metrics-grid--5"
        aria-busy={loading}
      >
        {(overview?.metrics ?? []).map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </section>

      {/* Best-Selling & Low-Stock Products */}
      <section className="admin-panels-grid" aria-label="Top sellers and inventory alerts">
        <div className="admin-card">
          <div className="admin-panel-header">
            <h3 className="admin-panel-title">Best-Selling Products</h3>
            <Button to="/admin/products" variant="admin-secondary" size="sm">
              Catalog
            </Button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Department</th>
                  <th scope="col">Units Sold</th>
                  <th scope="col">Sample Revenue</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.bestSellingProducts ?? []).map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{item.unitsSold}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(item.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-panel-header">
            <h3 className="admin-panel-title">Low-Stock Products</h3>
            <Button to="/admin/products" variant="admin-secondary" size="sm">
              Restock
            </Button>
          </div>

          {overview && overview.lowStockProducts.length === 0 ? (
            <div className="admin-empty-box">
              <p>All active variants have healthy inventory.</p>
            </div>
          ) : (
            <div className="admin-alert-list">
              {(overview?.lowStockProducts ?? []).map((alert) => (
                <div key={alert.sku} className="admin-alert-row">
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{alert.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                      {alert.sku} &middot; {alert.category}
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      gap: '0.25rem',
                    }}
                  >
                    <StatusBadge status={alert.level} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
                      {alert.remainingUnits} left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Orders & Recent Catalog Changes */}
      <section className="admin-panels-grid" aria-label="Recent orders and catalog activity">
        <div className="admin-card">
          <div className="admin-panel-header">
            <h3 className="admin-panel-title">Recent Orders</h3>
            <Button to="/admin/orders" variant="admin-secondary" size="sm">
              Manage Orders
            </Button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Fulfillment</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.recentOrders ?? []).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>#{order.orderNumber}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                        {order.placedAt}
                      </div>
                    </td>
                    <td>{order.customerName}</td>
                    <td>
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td>
                      <StatusBadge status={order.fulfillmentStatus} />
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatCurrency(order.subtotal + order.codFeeRs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-panel-header">
            <h3 className="admin-panel-title">Recent Catalog Changes</h3>
            <Badge tone="neutral">Audit Log</Badge>
          </div>

          <div className="admin-alert-list">
            {(overview?.recentCatalogChanges ?? []).map((evt) => (
              <div key={evt.id} className="admin-alert-row">
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{evt.summary}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                    {evt.actor} &middot; {evt.timestamp}
                  </div>
                </div>
                <Badge tone="info">{evt.area}</Badge>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
