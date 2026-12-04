import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Pencil,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import {
  ACCEPTED_SECTION_IMAGE_ACCEPT,
  sectionMediaService,
} from '@/services/sectionMediaService';
import type { AdminStoreSection } from '@/types/admin';

function isValidCtaDestination(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  return /^https?:\/\/.+/i.test(trimmed);
}

export function AdminStoreSectionsPage() {
  const [sections, setSections] = useState<AdminStoreSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminStoreSection | null>(null);
  const [previewSection, setPreviewSection] = useState<AdminStoreSection | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageNotice, setImageNotice] = useState<string | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadSections = async () => {
    setLoading(true);
    setPageError(null);
    try {
      const data = await adminService.listStoreSections();
      setSections(data);
    } catch (err: unknown) {
      setPageError(
        err instanceof Error ? err.message : 'Unable to load store sections.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSections();
  }, []);

  const openEditor = (section: AdminStoreSection) => {
    setEditing({ ...section });
    setFormError(null);
    setImageError(null);
    setImageNotice(
      section.imageStorageMode === 'local-preview'
        ? 'This image is only a browser preview; upload it again to save it.'
        : null,
    );
    setDragActive(false);
  };

  const closeEditor = () => {
    setEditing(null);
    setFormError(null);
    setImageError(null);
    setImageNotice(null);
    setDragActive(false);
  };

  const processSelectedFile = async (file: File | undefined | null) => {
    if (!file || !editing) return;
    setImageError(null);
    setFormError(null);
    setProcessingImage(true);
    try {
      const prepared = await sectionMediaService.prepareSectionImage(file);
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              imageUrl: prepared.previewUrl,
              imageFileName: prepared.fileName,
              imageStorageMode: prepared.storageMode,
              imageAlt:
                prev.imageAlt && prev.imageAlt.trim().length > 0
                  ? prev.imageAlt
                  : `${prev.label} banner image`,
            }
          : prev,
      );
      setImageNotice(prepared.notice);
    } catch (err: unknown) {
      setImageError(
        err instanceof Error
          ? err.message
          : 'Unable to preview the selected image file.',
      );
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    void processSelectedFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    void processSelectedFile(file);
  };

  const handleRemoveImage = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      imageUrl: '',
      imageAlt: '',
      imageFileName: undefined,
      imageStorageMode: undefined,
    });
    setImageError(null);
    setImageNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;

    const trimmedHeading = editing.heading.trim();
    const trimmedSubheading = editing.subheading.trim();
    const trimmedCtaLabel = editing.ctaLabel.trim();
    const trimmedCtaTarget = editing.ctaTarget.trim();
    const trimmedImageUrl = (editing.imageUrl ?? '').trim();
    const trimmedAlt = (editing.imageAlt ?? '').trim();

    if (!trimmedHeading) {
      setFormError('Section heading / copy is required.');
      return;
    }

    if (trimmedImageUrl && !trimmedAlt) {
      setFormError(
        'Please enter descriptive alt text for the selected image to support accessibility.',
      );
      return;
    }

    if ((trimmedCtaLabel && !trimmedCtaTarget) || (!trimmedCtaLabel && trimmedCtaTarget)) {
      setFormError(
        'Provide both a CTA button label and destination link, or leave both blank.',
      );
      return;
    }

    if (!isValidCtaDestination(trimmedCtaTarget)) {
      setFormError(
        'CTA destination link must start with "/" (e.g. /collections/casual) or "https://".',
      );
      return;
    }

    const payload: AdminStoreSection = {
      ...editing,
      heading: trimmedHeading,
      subheading: trimmedSubheading,
      ctaLabel: trimmedCtaLabel,
      ctaTarget: trimmedCtaTarget,
      imageUrl: trimmedImageUrl,
      imageAlt: trimmedImageUrl ? trimmedAlt : '',
    };

    setSaving(true);
    setFormError(null);
    try {
      const next = await adminService.saveStoreSection(payload);
      setSections(next);
      setFeedback(
        `Saved "${payload.label}" (${payload.published ? 'Published' : 'Unpublished'}).`,
      );
      closeEditor();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to save section changes. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (section: AdminStoreSection) => {
    setPageError(null);
    try {
      const updated = { ...section, published: !section.published };
      const next = await adminService.saveStoreSection(updated);
      setSections(next);
      setFeedback(
        `${updated.published ? 'Published' : 'Unpublished'} "${updated.label}".`,
      );
      if (previewSection?.id === updated.id) {
        setPreviewSection(null);
      }
    } catch (err: unknown) {
      setPageError(
        err instanceof Error ? err.message : 'Unable to update section publish status.',
      );
    }
  };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-head__title">Store Sections</h2>
          <p className="admin-page-head__sub">
            Manage homepage banners, announcement bar, featured collections, New Arrivals, and Best Sellers.
          </p>
        </div>

        <Button to="/" variant="admin-secondary">
          Open Live Storefront
        </Button>
      </div>

      {feedback && (
        <div className="admin-banner admin-banner--success" role="status">
          <span>{feedback}</span>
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

      {pageError && (
        <div className="admin-banner admin-banner--error" role="alert">
          <span>{pageError}</span>
          <Button variant="admin-secondary" size="sm" onClick={loadSections}>
            Retry
          </Button>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-panel-header">
          <h3 className="admin-panel-title">Homepage &amp; Global Storefront Sections</h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--admin-ink-muted)' }}>
            {loading
              ? 'Loading…'
              : `${sections.filter((s) => s.published).length} published`}
          </span>
        </div>

        <div className="admin-alert-list">
          {sections.map((section) => (
            <div key={section.id} className="admin-alert-row" style={{ flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  minWidth: '15rem',
                  flex: 1,
                }}
              >
                {section.imageUrl && (
                  <img
                    src={section.imageUrl}
                    alt={section.imageAlt || section.label}
                    className="admin-thumb"
                  />
                )}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{section.label}</strong>
                    <StatusBadge status={section.published ? 'Published' : 'Unpublished'} />
                    {section.imageUrl && section.imageStorageMode === 'local-preview' && (
                      <Badge tone="warning">Local preview</Badge>
                    )}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--admin-ink)', marginTop: '0.15rem' }}>
                    {section.heading}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                    {section.ctaLabel && section.ctaTarget
                      ? `CTA: ${section.ctaLabel} (${section.ctaTarget})`
                      : 'No CTA button'}{' '}
                    &middot; Updated {section.updatedAt}
                  </div>
                </div>
              </div>

              <div className="admin-action-row">
                <Button
                  variant="admin-secondary"
                  size="sm"
                  onClick={() => setPreviewSection(section)}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>Preview</span>
                </Button>
                <Button
                  variant="admin-secondary"
                  size="sm"
                  onClick={() => openEditor(section)}
                >
                  <Pencil size={14} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="admin-secondary"
                  size="sm"
                  onClick={() => handleTogglePublish(section)}
                >
                  {section.published ? (
                    <>
                      <EyeOff size={14} aria-hidden="true" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <Globe size={14} aria-hidden="true" />
                      <span>Publish</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Section Modal */}
      {editing && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditor();
          }}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sec-edit-title"
          >
            <div className="admin-modal__header">
              <h3 id="sec-edit-title" className="admin-panel-title">
                Edit {editing.label}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close editor"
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

                <div className="field">
                  <label htmlFor="sec-heading" className="field__label field__label--plain">
                    Heading / Copy
                  </label>
                  <input
                    id="sec-heading"
                    className="admin-input"
                    value={editing.heading}
                    onChange={(e) => {
                      setEditing({ ...editing, heading: e.target.value });
                      if (formError) setFormError(null);
                    }}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="sec-sub" className="field__label field__label--plain">
                    Subheading
                  </label>
                  <textarea
                    id="sec-sub"
                    className="admin-textarea"
                    value={editing.subheading}
                    onChange={(e) =>
                      setEditing({ ...editing, subheading: e.target.value })
                    }
                  />
                </div>

                {/* Image Picker & Live Preview */}
                <div className="field">
                  <span className="field__label field__label--plain">
                    Section Image (Optional)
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
                      id="sec-image-input"
                      type="file"
                      accept={ACCEPTED_SECTION_IMAGE_ACCEPT}
                      className="admin-sr-file-input"
                      aria-describedby="sec-image-hint"
                      onChange={handleFileInputChange}
                    />

                    {editing.imageUrl ? (
                      <div className="admin-upload-preview">
                        <div className="admin-upload-preview__frame">
                          <img
                            src={editing.imageUrl}
                            alt={editing.imageAlt || `${editing.label} preview`}
                            className="admin-upload-preview__img"
                          />
                        </div>

                        <div className="admin-upload-controls">
                          <div className="admin-upload-meta">
                            <span>
                              {editing.imageFileName || editing.imageUrl}
                            </span>
                            {editing.imageStorageMode === 'local-preview' && (
                              <Badge tone="warning">Local Preview Only</Badge>
                            )}
                          </div>

                          <div className="admin-action-row">
                            <Button
                              type="button"
                              variant="admin-secondary"
                              size="sm"
                              disabled={processingImage}
                              aria-describedby="sec-image-hint"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <RefreshCw size={14} aria-hidden="true" />
                              <span>
                                {processingImage ? 'Loading…' : 'Replace Image'}
                              </span>
                            </Button>

                            <Button
                              type="button"
                              variant="admin-secondary"
                              size="sm"
                              onClick={handleRemoveImage}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>Remove Image</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: '0.6rem',
                        }}
                      >
                        <div style={{ fontSize: '0.85rem', color: 'var(--admin-ink-secondary)' }}>
                          Choose a banner or section image from your device, or drag and drop a file here.
                        </div>
                        <Button
                          type="button"
                          variant="admin-secondary"
                          size="sm"
                          disabled={processingImage}
                          aria-describedby="sec-image-hint"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <ImagePlus size={15} aria-hidden="true" />
                          <span>
                            {processingImage ? 'Reading image…' : 'Choose Image File'}
                          </span>
                        </Button>
                      </div>
                    )}

                    <p
                      id="sec-image-hint"
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--admin-ink-muted)',
                        margin: 0,
                      }}
                    >
                      Accepted formats: JPG, PNG, WebP, or AVIF up to 2 MB.
                    </p>

                    {imageNotice && (
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#92400E',
                          backgroundColor: '#FEF3C7',
                          border: '1px solid #FDE68A',
                          padding: '0.45rem 0.65rem',
                          borderRadius: 'var(--radius-xs)',
                        }}
                      >
                        {imageNotice}
                      </div>
                    )}

                    {imageError && (
                      <div className="admin-banner admin-banner--error" role="alert">
                        <span>{imageError}</span>
                      </div>
                    )}
                  </div>
                </div>

                {editing.imageUrl && (
                  <div className="field">
                    <label htmlFor="sec-image-alt" className="field__label field__label--plain">
                      Image Alt Text (Accessibility)
                    </label>
                    <input
                      id="sec-image-alt"
                      className="admin-input"
                      placeholder="Describe what the image shows for screen readers"
                      value={editing.imageAlt ?? ''}
                      onChange={(e) => {
                        setEditing({ ...editing, imageAlt: e.target.value });
                        if (formError) setFormError(null);
                      }}
                      required
                    />
                  </div>
                )}

                {editing.supportsCta !== false && (
                  <div className="admin-form-grid">
                    <div className="field">
                      <label htmlFor="sec-cta-lbl" className="field__label field__label--plain">
                        CTA Button Label (Optional)
                      </label>
                      <input
                        id="sec-cta-lbl"
                        className="admin-input"
                        placeholder="e.g. Shop Casual"
                        value={editing.ctaLabel}
                        onChange={(e) => {
                          setEditing({ ...editing, ctaLabel: e.target.value });
                          if (formError) setFormError(null);
                        }}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="sec-cta-url" className="field__label field__label--plain">
                        Destination Link (Optional)
                      </label>
                      <input
                        id="sec-cta-url"
                        className="admin-input"
                        placeholder="e.g. /collections/casual"
                        value={editing.ctaTarget}
                        onChange={(e) => {
                          setEditing({ ...editing, ctaTarget: e.target.value });
                          if (formError) setFormError(null);
                        }}
                      />
                    </div>
                  </div>
                )}

                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) =>
                      setEditing({ ...editing, published: e.target.checked })
                    }
                  />
                  <span>Publish section on live storefront</span>
                </label>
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
                    type="button"
                    variant="admin-secondary"
                    onClick={() => {
                      setPreviewSection(editing);
                    }}
                  >
                    Preview
                  </Button>
                  <Button
                    type="submit"
                    variant="admin-primary"
                    disabled={saving || processingImage}
                  >
                    {saving ? 'Saving…' : 'Save Section'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Before Publishing / Unpublishing */}
      {previewSection && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewSection(null);
          }}
        >
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sec-prev-title"
          >
            <div className="admin-modal__header">
              <h3 id="sec-prev-title" className="admin-panel-title">
                Storefront Preview — {previewSection.label}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close preview"
                onClick={() => setPreviewSection(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="admin-modal__body">
              <div
                style={{
                  backgroundColor: '#F3EFE9',
                  border: '1px solid #E4DFD6',
                  padding: '1.5rem',
                  display: 'grid',
                  gap: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.7rem',
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    color: '#4D4A44',
                  }}
                >
                  SWAG FASHION ·{' '}
                  {previewSection.published ? 'PUBLISHED' : 'UNPUBLISHED DRAFT'}
                </span>
                <h4
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.75rem',
                    fontWeight: 400,
                    color: '#141413',
                  }}
                >
                  {previewSection.heading}
                </h4>
                <p style={{ fontSize: '0.9rem', color: '#4D4A44' }}>
                  {previewSection.subheading}
                </p>
                {previewSection.imageUrl && (
                  <img
                    src={previewSection.imageUrl}
                    alt={previewSection.imageAlt || previewSection.label}
                    style={{
                      width: '100%',
                      maxHeight: '14rem',
                      objectFit: 'cover',
                      borderRadius: '2px',
                    }}
                  />
                )}
                {previewSection.ctaLabel && (
                  <div>
                    <span
                      className="btn btn--primary btn--sm"
                      style={{ pointerEvents: 'none' }}
                    >
                      {previewSection.ctaLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="admin-modal__footer">
              <Button
                variant="admin-secondary"
                onClick={() => setPreviewSection(null)}
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
