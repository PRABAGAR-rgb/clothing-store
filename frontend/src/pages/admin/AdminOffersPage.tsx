import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/Button';
import { adminService, getOfferStatus } from '@/services/adminService';
import { formatINR } from '@/utils/currency';
import type {
  AdminCollection,
  AdminOffer,
  AdminProductRecord,
  OfferDiscountType,
  OfferScope,
  OfferStatus,
} from '@/types/admin';

export function AdminOffersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [offers, setOffers] = useState<AdminOffer[]>([]);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | OfferStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editing, setEditing] = useState<AdminOffer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminOffer | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    const [off, cols, prods] = await Promise.all([
      adminService.listOffers(),
      adminService.listCollections(),
      adminService.listProducts(),
    ]);
    setOffers(off);
    setCollections(cols);
    setProducts(prods.filter((p) => !p.archived));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditor = (offer: AdminOffer | null) => {
    setFormError(null);
    if (!offer) {
      setEditing({
        id: `off-${Date.now()}`,
        name: '',
        code: '',
        discountType: 'percentage',
        discountValue: 15,
        startDate: '2026-12-03',
        endDate: '2026-12-31',
        scope: 'all',
        eligibleIds: [],
        minPurchase: 2000,
        usageCount: 0,
      });
      return;
    }
    setEditing({ ...offer, eligibleIds: [...offer.eligibleIds] });
  };

  useEffect(() => {
    if (searchParams.get('action') === 'new' && !loading) {
      openEditor(null);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, loading, setSearchParams]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offers.filter((offer) => {
      const status = getOfferStatus(offer);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        offer.name.toLowerCase().includes(q) ||
        offer.code.toLowerCase().includes(q)
      );
    });
  }, [offers, statusFilter, searchQuery]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;

    if (!editing.name.trim() || !editing.code.trim()) {
      setFormError('Offer name and discount code are required.');
      return;
    }
    if (editing.discountValue <= 0) {
      setFormError('Discount value must be greater than zero.');
      return;
    }
    if (editing.discountType === 'percentage' && editing.discountValue > 90) {
      setFormError('Percentage discount cannot exceed 90%.');
      return;
    }
    if (editing.endDate < editing.startDate) {
      setFormError('End date must be on or after the start date.');
      return;
    }

    const normalized: AdminOffer = {
      ...editing,
      name: editing.name.trim(),
      code: editing.code.trim().toUpperCase(),
      eligibleIds: editing.scope === 'all' ? [] : editing.eligibleIds,
    };

    const next = await adminService.saveOffer(normalized);
    setOffers(next);
    setFeedback(`Saved offer "${normalized.name}" (${normalized.code}).`);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const next = await adminService.deleteOffer(deleteTarget.id);
    setOffers(next);
    setFeedback(`Deleted offer "${deleteTarget.name}".`);
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Offers &amp; Discount Campaigns</h2>
          <p className="admin-page-head__sub">
            Manage discount codes, eligibility rules, active schedules, and campaign usage.
          </p>
        </div>

        <Button variant="admin-primary" onClick={() => openEditor(null)}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Create Offer</span>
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

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-toolbar__filters">
            <div className="field">
              <label htmlFor="off-search" className="field__label field__label--plain">
                Search
              </label>
              <input
                id="off-search"
                type="search"
                className="admin-input"
                placeholder="Offer name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="off-status" className="field__label field__label--plain">
                Status
              </label>
              <select
                id="off-status"
                className="admin-input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | OfferStatus)}
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>

          <span style={{ fontSize: '0.8125rem', color: 'var(--admin-ink-secondary)' }}>
            {loading ? 'Loading…' : `${filteredOffers.length} offers`}
          </span>
        </div>

        {filteredOffers.length === 0 && !loading ? (
          <div className="admin-empty-box">
            <p>No offers match your filter criteria.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Offer &amp; Code</th>
                  <th scope="col">Discount</th>
                  <th scope="col">Eligibility</th>
                  <th scope="col">Schedule</th>
                  <th scope="col">Status</th>
                  <th scope="col">Usage</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOffers.map((offer) => {
                  const status = getOfferStatus(offer);
                  return (
                    <tr key={offer.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{offer.name}</div>
                        <code style={{ fontSize: '0.75rem', background: '#F3F4F6', padding: '0.1rem 0.35rem', borderRadius: '3px' }}>
                          {offer.code}
                        </code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {offer.discountType === 'percentage'
                            ? `${offer.discountValue}% off`
                            : `${formatINR(offer.discountValue)} off`}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                          {offer.minPurchase ? `Min. ${formatINR(offer.minPurchase)}` : 'No minimum'}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {offer.scope === 'all'
                          ? 'All Menswear'
                          : `${offer.eligibleIds.length} ${offer.scope}`}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)' }}>
                        {offer.startDate} &rarr; {offer.endDate}
                      </td>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                      <td style={{ fontWeight: 600 }}>{offer.usageCount} uses</td>
                      <td>
                        <div className="admin-action-row">
                          <Button
                            variant="admin-secondary"
                            size="sm"
                            onClick={() => openEditor(offer)}
                          >
                            <Pencil size={14} aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="admin-secondary"
                            size="sm"
                            aria-label={`Delete ${offer.name}`}
                            onClick={() => setDeleteTarget(offer)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Offer Modal */}
      {editing && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="offer-modal-title">
            <div className="admin-modal__header">
              <h3 id="offer-modal-title" className="admin-panel-title">
                {offers.some((o) => o.id === editing.id) ? 'Edit Offer' : 'Create Offer'}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => setEditing(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} noValidate>
              <div className="admin-modal__body">
                {formError && (
                  <div className="admin-banner admin-banner--error" role="alert">
                    <span>{formError}</span>
                  </div>
                )}

                <div className="admin-form-grid">
                  <div className="field">
                    <label htmlFor="of-name" className="field__label field__label--plain">
                      Offer Name
                    </label>
                    <input
                      id="of-name"
                      className="admin-input"
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-code" className="field__label field__label--plain">
                      Promo Code
                    </label>
                    <input
                      id="of-code"
                      className="admin-input"
                      placeholder="e.g. SWAG20"
                      value={editing.code}
                      onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-type" className="field__label field__label--plain">
                      Discount Type
                    </label>
                    <select
                      id="of-type"
                      className="admin-input"
                      value={editing.discountType}
                      onChange={(e) =>
                        setEditing({ ...editing, discountType: e.target.value as OfferDiscountType })
                      }
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (&#8377;)</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="of-val" className="field__label field__label--plain">
                      Discount Value
                    </label>
                    <input
                      id="of-val"
                      type="number"
                      min={1}
                      className="admin-input"
                      value={editing.discountValue}
                      onChange={(e) =>
                        setEditing({ ...editing, discountValue: Number(e.target.value) || 0 })
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-start" className="field__label field__label--plain">
                      Start Date
                    </label>
                    <input
                      id="of-start"
                      type="date"
                      className="admin-input"
                      value={editing.startDate}
                      onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-end" className="field__label field__label--plain">
                      End Date
                    </label>
                    <input
                      id="of-end"
                      type="date"
                      className="admin-input"
                      value={editing.endDate}
                      onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-min" className="field__label field__label--plain">
                      Minimum Purchase (&#8377; optional)
                    </label>
                    <input
                      id="of-min"
                      type="number"
                      min={0}
                      className="admin-input"
                      placeholder="None"
                      value={editing.minPurchase ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          minPurchase: e.target.value.trim() ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="of-scope" className="field__label field__label--plain">
                      Applies To
                    </label>
                    <select
                      id="of-scope"
                      className="admin-input"
                      value={editing.scope}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          scope: e.target.value as OfferScope,
                          eligibleIds: [],
                        })
                      }
                    >
                      <option value="all">All Menswear Products</option>
                      <option value="collections">Specific Collections</option>
                      <option value="products">Specific Products</option>
                    </select>
                  </div>
                </div>

                {editing.scope === 'collections' && (
                  <div className="field">
                    <span className="field__label field__label--plain">Eligible Collections</span>
                    <div style={{ display: 'grid', gap: '0.4rem' }}>
                      {collections.map((col) => {
                        const checked = editing.eligibleIds.includes(col.id);
                        return (
                          <label key={col.id} className="filter-check">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setEditing({
                                  ...editing,
                                  eligibleIds: checked
                                    ? editing.eligibleIds.filter((id) => id !== col.id)
                                    : [...editing.eligibleIds, col.id],
                                })
                              }
                            />
                            <span>{col.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {editing.scope === 'products' && (
                  <div className="field">
                    <span className="field__label field__label--plain">Eligible Products</span>
                    <div style={{ display: 'grid', gap: '0.35rem', maxHeight: '10rem', overflowY: 'auto' }}>
                      {products.slice(0, 12).map((prod) => {
                        const checked = editing.eligibleIds.includes(prod.id);
                        return (
                          <label key={prod.id} className="filter-check">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setEditing({
                                  ...editing,
                                  eligibleIds: checked
                                    ? editing.eligibleIds.filter((id) => id !== prod.id)
                                    : [...editing.eligibleIds, prod.id],
                                })
                              }
                            />
                            <span>
                              {prod.name} ({prod.sku})
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="admin-modal__footer">
                <Button variant="admin-secondary" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="admin-primary">
                  Save Offer
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Offer?"
        description={`Removing "${deleteTarget?.name}" (${deleteTarget?.code}) disables the code immediately.`}
        confirmLabel="Delete Offer"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </>
  );
}
