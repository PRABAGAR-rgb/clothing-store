import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useAdminContext } from '@/layouts/AdminLayout';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type { AdminProductRecord, PriceAuditEntry } from '@/types/admin';

interface DraftPriceRow {
  regularPrice: string;
  salePrice: string;
  reason: string;
}

export function AdminPricingPage() {
  const { adminRole } = useAdminContext();
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [audit, setAudit] = useState<PriceAuditEntry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftPriceRow>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = async () => {
    const [prods, auditRows] = await Promise.all([
      adminService.listProducts(),
      adminService.listPriceAudit(),
    ]);
    const active = prods.filter((p) => !p.archived);
    setProducts(active);
    setAudit(auditRows);

    const initialDrafts: Record<string, DraftPriceRow> = {};
    for (const p of active) {
      initialDrafts[p.id] = {
        regularPrice: String(p.price),
        salePrice: p.salePrice !== null ? String(p.salePrice) : '',
        reason: '',
      };
    }
    setDrafts(initialDrafts);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const pendingChanges = useMemo(() => {
    const list: Array<{
      product: AdminProductRecord;
      newRegular: number;
      newSale: number | null;
      reason: string;
    }> = [];

    for (const product of products) {
      const draft = drafts[product.id];
      if (!draft) continue;
      const newRegular = Number(draft.regularPrice);
      const newSale = draft.salePrice.trim() ? Number(draft.salePrice) : null;
      if (newRegular !== product.price || newSale !== product.salePrice) {
        list.push({
          product,
          newRegular,
          newSale,
          reason: draft.reason,
        });
      }
    }
    return list;
  }, [products, drafts]);

  const handleConfirmSave = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await adminService.applyPriceUpdates(
        pendingChanges.map((item) => ({
          productId: item.product.id,
          newRegularPrice: item.newRegular,
          newSalePrice: item.newSale,
          reason: item.reason,
        })),
        adminRole,
      );
      const active = res.products.filter((p) => !p.archived);
      setProducts(active);
      setAudit(res.audit);
      const resetDrafts: Record<string, DraftPriceRow> = {};
      for (const p of active) {
        resetDrafts[p.id] = {
          regularPrice: String(p.price),
          salePrice: p.salePrice !== null ? String(p.salePrice) : '',
          reason: '',
        };
      }
      setDrafts(resetDrafts);
      setReviewOpen(false);
      setFeedback(
        `Applied ${pendingChanges.length} price update(s) and recorded audit log entries.`,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Price validation failed.');
      setReviewOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Pricing &amp; Audit Log</h2>
          <p className="admin-page-head__sub">
            Review current vs. proposed prices before saving. Server validation applies once a backend API is connected.
          </p>
        </div>

        <Button
          variant="admin-primary"
          disabled={pendingChanges.length === 0}
          onClick={() => setReviewOpen(true)}
        >
          Review &amp; Save ({pendingChanges.length})
        </Button>
      </div>

      {feedback && (
        <div className="admin-banner admin-banner--success" role="status">
          <span>{feedback}</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => setFeedback(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="admin-banner admin-banner--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="field">
            <label htmlFor="price-search" className="field__label field__label--plain">
              Search Products / SKU
            </label>
            <input
              id="price-search"
              type="search"
              className="admin-input"
              placeholder="Search name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <span style={{ fontSize: '0.8125rem', color: 'var(--admin-ink-secondary)' }}>
            {pendingChanges.length} pending price changes
          </span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Product &amp; Variants</th>
                <th scope="col">Current Price</th>
                <th scope="col">Proposed Regular (&#8377;)</th>
                <th scope="col">Proposed Sale (&#8377;)</th>
                <th scope="col">Audit Note</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const draft = drafts[product.id] ?? {
                  regularPrice: String(product.price),
                  salePrice: product.salePrice !== null ? String(product.salePrice) : '',
                  reason: '',
                };
                const changed = pendingChanges.some((c) => c.product.id === product.id);

                return (
                  <tr
                    key={product.id}
                    style={changed ? { backgroundColor: '#FEF7EC' } : undefined}
                  >
                    <td>
                      <div style={{ fontWeight: 600 }}>{product.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                        {product.sku} &middot; {product.variantStock.length} variants
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{formatINR(product.price)}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                        Sale: {product.salePrice !== null ? formatINR(product.salePrice) : 'None'}
                      </div>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        aria-label={`Proposed regular price for ${product.name}`}
                        className="admin-input"
                        style={{ width: '6.5rem' }}
                        value={draft.regularPrice}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [product.id]: { ...draft, regularPrice: e.target.value },
                          }))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        aria-label={`Proposed sale price for ${product.name}`}
                        className="admin-input"
                        style={{ width: '6.5rem' }}
                        placeholder="—"
                        value={draft.salePrice}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [product.id]: { ...draft, salePrice: e.target.value },
                          }))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        aria-label={`Reason for ${product.name} price change`}
                        className="admin-input"
                        placeholder="Reason (optional)"
                        value={draft.reason}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [product.id]: { ...draft, reason: e.target.value },
                          }))
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Price Audit History */}
      <div className="admin-card">
        <div className="admin-panel-header">
          <h3 className="admin-panel-title">Price Change Audit Log ({audit.length})</h3>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Admin</th>
                <th scope="col">Product (SKU)</th>
                <th scope="col">Previous &rarr; New</th>
                <th scope="col">Reason</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>{entry.timestamp}</td>
                  <td>{entry.adminName}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{entry.productName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                      {entry.sku}
                    </div>
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>
                    Reg: {formatINR(entry.previousRegularPrice)} &rarr; <strong>{formatINR(entry.newRegularPrice)}</strong>
                    <br />
                    Sale: {entry.previousSalePrice !== null ? formatINR(entry.previousSalePrice) : 'None'} &rarr;{' '}
                    <strong>{entry.newSalePrice !== null ? formatINR(entry.newSalePrice) : 'None'}</strong>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)' }}>
                    {entry.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Price Changes Modal */}
      {reviewOpen && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewOpen(false);
          }}
        >
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="price-review-title">
            <div className="admin-modal__header">
              <h3 id="price-review-title" className="admin-panel-title">
                Review Proposed Price Changes ({pendingChanges.length})
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => setReviewOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Current</th>
                      <th scope="col">Proposed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingChanges.map(({ product, newRegular, newSale }) => (
                      <tr key={product.id}>
                        <td style={{ fontWeight: 600 }}>{product.name}</td>
                        <td>
                          Reg {formatINR(product.price)} / Sale{' '}
                          {product.salePrice !== null ? formatINR(product.salePrice) : '—'}
                        </td>
                        <td>
                          <strong>Reg {formatINR(newRegular)}</strong> / Sale{' '}
                          <strong>{newSale !== null ? formatINR(newSale) : '—'}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-modal__footer">
              <Button variant="admin-secondary" onClick={() => setReviewOpen(false)}>
                Cancel
              </Button>
              <Button variant="admin-primary" disabled={saving} onClick={handleConfirmSave}>
                {saving ? 'Applying…' : 'Confirm & Record Audit Log'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
