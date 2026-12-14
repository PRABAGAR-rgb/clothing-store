import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  ACCEPTED_SECTION_IMAGE_ACCEPT,
  sectionMediaService,
} from '@/services/sectionMediaService';
import type { AdminProductImage } from '@/types/admin';

interface ProductImageManagerProps {
  images: AdminProductImage[];
  productName: string;
  imageErrors?: Record<string, string>;
  onChange: (nextImages: AdminProductImage[]) => void;
}

export function ProductImageManager({
  images,
  productName,
  imageErrors,
  onChange,
}: ProductImageManagerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadingStatus, setUploadingStatus] = useState<{
    current: number;
    total: number;
    percent: number;
    fileName: string;
  } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const ensurePrimary = (list: AdminProductImage[]): AdminProductImage[] => {
    if (list.length === 0) return [];
    const hasPrimary = list.some((img) => img.isPrimary);
    return list.map((img, idx) => ({
      ...img,
      isPrimary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
    }));
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploadErrors([]);

    const added: AdminProductImage[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setUploadingStatus({
        current: i + 1,
        total: files.length,
        percent: 10,
        fileName: file.name,
      });

      try {
        const result = await sectionMediaService.prepareProductImage(
          file,
          (percent) =>
            setUploadingStatus({
              current: i + 1,
              total: files.length,
              percent,
              fileName: file.name,
            }),
        );
        added.push({
          id: `pimg-${Date.now()}-${i}`,
          url: result.previewUrl,
          alt: productName.trim()
            ? `${productName.trim()} — view ${images.length + added.length + 1}`
            : '',
          isPrimary: images.length === 0 && added.length === 0,
          fileName: result.fileName,
          storageMode: result.storageMode,
          mimeType: result.mimeType,
          fileSize: result.fileSizeBytes,
        });
      } catch (err: unknown) {
        errors.push(
          err instanceof Error ? err.message : `Unable to load "${file.name}".`,
        );
      }
    }

    setUploadingStatus(null);
    if (errors.length > 0) {
      setUploadErrors(errors);
    }
    if (added.length > 0) {
      onChange(ensurePrimary([...images, ...added]));
    }
  };

  const handleMultiInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFilesSelected(event.target.files).finally(() => {
      if (multiInputRef.current) multiInputRef.current.value = '';
    });
  };

  const handleReplaceFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const targetId = replacingId;
    if (!file || !targetId) return;

    setUploadErrors([]);
    setUploadingStatus({
      current: 1,
      total: 1,
      percent: 15,
      fileName: file.name,
    });

    try {
      const result = await sectionMediaService.prepareProductImage(file, (percent) =>
        setUploadingStatus({
          current: 1,
          total: 1,
          percent,
          fileName: file.name,
        }),
      );
      onChange(
        images.map((img) =>
          img.id === targetId
            ? {
                ...img,
                url: result.previewUrl,
                fileName: result.fileName,
                storageMode: result.storageMode,
                mimeType: result.mimeType,
                fileSize: result.fileSizeBytes,
              }
            : img,
        ),
      );
    } catch (err: unknown) {
      setUploadErrors([
        err instanceof Error ? err.message : `Unable to replace image with "${file.name}".`,
      ]);
    } finally {
      setUploadingStatus(null);
      setReplacingId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    void handleFilesSelected(event.dataTransfer.files);
  };

  const handleSetPrimary = (id: string) => {
    onChange(images.map((img) => ({ ...img, isPrimary: img.id === id })));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(ensurePrimary(next));
  };

  const handleRemove = (id: string) => {
    onChange(ensurePrimary(images.filter((img) => img.id !== id)));
  };

  const handleAltChange = (id: string, alt: string) => {
    onChange(images.map((img) => (img.id === id ? { ...img, alt } : img)));
  };

  const hasLocalPreviews = images.some((img) => img.storageMode === 'local-preview');

  return (
    <div className="field">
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
          ref={multiInputRef}
          id="product-images-input"
          type="file"
          multiple
          accept={ACCEPTED_SECTION_IMAGE_ACCEPT}
          className="admin-sr-file-input"
          aria-describedby="product-images-hint"
          onChange={handleMultiInputChange}
        />

        <input
          ref={replaceInputRef}
          type="file"
          accept={ACCEPTED_SECTION_IMAGE_ACCEPT}
          className="admin-sr-file-input"
          aria-label="Replace selected product image"
          onChange={handleReplaceFileChange}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>
              Add Product Photos
            </div>
            <p
              id="product-images-hint"
              style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)', margin: '0.2rem 0 0' }}
            >
              Choose one or more files or drag &amp; drop here. Accepted: JPG, PNG, WebP, or AVIF (max 2 MB each).
            </p>
          </div>

          <Button
            type="button"
            variant="admin-secondary"
            size="sm"
            disabled={Boolean(uploadingStatus)}
            aria-describedby="product-images-hint"
            onClick={() => multiInputRef.current?.click()}
          >
            <ImagePlus size={15} aria-hidden="true" />
            <span>{uploadingStatus ? 'Uploading…' : 'Choose Images'}</span>
          </Button>
        </div>

        {uploadingStatus && (
          <div className="admin-upload-progress" role="status" aria-live="polite">
            <div className="admin-upload-progress__head">
              <span>
                Uploading {uploadingStatus.current} of {uploadingStatus.total}:{' '}
                {uploadingStatus.fileName}
              </span>
              <strong>{uploadingStatus.percent}%</strong>
            </div>
            <div className="admin-upload-progress__track">
              <div
                className="admin-upload-progress__fill"
                style={{ width: `${uploadingStatus.percent}%` }}
              />
            </div>
          </div>
        )}

        {uploadErrors.length > 0 && (
          <div className="admin-banner admin-banner--error" role="alert">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {uploadErrors.map((msg, idx) => (
                <span key={idx}>{msg}</span>
              ))}
            </div>
          </div>
        )}

        {hasLocalPreviews && (
          <div
            style={{
              fontSize: '0.75rem',
              color: '#92400E',
              backgroundColor: '#FEF3C7',
              border: '1px solid #FDE68A',
              padding: '0.5rem 0.75rem',
              borderRadius: 'var(--radius-xs)',
            }}
          >
            <strong>Unsaved Images:</strong> Save the product to attach uploaded images to it.
          </div>
        )}
      </div>

      {images.length === 0 ? (
        <div
          className="admin-empty-box"
          style={{
            border: '1px solid var(--admin-border)',
            borderRadius: 'var(--radius-md)',
            padding: '1.75rem 1rem',
          }}
        >
          <p style={{ margin: 0 }}>No product images added yet.</p>
          <span style={{ fontSize: '0.78rem', color: 'var(--admin-ink-muted)' }}>
            Upload at least one image above so shoppers can inspect this garment on the storefront.
          </span>
        </div>
      ) : (
        <div className="admin-image-grid">
          {images.map((image, idx) => {
            const altError = imageErrors?.[image.id];
            return (
              <div
                key={image.id}
                className={`admin-image-card ${image.isPrimary ? 'admin-image-card--primary' : ''}`}
              >
                <div className="admin-image-card__media">
                  <img
                    src={image.url}
                    alt={image.alt || `${productName || 'Product'} photo ${idx + 1}`}
                    className="admin-image-card__img"
                  />
                  <div className="admin-image-card__badges">
                    {image.isPrimary && <Badge tone="accent">Primary</Badge>}
                    {image.storageMode === 'local-preview' ? (
                    <Badge tone="warning">Local Preview</Badge>
                    ) : (
                      <Badge tone="neutral">Saved Image</Badge>
                    )}
                  </div>
                </div>

                <div className="admin-image-card__body">
                  <div className="field">
                    <label
                      htmlFor={`img-alt-${image.id}`}
                      className="field__label field__label--plain"
                    >
                      Alt Text (Image {idx + 1})
                    </label>
                    <input
                      id={`img-alt-${image.id}`}
                      type="text"
                      className="admin-input"
                      placeholder="Describe angle, color, and garment details"
                      value={image.alt}
                      onChange={(e) => handleAltChange(image.id, e.target.value)}
                      aria-invalid={Boolean(altError)}
                    />
                    {altError && <span className="admin-field-error">{altError}</span>}
                  </div>

                  {image.fileName && (
                    <div style={{ fontSize: '0.72rem', color: 'var(--admin-ink-muted)' }}>
                      File: {image.fileName}
                    </div>
                  )}

                  <div className="admin-image-card__actions">
                    <Button
                      type="button"
                      variant={image.isPrimary ? 'admin-primary' : 'admin-secondary'}
                      size="sm"
                      disabled={Boolean(image.isPrimary)}
                      onClick={() => handleSetPrimary(image.id)}
                    >
                      <Star size={13} aria-hidden="true" />
                      <span>{image.isPrimary ? 'Primary' : 'Set Primary'}</span>
                    </Button>

                    <div className="admin-action-row">
                      <Button
                        type="button"
                        variant="admin-secondary"
                        size="sm"
                        aria-label={`Move image ${idx + 1} earlier`}
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                      >
                        <ArrowUp size={13} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="admin-secondary"
                        size="sm"
                        aria-label={`Move image ${idx + 1} later`}
                        disabled={idx === images.length - 1}
                        onClick={() => handleMove(idx, 1)}
                      >
                        <ArrowDown size={13} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="admin-secondary"
                        size="sm"
                        aria-label={`Replace image ${idx + 1}`}
                        onClick={() => {
                          setReplacingId(image.id);
                          replaceInputRef.current?.click();
                        }}
                      >
                        <RefreshCw size={13} aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="admin-secondary"
                        size="sm"
                        aria-label={`Remove image ${idx + 1}`}
                        onClick={() => handleRemove(image.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
