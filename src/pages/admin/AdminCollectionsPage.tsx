import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import type { AdminCollection, AdminProductRecord } from '@/types/admin';

export function AdminCollectionsPage() {
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminCollection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCollection | null>(null);
  const [addProductId, setAddProductId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cols, prods] = await Promise.all([
        adminService.listCollections(),
        adminService.listProducts(),
      ]);
      setCollections(cols);
      setProducts(prods.filter((p) => !p.archived));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditor = (col: AdminCollection | null) => {
    setFormError(null);
    setAddProductId('');
    if (!col) {
      setEditing({
        id: `col-${Date.now()}`,
        slug: '',
        title: '',
        description: '',
        imageUrl: '/images/look-06.jpg',
        featured: false,
        productIds: [],
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      return;
    }
    setEditing({ ...col, productIds: [...col.productIds] });
  };

  const moveProduct = (index: number, direction: -1 | 1) => {
    if (!editing) return;
    const target = index + direction;
    if (target < 0 || target >= editing.productIds.length) return;
    const next = [...editing.productIds];
    [next[index], next[target]] = [next[target], next[index]];
    setEditing({ ...editing, productIds: next });
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (!editing.title.trim() || !editing.description.trim()) {
      setFormError('Collection title and description are required.');
      return;
    }

    const slug =
      editing.slug.trim() ||
      editing.title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const next = await adminService.saveCollection({ ...editing, slug });
    setCollections(next);
    setFeedback(`Saved collection "${editing.title}".`);
    setEditing(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const next = await adminService.deleteCollection(deleteTarget.id);
    setCollections(next);
    setFeedback(`Deleted collection "${deleteTarget.title}".`);
    setDeleteTarget(null);
  };

  const availableToAdd = editing
    ? products.filter((p) => !editing.productIds.includes(p.id))
    : [];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Collections</h2>
          <p className="admin-page-head__sub">
            Create menswear collections, assign &amp; reorder products, and toggle featured status.
          </p>
        </div>

        <Button variant="admin-primary" onClick={() => openEditor(null)}>
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Create Collection</span>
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
          <Button variant="admin-secondary" size="sm" onClick={loadData}>
            Retry
          </Button>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-panel-header">
          <h3 className="admin-panel-title">All Collections ({collections.length})</h3>
        </div>

        {collections.length === 0 && !loading ? (
          <div className="admin-empty-box">
            <p>No collections found.</p>
            <Button variant="admin-primary" size="sm" onClick={() => openEditor(null)}>
              Create First Collection
            </Button>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Collection</th>
                  <th scope="col">Products</th>
                  <th scope="col">Featured</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {collections.map((col) => (
                  <tr key={col.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img src={col.imageUrl} alt={col.title} className="admin-thumb" />
                        <div>
                          <div style={{ fontWeight: 600 }}>{col.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                            /{col.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{col.productIds.length} items</td>
                    <td>
                      <Badge tone={col.featured ? 'success' : 'neutral'}>
                        {col.featured ? 'Featured' : 'Standard'}
                      </Badge>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)' }}>
                      {col.updatedAt}
                    </td>
                    <td>
                      <div className="admin-action-row">
                        <Button
                          variant="admin-secondary"
                          size="sm"
                          onClick={() => openEditor(col)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Edit &amp; Reorder</span>
                        </Button>
                        <Button
                          variant="admin-secondary"
                          size="sm"
                          aria-label={`Delete ${col.title}`}
                          onClick={() => setDeleteTarget(col)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Collection Modal */}
      {editing && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <div
            className="admin-modal admin-modal--lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="col-modal-title"
          >
            <div className="admin-modal__header">
              <h3 id="col-modal-title" className="admin-panel-title">
                {collections.some((c) => c.id === editing.id)
                  ? `Edit Collection — ${editing.title}`
                  : 'Create Collection'}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close collection modal"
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
                    <label htmlFor="col-title" className="field__label field__label--plain">
                      Collection Title
                    </label>
                    <input
                      id="col-title"
                      className="admin-input"
                      value={editing.title}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="col-slug" className="field__label field__label--plain">
                      URL Slug
                    </label>
                    <input
                      id="col-slug"
                      className="admin-input"
                      placeholder="auto-generated if blank"
                      value={editing.slug}
                      onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="col-img" className="field__label field__label--plain">
                      Collection Cover Image
                    </label>
                    <select
                      id="col-img"
                      className="admin-input"
                      value={editing.imageUrl}
                      onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                    >
                      <option value="/images/look-06.jpg">Botanical Shirts (/images/look-06.jpg)</option>
                      <option value="/images/look-14.jpg">Motorsport Tees (/images/look-14.jpg)</option>
                      <option value="/images/look-08.jpg">Tartan Overshirts (/images/look-08.jpg)</option>
                      <option value="/images/look-09.jpg">Flame Hoodies (/images/look-09.jpg)</option>
                      <option value="/images/footwear-03.jpg">High-Top Sneakers (/images/footwear-03.jpg)</option>
                    </select>
                  </div>

                  <div className="field" style={{ justifyContent: 'center' }}>
                    <label className="filter-check">
                      <input
                        type="checkbox"
                        checked={editing.featured}
                        onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                      />
                      <span style={{ fontWeight: 500 }}>Feature on Storefront Homepage</span>
                    </label>
                  </div>

                  <div className="field admin-form-grid__full">
                    <label htmlFor="col-desc" className="field__label field__label--plain">
                      Description
                    </label>
                    <textarea
                      id="col-desc"
                      className="admin-textarea"
                      value={editing.description}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    />
                  </div>
                </div>

                {/* Add & Reorder Products */}
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                      Products in Collection ({editing.productIds.length})
                    </h4>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <label htmlFor="col-add-prod" className="sr-only">
                        Add product to collection
                      </label>
                      <select
                        id="col-add-prod"
                        className="admin-input"
                        value={addProductId}
                        onChange={(e) => setAddProductId(e.target.value)}
                      >
                        <option value="">Select a product to add…</option>
                        {availableToAdd.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="admin-secondary"
                        size="sm"
                        disabled={!addProductId}
                        onClick={() => {
                          if (!addProductId) return;
                          setEditing({
                            ...editing,
                            productIds: [...editing.productIds, addProductId],
                          });
                          setAddProductId('');
                        }}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {editing.productIds.length === 0 ? (
                    <div className="admin-empty-box" style={{ padding: '1.5rem' }}>
                      <p>No products in this collection yet. Use the selector above to add garments.</p>
                    </div>
                  ) : (
                    <div className="admin-table-wrap" style={{ border: '1px solid var(--admin-border)', borderRadius: 'var(--radius-sm)' }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th scope="col">Order</th>
                            <th scope="col">Product</th>
                            <th scope="col">Reorder / Remove</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editing.productIds.map((pid, idx) => {
                            const prod = products.find((p) => p.id === pid);
                            return (
                              <tr key={pid}>
                                <td style={{ width: '4rem', fontWeight: 600 }}>#{idx + 1}</td>
                                <td>{prod ? `${prod.name} (${prod.sku})` : pid}</td>
                                <td>
                                  <div className="admin-action-row">
                                    <Button
                                      variant="admin-secondary"
                                      size="sm"
                                      aria-label={`Move ${prod?.name ?? pid} up`}
                                      disabled={idx === 0}
                                      onClick={() => moveProduct(idx, -1)}
                                    >
                                      <ArrowUp size={14} />
                                    </Button>
                                    <Button
                                      variant="admin-secondary"
                                      size="sm"
                                      aria-label={`Move ${prod?.name ?? pid} down`}
                                      disabled={idx === editing.productIds.length - 1}
                                      onClick={() => moveProduct(idx, 1)}
                                    >
                                      <ArrowDown size={14} />
                                    </Button>
                                    <Button
                                      variant="admin-secondary"
                                      size="sm"
                                      aria-label={`Remove ${prod?.name ?? pid}`}
                                      onClick={() =>
                                        setEditing({
                                          ...editing,
                                          productIds: editing.productIds.filter((id) => id !== pid),
                                        })
                                      }
                                    >
                                      <X size={14} />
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
              </div>

              <div className="admin-modal__footer">
                <Button variant="admin-secondary" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="admin-primary">
                  Save Collection
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Collection?"
        description={`Deleting "${deleteTarget?.title}" removes the collection grouping. Products themselves remain in the catalog.`}
        confirmLabel="Delete Collection"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
