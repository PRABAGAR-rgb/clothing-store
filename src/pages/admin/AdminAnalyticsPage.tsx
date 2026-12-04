import { useEffect, useState } from 'react';
import { Download, Info } from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { CANONICAL_CATEGORY_ORDER } from '@/services/catalogFilterUtils';
import { adminService } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type { AdminDateRange, AnalyticsReportPayload } from '@/types/admin';

export function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState<AdminDateRange>('30d');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [report, setReport] = useState<AnalyticsReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    adminService.getAnalyticsReport(dateRange, categoryFilter)
      .then((data) => {
        if (!active) return;
        setReport(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateRange, categoryFilter]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['Report Type', report.isSampleData ? 'Sample Menswear Analytics' : 'Live Menswear Analytics', 'Range', report.dateRange],
      ['Total Sales (INR)', String(report.totalSales), 'Total Orders', String(report.totalOrders)],
      ['Average Order Value (INR)', String(report.averageOrderValue), 'Discounts Granted (INR)', String(report.totalDiscountsGranted)],
      [],
      ['Category', 'Revenue (INR)', 'Units Sold'],
      ...report.categoryBreakdown.map((c) => [c.category, String(c.revenue), String(c.units)]),
    ];
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `swag-fashion-analytics-${report.dateRange}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const maxTrendSales = Math.max(...(report?.trendPoints.map((p) => p.sales) ?? [1]), 1);
  const maxCategoryRev = Math.max(...(report?.categoryBreakdown.map((c) => c.revenue) ?? [1]), 1);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Analytics &amp; Reports</h2>
          <p className="admin-page-head__sub">
            Sales, category, offer, and inventory reports from recorded store data.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ minWidth: '10.5rem' }}>
            <Select
              label="Date Range"
              labelTone="plain"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as AdminDateRange)}
              options={[
                { label: 'Last 7 Days', value: '7d' },
                { label: 'Last 30 Days', value: '30d' },
                { label: 'Last 90 Days', value: '90d' },
                { label: 'Year to Date', value: 'ytd' },
              ]}
            />
          </div>

          <div style={{ minWidth: '11.5rem' }}>
            <Select
              label="Category Filter"
              labelTone="plain"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[
                { label: 'All Categories', value: 'all' },
                ...CANONICAL_CATEGORY_ORDER.map((c) => ({ label: c.label, value: c.slug })),
              ]}
            />
          </div>

          <Button
            variant="admin-secondary"
            disabled={!report || report.totalSales === 0}
            onClick={handleExportCsv}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      <div className={`admin-banner ${report?.isSampleData ? 'admin-banner--info' : 'admin-banner--success'}`} role="status">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <Info size={16} aria-hidden="true" />
          <span>
            <strong>{report?.isSampleData ? 'Sample analytics:' : 'Live database report:'}</strong>{' '}
            {report?.isSampleData ? 'Figures are simulated and do not represent store transactions.' : 'Figures are calculated from orders recorded in MySQL.'}
          </span>
        </span>
        <Badge tone={report?.isSampleData ? 'info' : 'success'}>{report?.isSampleData ? 'Sample Data' : 'Live Data'}</Badge>
      </div>

      {error && <div className="admin-banner admin-banner--error" role="alert">{error}</div>}
      {loading && <p role="status">Loading report…</p>}
      {report && report.categoryBreakdown.length === 0 && !loading ? (
        <div className="admin-card admin-empty-box">
          <p>No completed orders match the selected date range and category.</p>
          <Button variant="admin-secondary" size="sm" onClick={() => setCategoryFilter('all')}>
            Reset Category Filter
          </Button>
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <section className="admin-metrics-grid" aria-busy={loading}>
            <article className="admin-card metric-card">
              <div className="metric-card__label">Gross Sales</div>
              <div className="metric-card__value">
                {formatINR(report?.totalSales ?? 0)}
              </div>
              <div className="metric-card__helper">Recorded order revenue</div>
            </article>

            <article className="admin-card metric-card">
              <div className="metric-card__label">Orders</div>
              <div className="metric-card__value">{report?.totalOrders ?? 0}</div>
              <div className="metric-card__helper">Recorded orders in range</div>
            </article>

            <article className="admin-card metric-card">
              <div className="metric-card__label">Average Order Value</div>
              <div className="metric-card__value">{formatINR(report?.averageOrderValue ?? 0)}</div>
              <div className="metric-card__helper">Sales divided by orders</div>
            </article>

            <article className="admin-card metric-card">
              <div className="metric-card__label">Estimated Discounts</div>
              <div className="metric-card__value">
                {formatINR(report?.totalDiscountsGranted ?? 0)}
              </div>
              <div className="metric-card__helper">Across active &amp; past offers</div>
            </article>
          </section>

          {/* Sales Trend + Category Breakdown */}
          <section className="admin-panels-grid">
            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="admin-panel-title">Sales &amp; Order Trend</h3>
                <Badge tone="neutral">{dateRange.toUpperCase()}</Badge>
              </div>

              <div className="admin-chart-bars" role="img" aria-label="Sales bar chart">
                {(report?.trendPoints ?? []).map((pt) => {
                  const pct = Math.max(10, Math.round((pt.sales / maxTrendSales) * 100));
                  return (
                    <div key={pt.label} className="admin-chart-col">
                      <span style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                        &#8377;{Math.round(pt.sales / 1000)}k
                      </span>
                      <div className="admin-chart-bar-wrap">
                        <div className="admin-chart-bar" style={{ height: `${pct}%` }} />
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-secondary)' }}>
                        {pt.label}
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--admin-ink-muted)' }}>
                        {pt.orders} ord
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <h3 className="admin-panel-title" style={{ marginBottom: '1rem' }}>
                Sales by Category
              </h3>
              <div className="admin-horiz-list">
                {(report?.categoryBreakdown ?? []).slice(0, 6).map((cat) => {
                  const pct = Math.max(8, Math.round((cat.revenue / maxCategoryRev) * 100));
                  return (
                    <div key={cat.category} className="admin-horiz-row">
                      <div className="admin-horiz-head">
                        <span>{cat.category}</span>
                        <span>
                          {formatINR(cat.revenue)} ({cat.units} units)
                        </span>
                      </div>
                      <div className="admin-horiz-track">
                        <div className="admin-horiz-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Best-Selling & Low-Performing Products */}
          <section className="admin-panels-grid">
            <div className="admin-card">
              <div className="admin-panel-header">
                <h3 className="admin-panel-title">Best-Selling Products</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Units</th>
                      <th scope="col">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.topProducts ?? []).map((p) => (
                      <tr key={p.sku}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>{p.sku}</div>
                        </td>
                        <td>{p.units}</td>
                        <td style={{ fontWeight: 600 }}>{formatINR(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-panel-header">
                <h3 className="admin-panel-title">Low-Performing Products</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Units</th>
                      <th scope="col">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.lowPerformingProducts ?? []).map((p) => (
                      <tr key={p.sku}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>{p.sku}</div>
                        </td>
                        <td>{p.units}</td>
                        <td>{p.stock} units</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Sales by Collection + Offer Usage + Inventory Levels */}
          <section className="admin-panels-grid">
            <div className="admin-card">
              <div className="admin-panel-header">
                <h3 className="admin-panel-title">Offer Usage &amp; Discount Totals</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Offer (Code)</th>
                      <th scope="col">Status</th>
                      <th scope="col">Uses</th>
                      <th scope="col">Discounts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.offerPerformance ?? []).map((off) => (
                      <tr key={off.code}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{off.name}</div>
                          <code style={{ fontSize: '0.75rem' }}>{off.code}</code>
                        </td>
                        <td>
                          <StatusBadge status={off.status} />
                        </td>
                        <td>{off.usageCount}</td>
                        <td style={{ fontWeight: 600 }}>{formatINR(off.estimatedDiscountTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-panel-header">
                <h3 className="admin-panel-title">Inventory Levels &amp; Low Stock</h3>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Total Stock</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report?.inventorySummary ?? []).map((inv) => (
                      <tr key={inv.sku}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{inv.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>{inv.sku}</div>
                        </td>
                        <td>{inv.totalStock} units</td>
                        <td>
                          <StatusBadge status={inv.level} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <div className="admin-card">
            <div className="admin-panel-header">
              <h3 className="admin-panel-title">Sales by Collection</h3>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Collection</th>
                    <th scope="col">Estimated Orders</th>
                    <th scope="col">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {(report?.collectionBreakdown ?? []).map((col) => (
                    <tr key={col.collection}>
                      <td style={{ fontWeight: 600 }}>{col.collection}</td>
                      <td>{col.orders}</td>
                      <td style={{ fontWeight: 600 }}>{formatINR(col.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
