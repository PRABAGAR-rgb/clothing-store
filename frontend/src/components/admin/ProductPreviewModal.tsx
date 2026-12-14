import { X } from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@/utils/currency';
import type { AdminProductRecord } from '@/types/admin';

interface ProductPreviewModalProps {
  product: AdminProductRecord | null;
  onClose: () => void;
  onEdit?: (product: AdminProductRecord) => void;
}

export function ProductPreviewModal({
  product,
  onClose,
  onEdit,
}: ProductPreviewModalProps) {
  if (!product) return null;

  const primaryImage =
    product.galleryImages?.find((img) => img.isPrimary) ?? product.galleryImages?.[0];
  const displayUrl = primaryImage?.url || product.imageUrl;
  const displayAlt = primaryImage?.alt || product.name;
  const totalStock = product.variantStock.reduce(
    (sum, v) => sum + (v.available === false ? 0 : v.stock),
    0,
  );

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="admin-modal admin-modal--lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-title"
      >
        <div className="admin-modal__header">
          <h3 id="preview-title" className="admin-panel-title">
            Storefront Product Preview — {product.name || 'Untitled Product'}
          </h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close preview"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="admin-modal__body">
          <div className="admin-form-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <img
                src={displayUrl}
                alt={displayAlt}
                style={{
                  width: '100%',
                  aspectRatio: '3 / 4',
                  objectFit: 'cover',
                  borderRadius: '4px',
                  border: '1px solid var(--admin-border)',
                }}
              />

              {product.galleryImages && product.galleryImages.length > 1 && (
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {product.galleryImages.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.alt}
                      style={{
                        width: '3.25rem',
                        height: '4rem',
                        objectFit: 'cover',
                        borderRadius: '3px',
                        border: img.isPrimary
                          ? '2px solid var(--admin-accent)'
                          : '1px solid var(--admin-border)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                <StatusBadge status={product.availabilityStatus} />
                <StatusBadge status={product.visibility} />
                {product.featured && <Badge tone="accent">Featured</Badge>}
                <Badge tone="neutral">{product.fit} Fit</Badge>
              </div>

              <h4
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.5rem',
                  fontWeight: 500,
                }}
              >
                {product.name || 'Untitled Product'}
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--admin-ink-secondary)', margin: 0 }}>
                {product.subtitle}
              </p>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem' }}>
                <strong style={{ fontSize: '1.15rem' }}>
                  {formatINR(product.salePrice ?? product.price)}
                </strong>
                {product.salePrice !== null && (
                  <s style={{ color: 'var(--admin-ink-muted)', fontSize: '0.875rem' }}>
                    {formatINR(product.price)}
                  </s>
                )}
              </div>

              <p style={{ fontSize: '0.85rem', lineHeight: 1.55, margin: 0 }}>
                {product.description}
              </p>

              <div style={{ fontSize: '0.8rem', color: 'var(--admin-ink-secondary)', display: 'grid', gap: '0.3rem' }}>
                <div>
                  <strong>Fabric:</strong> {product.fabric}
                </div>
                <div>
                  <strong>Sizes:</strong> {product.sizes.join(', ') || 'None'}
                </div>
                <div>
                  <strong>Colors:</strong> {product.colors.map((c) => c.name).join(', ') || 'None'}
                </div>
                <div>
                  <strong>Total Available Stock:</strong> {totalStock} units across{' '}
                  {product.variantStock.length} variant(s)
                </div>
                {product.sizeNotes && (
                  <div>
                    <strong>Size Notes:</strong> {product.sizeNotes}
                  </div>
                )}
                {product.shippingSummary && (
                  <div>
                    <strong>Shipping:</strong> {product.shippingSummary}
                  </div>
                )}
              </div>

              {product.tags && product.tags.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {product.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="admin-modal__footer">
          <Button variant="admin-secondary" onClick={onClose}>
            Close
          </Button>
          {onEdit && (
            <Button
              variant="admin-primary"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
            >
              Edit Product
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
