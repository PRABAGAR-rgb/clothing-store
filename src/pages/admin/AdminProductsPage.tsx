import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Archive, ExternalLink, Eye, Pencil, Plus, RotateCcw, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { ProductPreviewModal } from '@/components/admin/ProductPreviewModal';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import { CANONICAL_CATEGORY_ORDER } from '@/services/catalogFilterUtils';
import { formatINR } from '@/utils/currency';
import type { AdminProductRecord } from '@/types/admin';

interface ProductsNavState {
  feedback?: { message: string; productSlug?: string };
}

export function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; productSlug?: string } | null>(
    () => (location.state as ProductsNavState | null)?.feedback ?? null,
  );

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');

  const [previewProduct, setPreviewProduct] = useState<AdminProductRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminProductRecord | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const prods = await adminService.listProducts();
      setProducts(prods);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
      navigate('/admin/products/new', { replace: true });
    }
  }, [searchParams, setSearchParams, navigate]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'active' && p.archived) return false;
      if (statusFilter === 'archived' && !p.archived) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        Boolean(p.tags?.some((t) => t.toLowerCase().includes(q)))
      );
    });
  }, [products, searchQuery, categoryFilter, statusFilter]);

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    const nextArchived = !archiveTarget.archived;
    const updated = await adminService.setProductArchived(archiveTarget.id, nextArchived);
    setProducts(updated);
    setFeedback({
      message: `${nextArchived ? 'Archived' : 'Restored'} "${archiveTarget.name}".`,
    });
    setArchiveTarget(null);
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Products</h2>
          <p className="admin-page-head__sub">
            Create, edit, preview, and archive menswear products, media galleries, and variant stock.
          </p>
        </div>

        <Button variant="admin-primary" to="/admin/products/new">
          <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Add Product</span>
        </Button>
      </div>

      {feedback && (
        <div className="admin-banner admin-banner--success" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span>{feedback.message}</span>
            {feedback.productSlug && (
              <Link
                to={`/products/${feedback.productSlug}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontWeight: 600,
                  textDecoration: 'underline',
                }}
              >
                <span>View on Storefront</span>
                <ExternalLink size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss notice"
            onClick={() => setFeedback(null)}
          >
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
        <div className="admin-toolbar">
          <div className="admin-toolbar__filters">
            <div className="field">
              <label htmlFor="prod-search" className="field__label field__label--plain">
                Search
              </label>
              <input
                id="prod-search"
                type="search"
                className="admin-input"
                placeholder="Name, SKU, tag, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-cat-filter" className="field__label field__label--plain">
                Category
              </label>
              <select
                id="prod-cat-filter"
                className="admin-input"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {CANONICAL_CATEGORY_ORDER.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-status-filter" className="field__label field__label--plain">
                Status
              </label>
              <select
                id="prod-status-filter"
                className="admin-input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'active' | 'archived' | 'all')}
              >
                <option value="active">Active Catalog</option>
                <option value="archived">Archived Only</option>
                <option value="all">All Items</option>
              </select>
            </div>
          </div>

          <span style={{ fontSize: '0.8125rem', color: 'var(--admin-ink-secondary)' }}>
            {loading ? 'Loading…' : `${filteredProducts.length} products`}
          </span>
        </div>

        {filteredProducts.length === 0 && !loading ? (
          <div className="admin-empty-box">
            <p>No products match your search or filter criteria.</p>
            <Button
              variant="admin-secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStatusFilter('active');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price</th>
                  <th scope="col">Total Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const totalStock = product.variantStock.reduce(
                    (s, v) => s + (v.available === false ? 0 : v.stock),
                    0,
                  );
                  const primaryThumb =
                    product.galleryImages?.find((g) => g.isPrimary)?.url ??
                    product.imageUrl;

                  return (
                    <tr key={product.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <img
                            src={primaryThumb}
                            alt={product.name}
                            className="admin-thumb"
                          />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 600 }}>{product.name}</span>
                              {product.featured && <Badge tone="accent">Featured</Badge>}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                              {product.sku} &middot; {product.fit} Fit
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{product.categoryLabel}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {formatINR(product.salePrice ?? product.price)}
                        </div>
                        {product.salePrice !== null && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)', textDecoration: 'line-through' }}>
                            {formatINR(product.price)}
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ fontWeight: 500 }}>{totalStock} units</span>
                        <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                          {product.variantStock.length} variants
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <StatusBadge status={product.availabilityStatus} />
                          <StatusBadge status={product.visibility} />
                        </div>
                      </td>
                      <td>
                        <div className="admin-action-row">
                          <Button
                            variant="admin-secondary"
                            size="sm"
                            aria-label={`Preview ${product.name}`}
                            onClick={() => setPreviewProduct(product)}
                          >
                            <Eye size={14} aria-hidden="true" />
                            <span>Preview</span>
                          </Button>
                          <Button
                            variant="admin-secondary"
                            size="sm"
                            aria-label={`Edit ${product.name}`}
                            to={`/admin/products/${product.id}/edit`}
                          >
                            <Pencil size={14} aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="admin-secondary"
                            size="sm"
                            onClick={() => setArchiveTarget(product)}
                          >
                            {product.archived ? (
                              <>
                                <RotateCcw size={14} aria-hidden="true" />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Archive size={14} aria-hidden="true" />
                                <span>Archive</span>
                              </>
                            )}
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

      <ProductPreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
        onEdit={(prod) => navigate(`/admin/products/${prod.id}/edit`)}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={archiveTarget?.archived ? 'Restore Product?' : 'Archive Product?'}
        description={
          archiveTarget?.archived
            ? `Restoring "${archiveTarget.name}" makes it available for storefront visibility again.`
            : `Archiving "${archiveTarget?.name}" hides it from active storefront collections without deleting historical order data.`
        }
        confirmLabel={archiveTarget?.archived ? 'Restore Product' : 'Archive Product'}
        destructive={!archiveTarget?.archived}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </>
  );
}
