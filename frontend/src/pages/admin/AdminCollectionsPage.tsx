import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import {
  ACCEPTED_SECTION_IMAGE_ACCEPT,
  sectionMediaService,
} from '@/services/sectionMediaService';
import { formatINR } from '@/utils/currency';
import type { AdminCollection, AdminProductRecord } from '@/types/admin';

function slugifyTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const COVER_IMAGE_PRESETS = [
  { label: 'Botanical Shirts', url: '/images/look-06.jpg' },
  { label: 'Motorsport Tees', url: '/images/look-14.jpg' },
  { label: 'Tartan Overshirts', url: '/images/look-08.jpg' },
  { label: 'Flame Hoodies', url: '/images/look-09.jpg' },
  { label: 'High-Top Sneakers', url: '/images/footwear-03.jpg' },
];

export function AdminCollectionsPage() {
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminCollection | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminCollection | null>(null);

  const [productSearch, setProductSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [coverPreviewBroken, setCoverPreviewBroken] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    setUploadError(null);
    setUploadNotice(null);
    setCoverPreviewBroken(false);
    setProductSearch('');
    setDragActive(false);

    if (!col) {
      setIsCreating(true);
      setSlugManuallyEdited(false);
      setEditing({
        id: `col-${Date.now()}`,
        slug: '',
        title: '',
        description: '',
        imageUrl: '',
        featured: false,
        productIds: [],
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      return;
    }

    setIsCreating(false);
    setSlugManuallyEdited(true);
    setEditing({ ...col, productIds: [...col.productIds] });
  };

  const closeEditor = () => {
    setEditing(null);
    setFormError(null);
    setUploadError(null);
    setUploadNotice(null);
    setCoverPreviewBroken(false);
    setDragActive(false);
  };

  const handleUploadCoverFile = async (file: File | null | undefined) => {
    if (!file || !editing) return;
    setUploadError(null);
    setUploadNotice(null);
    setFormError(null);
    setUploadingImage(true);
    try {
      const uploaded = await sectionMediaService.prepareSectionImage(file);
      setCoverPreviewBroken(false);
      setEditing((prev) => (prev ? { ...prev, imageUrl: uploaded.previewUrl } : prev));
      setUploadNotice(
        `Uploaded "${uploaded.fileName}" (${uploaded.previewUrl}). Save the collection to apply changes.`,
      );
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload collection cover image.',
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleUploadCoverFile(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    void handleUploadCoverFile(event.dataTransfer.files?.[0]);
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
    if (!editing || saving || uploadingImage) return;

    const trimmedTitle = editing.title.trim();
    const trimmedDescription = editing.description.trim();
    const normalizedSlug = slugifyTitle(editing.slug || trimmedTitle);

    if (!trimmedTitle) {
      setFormError('Collection title is required.');
      return;
    }
    if (!normalizedSlug) {
      setFormError('Collection URL slug must contain letters or numbers.');
      return;
    }
    if (!trimmedDescription) {
      setFormError('Collection description is required.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const next = await adminService.saveCollection({
        ...editing,
        title: trimmedTitle,
        slug: normalizedSlug,
        description: trimmedDescription,
        imageUrl: editing.imageUrl.trim(),
      });
      setCollections(next);
      setFeedback(
        `${isCreating ? 'Created' : 'Saved'} collection "${trimmedTitle}" (/${normalizedSlug}).`,
      );
      closeEditor();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save collection.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const next = await adminService.deleteCollection(deleteTarget.id);
      setCollections(next);
      setFeedback(`Deleted collection "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete collection.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const availableMatches = useMemo(() => {
    if (!editing) return [];
    const selectedSet = new Set(editing.productIds);
    const q = productSearch.trim().toLowerCase();
    return products
      .filter((p) => !selectedSet.has(p.id))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q),
      )
      .slice(0, 50);
  }, [editing, products, productSearch]);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Collections</h2>
          <p className="admin-page-head__sub">
            Create menswear collections, upload custom cover banners, search &amp; order products, and manage homepage placement.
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
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss"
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
        <div className="admin-panel-header">
          <h3 className="admin-panel-title">All Collections ({collections.length})</h3>
        </div>

        {loading ? (
          <div className="admin-empty-box">
            <p>Loading collections…</p>
          </div>
        ) : collections.length === 0 ? (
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
                        {col.imageUrl ? (
                          <img
                            src={col.imageUrl}
                            alt={col.title}
                            className="admin-thumb"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div
                            className="admin-thumb"
                            aria-hidden="true"
                            style={{
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: '0.65rem',
                              color: 'var(--admin-ink-muted)',
                            }}
                          >
                            No img
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{col.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                            /collections/{col.slug}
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
                          to={`/collections/${col.slug}`}
                          aria-label={`View ${col.title} on storefront`}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          <span>View</span>
                        </Button>
                        <Button
                          variant="admin-secondary"
                          size="sm"
                          onClick={() => openEditor(col)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Edit &amp; Order</span>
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
            if (e.target === e.currentTarget) closeEditor();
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
                {isCreating ? 'Create Collection' : `Edit Collection — ${editing.title || 'Untitled'}`}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close collection modal"
                onClick={closeEditor}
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
                      Collection Title *
                    </label>
                    <input
                      id="col-title"
                      className="admin-input"
                      placeholder="e.g. Monsoon Outerwear Edit"
                      value={editing.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                title,
                                slug: !slugManuallyEdited ? slugifyTitle(title) : prev.slug,
                              }
                            : prev,
                        );
                        if (formError) setFormError(null);
                      }}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="col-slug" className="field__label field__label--plain">
                      URL Slug *
                    </label>
                    <input
                      id="col-slug"
                      className="admin-input"
                      placeholder="auto-generated-from-title"
                      value={editing.slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setEditing({ ...editing, slug: e.target.value });
                        if (formError) setFormError(null);
                      }}
                    />
                    <span style={{ fontSize: '0.72rem', color: 'var(--admin-ink-muted)', marginTop: '0.2rem', display: 'block' }}>
                      Storefront URL: /collections/{slugifyTitle(editing.slug || editing.title) || 'slug'}
                    </span>
                  </div>

                  <div className="field admin-form-grid__full">
                    <label htmlFor="col-desc" className="field__label field__label--plain">
                      Description *
                    </label>
                    <textarea
                      id="col-desc"
                      className="admin-textarea"
                      placeholder="Describe the theme, fabrics, and menswear pieces in this collection..."
                      value={editing.description}
                      onChange={(e) => {
                        setEditing({ ...editing, description: e.target.value });
                        if (formError) setFormError(null);
                      }}
                      required
                    />
                  </div>

                  <div className="field admin-form-grid__full">
                    <label className="filter-check">
                      <input
                        type="checkbox"
                        checked={editing.featured}
                        onChange={(e) =>
                          setEditing({ ...editing, featured: e.target.checked })
                        }
                      />
                      <span style={{ fontWeight: 500 }}>Feature on Storefront Homepage</span>
                    </label>
                  </div>

                  {/* Cover Image Upload & Preview */}
                  <div className="field admin-form-grid__full">
                    <span className="field__label field__label--plain">
                      Collection Cover Image
                    </span>

                    <div
                      className={`admin-upload-zone ${dragActive ? 'admin-upload-zone--active' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDrop}
                    >
                      <input
                        ref={fileInputRef}
                        id="col-cover-file"
                        type="file"
                        accept={ACCEPTED_SECTION_IMAGE_ACCEPT}
                        className="admin-sr-file-input"
                        aria-describedby="col-cover-hint"
                        onChange={handleFileChange}
                      />

                      {editing.imageUrl ? (
                        <div className="admin-upload-preview">
                          <div className="admin-upload-preview__frame">
                            {coverPreviewBroken ? (
                              <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--admin-ink-muted)' }}>
                                Preview could not be loaded for "{editing.imageUrl}". Replace or choose another image.
                              </div>
                            ) : (
                              <img
                                src={editing.imageUrl}
                                alt={`${editing.title || 'Collection'} cover preview`}
                                className="admin-upload-preview__img"
                                onError={() => setCoverPreviewBroken(true)}
                              />
                            )}
                          </div>

                          <div className="admin-upload-controls">
                            <span className="admin-upload-meta">{editing.imageUrl}</span>
                            <div className="admin-action-row">
                              <Button
                                type="button"
                                variant="admin-secondary"
                                size="sm"
                                disabled={uploadingImage}
                                aria-describedby="col-cover-hint"
                                onClick={() => fileInputRef.current?.click()}
                              >
                                <RefreshCw size={14} aria-hidden="true" />
                                <span>{uploadingImage ? 'Uploading…' : 'Replace Cover'}</span>
                              </Button>
                              <Button
                                type="button"
                                variant="admin-secondary"
                                size="sm"
                                onClick={() => {
                                  setEditing({ ...editing, imageUrl: '' });
                                  setUploadNotice(null);
                                  setUploadError(null);
                                  setCoverPreviewBroken(false);
                                }}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Remove</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', alignItems: 'flex-start' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--admin-ink-secondary)' }}>
                            Upload a custom collection banner from your device, drag &amp; drop a file here, or pick a starter image below.
                          </span>
                          <Button
                            type="button"
                            variant="admin-secondary"
                            size="sm"
                            disabled={uploadingImage}
                            aria-describedby="col-cover-hint"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <ImagePlus size={15} aria-hidden="true" />
                            <span>{uploadingImage ? 'Uploading…' : 'Upload Cover Image'}</span>
                          </Button>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <label htmlFor="col-cover-preset" className="field__label field__label--plain" style={{ margin: 0 }}>
                          Quick preset:
                        </label>
                        <select
                          id="col-cover-preset"
                          className="admin-input"
                          style={{ maxWidth: '16rem' }}
                          value={
                            COVER_IMAGE_PRESETS.some((p) => p.url === editing.imageUrl)
                              ? editing.imageUrl
                              : ''
                          }
                          onChange={(e) => {
                            if (!e.target.value) return;
                            setCoverPreviewBroken(false);
                            setUploadError(null);
                            setUploadNotice(null);
                            setEditing({ ...editing, imageUrl: e.target.value });
                          }}
                        >
                          <option value="">Choose catalog asset…</option>
                          {COVER_IMAGE_PRESETS.map((preset) => (
                            <option key={preset.url} value={preset.url}>
                              {preset.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <p id="col-cover-hint" style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)', margin: 0 }}>
                        Accepted formats: JPG, PNG, WebP, or AVIF up to 2 MB.
                      </p>

                      {uploadNotice && (
                        <div className="admin-banner admin-banner--success" role="status">
                          <span>{uploadNotice}</span>
                        </div>
                      )}

                      {uploadError && (
                        <div className="admin-banner admin-banner--error" role="alert">
                          <span>{uploadError}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Search & Add Products */}
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, margin: 0 }}>
                      Add Products to Collection
                    </h4>

                    <div style={{ position: 'relative', minWidth: 0, width: '100%', flex: '1 1 15rem', maxWidth: '24rem' }}>
                      <label htmlFor="col-prod-search" className="sr-only">
                        Search available products by name, SKU, or category
                      </label>
                      <Search
                        size={15}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '0.7rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--admin-ink-muted)',
                        }}
                      />
                      <input
                        id="col-prod-search"
                        type="search"
                        className="admin-input"
                        style={{ paddingLeft: '2.1rem' }}
                        placeholder="Search products by name, SKU, category..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  {availableMatches.length === 0 ? (
                    <div
                      style={{
                        padding: '0.85rem 1rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8rem',
                        color: 'var(--admin-ink-muted)',
                      }}
                    >
                      {productSearch.trim()
                        ? `No remaining products match "${productSearch.trim()}".`
                        : 'All active catalog products are already in this collection.'}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(15rem, 1fr))',
                        gap: '0.5rem',
                        maxHeight: '11.5rem',
                        overflowY: 'auto',
                        padding: '0.5rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--admin-surface-subtle)',
                      }}
                    >
                      {availableMatches.map((prod) => (
                        <div
                          key={prod.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            padding: '0.45rem 0.6rem',
                            backgroundColor: 'var(--admin-surface)',
                            border: '1px solid var(--admin-border)',
                            borderRadius: 'var(--radius-xs)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="admin-thumb"
                              style={{ width: '2rem', height: '2.4rem' }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {prod.name}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--admin-ink-muted)' }}>
                                {prod.sku} &middot; {formatINR(prod.salePrice ?? prod.price)}
                              </div>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="admin-secondary"
                            size="sm"
                            aria-label={`Add ${prod.name} to collection`}
                            onClick={() =>
                              setEditing((prev) =>
                                prev && !prev.productIds.includes(prod.id)
                                  ? { ...prev, productIds: [...prev.productIds, prod.id] }
                                  : prev,
                              )
                            }
                          >
                            <Plus size={13} aria-hidden="true" />
                            <span>Add</span>
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ordered Products in Collection */}
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 600, margin: 0 }}>
                    Display Order ({editing.productIds.length} products)
                  </h4>

                  {editing.productIds.length === 0 ? (
                    <div
                      className="admin-empty-box"
                      style={{
                        padding: '1.25rem',
                        border: '1px solid var(--admin-border)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <p style={{ margin: 0 }}>
                        No products in this collection yet. Search above and click Add to include garments.
                      </p>
                    </div>
                  ) : (
                    <div
                      className="admin-table-wrap"
                      style={{
                        border: '1px solid var(--admin-border)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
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
                            const prod = productById.get(pid);
                            return (
                              <tr key={pid}>
                                <td style={{ width: '4rem', fontWeight: 600 }}>#{idx + 1}</td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    {prod?.imageUrl && (
                                      <img
                                        src={prod.imageUrl}
                                        alt={prod.name}
                                        className="admin-thumb"
                                        style={{ width: '2rem', height: '2.5rem' }}
                                      />
                                    )}
                                    <div>
                                      <div style={{ fontWeight: 500 }}>
                                        {prod ? prod.name : pid}
                                      </div>
                                      {prod && (
                                        <div style={{ fontSize: '0.72rem', color: 'var(--admin-ink-muted)' }}>
                                          {prod.sku} &middot; {formatINR(prod.salePrice ?? prod.price)}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <div className="admin-action-row">
                                    <Button
                                      type="button"
                                      variant="admin-secondary"
                                      size="sm"
                                      aria-label={`Move ${prod?.name ?? pid} up`}
                                      disabled={idx === 0}
                                      onClick={() => moveProduct(idx, -1)}
                                    >
                                      <ArrowUp size={14} aria-hidden="true" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="admin-secondary"
                                      size="sm"
                                      aria-label={`Move ${prod?.name ?? pid} down`}
                                      disabled={idx === editing.productIds.length - 1}
                                      onClick={() => moveProduct(idx, 1)}
                                    >
                                      <ArrowDown size={14} aria-hidden="true" />
                                    </Button>
                                    <Button
                                      type="button"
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
                                      <X size={14} aria-hidden="true" />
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

              <div className="admin-modal__footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '0.8125rem', color: '#991B1B', fontWeight: 500 }}>
                  {formError ?? ''}
                </div>
                <div className="admin-action-row">
                  <Button type="button" variant="admin-secondary" onClick={closeEditor}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="admin-primary"
                    disabled={saving || uploadingImage}
                  >
                    {saving ? 'Saving…' : 'Save Collection'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Collection?"
        description={`Deleting "${deleteTarget?.title}" removes the collection grouping. Products themselves remain in the catalog.`}
        confirmLabel={deleting ? 'Deleting…' : 'Delete Collection'}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
