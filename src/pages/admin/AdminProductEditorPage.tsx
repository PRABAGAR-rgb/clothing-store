import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { ProductImageManager } from '@/components/admin/ProductImageManager';
import { ProductPreviewModal } from '@/components/admin/ProductPreviewModal';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminService } from '@/services/adminService';
import { CANONICAL_CATEGORY_ORDER } from '@/services/catalogFilterUtils';
import { formatINR } from '@/utils/currency';
import type {
  AdminCollection,
  AdminProductImage,
  AdminProductRecord,
  VariantStockRow,
} from '@/types/admin';
import type {
  MenswearCategorySlug,
  ProductFit,
  ProductSize,
} from '@/types/product';

type EditableProductStatus = 'Draft' | 'Active' | 'Archived';

interface FieldErrors {
  name?: string;
  sku?: string;
  description?: string;
  price?: string;
  salePrice?: string;
  weightGrams?: string;
  variants?: string;
  images?: Record<string, string>;
  variantRows?: Record<number, string>;
}

const DEFAULT_NEW_VARIANTS = (baseSku: string, regular: number): VariantStockRow[] => [
  { sku: `${baseSku}-S`, color: 'Jet Black', size: 'S', price: regular, salePrice: null, stock: 10, available: true },
  { sku: `${baseSku}-M`, color: 'Jet Black', size: 'M', price: regular, salePrice: null, stock: 12, available: true },
  { sku: `${baseSku}-L`, color: 'Jet Black', size: 'L', price: regular, salePrice: null, stock: 10, available: true },
  { sku: `${baseSku}-XL`, color: 'Jet Black', size: 'XL', price: regular, salePrice: null, stock: 6, available: true },
];

export function AdminProductEditorPage() {
  const { productId } = useParams<{ productId?: string }>();
  const navigate = useNavigate();
  const isCreateMode = !productId || productId === 'new';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [originalRecord, setOriginalRecord] = useState<AdminProductRecord | null>(null);

  // Core Product Information
  const [recordId, setRecordId] = useState(() => `prod-${Date.now()}`);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MenswearCategorySlug>('t-shirts');
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [sku, setSku] = useState('SF-NEW-001');
  const [status, setStatus] = useState<EditableProductStatus>('Draft');
  const [featured, setFeatured] = useState(false);
  const [tags, setTags] = useState<string[]>(['Menswear']);
  const [tagInput, setTagInput] = useState('');

  // Images
  const [galleryImages, setGalleryImages] = useState<AdminProductImage[]>([]);

  // Variants & Inventory
  const [variants, setVariants] = useState<VariantStockRow[]>(() =>
    DEFAULT_NEW_VARIANTS('SF-NEW-001', 1499),
  );
  const [newVariantSize, setNewVariantSize] = useState('M');
  const [newVariantColor, setNewVariantColor] = useState('Jet Black');

  // Pricing & Details
  const [regularPrice, setRegularPrice] = useState('1499');
  const [salePrice, setSalePrice] = useState('');
  const [fit, setFit] = useState<ProductFit>('Regular');
  const [fabric, setFabric] = useState('100% Heavyweight Cotton');
  const [careText, setCareText] = useState(
    'Machine wash cold inside out on gentle cycle\nLine dry in shade; do not iron prints',
  );
  const [sizeNotes, setSizeNotes] = useState(
    'True to standard Indian menswear sizing. Refer to Size Guide for garment measurements.',
  );
  const [weightGrams, setWeightGrams] = useState('340');
  const [shippingSummary, setShippingSummary] = useState(
    'Free standard delivery across India on orders over ₹2,999. Dispatches within 24 hours.',
  );

  // UI & Validation States
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [removeVariantIdx, setRemoveVariantIdx] = useState<number | null>(null);

  const hydrateFromRecord = (prod: AdminProductRecord | null) => {
    if (!prod) {
      const freshId = `prod-${Date.now()}`;
      setOriginalRecord(null);
      setRecordId(freshId);
      setName('');
      setSubtitle('');
      setDescription('');
      setCategory('t-shirts');
      setCollectionIds([]);
      setSku('SF-NEW-001');
      setStatus('Draft');
      setFeatured(false);
      setTags(['Menswear']);
      setGalleryImages([]);
      const defaultVars = DEFAULT_NEW_VARIANTS('SF-NEW-001', 1499);
      setVariants(defaultVars);
      setRegularPrice('1499');
      setSalePrice('');
      setFit('Regular');
      setFabric('100% Heavyweight Cotton');
      setCareText(
        'Machine wash cold inside out on gentle cycle\nLine dry in shade; do not iron prints',
      );
      setSizeNotes(
        'True to standard Indian menswear sizing. Refer to Size Guide for garment measurements.',
      );
      setWeightGrams('340');
      setShippingSummary(
        'Free standard delivery across India on orders over ₹2,999. Dispatches within 24 hours.',
      );
      setInitialSnapshot(
        JSON.stringify({
          name: '',
          subtitle: '',
          description: '',
          category: 't-shirts',
          collectionIds: [],
          sku: 'SF-NEW-001',
          status: 'Draft',
          featured: false,
          tags: ['Menswear'],
          galleryImages: [],
          variants: defaultVars,
          regularPrice: '1499',
          salePrice: '',
          fit: 'Regular',
          fabric: '100% Heavyweight Cotton',
          careText:
            'Machine wash cold inside out on gentle cycle\nLine dry in shade; do not iron prints',
          sizeNotes:
            'True to standard Indian menswear sizing. Refer to Size Guide for garment measurements.',
          weightGrams: '340',
          shippingSummary:
            'Free standard delivery across India on orders over ₹2,999. Dispatches within 24 hours.',
        }),
      );
      return;
    }

    const mappedStatus: EditableProductStatus = prod.archived
      ? 'Archived'
      : prod.availabilityStatus === 'Draft'
        ? 'Draft'
        : 'Active';

    const mappedImages: AdminProductImage[] =
      prod.galleryImages && prod.galleryImages.length > 0
        ? prod.galleryImages
        : prod.imageUrl
          ? [
              {
                id: `${prod.id}-primary`,
                url: prod.imageUrl,
                alt: prod.name,
                isPrimary: true,
                storageMode: 'saved',
              },
            ]
          : [];

    const mappedVariants: VariantStockRow[] = prod.variantStock.map((v) => ({
      ...v,
      price: v.price ?? prod.price,
      salePrice: v.salePrice !== undefined ? v.salePrice : prod.salePrice,
      available: v.available !== undefined ? v.available : v.stock > 0,
    }));

    const prodTags = prod.tags && prod.tags.length > 0 ? prod.tags : [prod.categoryLabel];
    const prodCare = prod.careInstructions.join('\n');
    const prodSizeNotes =
      prod.sizeNotes ??
      `${prod.fit} fit menswear piece. Check the Size Guide for measurements.`;
    const prodWeight = prod.weightGrams !== undefined && prod.weightGrams !== null ? String(prod.weightGrams) : '340';
    const prodShipping =
      prod.shippingSummary ??
      'Free standard delivery across India on orders over ₹2,999. Dispatches within 24 hours.';

    setOriginalRecord(prod);
    setRecordId(prod.id);
    setName(prod.name);
    setSubtitle(prod.subtitle);
    setDescription(prod.description);
    setCategory(prod.category);
    setCollectionIds(prod.collectionIds);
    setSku(prod.sku);
    setStatus(mappedStatus);
    setFeatured(Boolean(prod.featured));
    setTags(prodTags);
    setGalleryImages(mappedImages);
    setVariants(mappedVariants);
    setRegularPrice(String(prod.price));
    setSalePrice(prod.salePrice !== null ? String(prod.salePrice) : '');
    setFit(prod.fit);
    setFabric(prod.fabric);
    setCareText(prodCare);
    setSizeNotes(prodSizeNotes);
    setWeightGrams(prodWeight);
    setShippingSummary(prodShipping);

    setInitialSnapshot(
      JSON.stringify({
        name: prod.name,
        subtitle: prod.subtitle,
        description: prod.description,
        category: prod.category,
        collectionIds: prod.collectionIds,
        sku: prod.sku,
        status: mappedStatus,
        featured: Boolean(prod.featured),
        tags: prodTags,
        galleryImages: mappedImages,
        variants: mappedVariants,
        regularPrice: String(prod.price),
        salePrice: prod.salePrice !== null ? String(prod.salePrice) : '',
        fit: prod.fit,
        fabric: prod.fabric,
        careText: prodCare,
        sizeNotes: prodSizeNotes,
        weightGrams: prodWeight,
        shippingSummary: prodShipping,
      }),
    );
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([
      adminService.listCollections(),
      isCreateMode ? Promise.resolve(null) : adminService.getProductById(productId!),
    ])
      .then(([cols, prod]) => {
        if (!active) return;
        setCollections(cols);
        if (!isCreateMode && !prod) {
          setLoadError(`Product "${productId}" could not be found.`);
        } else {
          hydrateFromRecord(prod);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load product editor.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, isCreateMode]);

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        name,
        subtitle,
        description,
        category,
        collectionIds,
        sku,
        status,
        featured,
        tags,
        galleryImages,
        variants,
        regularPrice,
        salePrice,
        fit,
        fabric,
        careText,
        sizeNotes,
        weightGrams,
        shippingSummary,
      }),
    [
      name,
      subtitle,
      description,
      category,
      collectionIds,
      sku,
      status,
      featured,
      tags,
      galleryImages,
      variants,
      regularPrice,
      salePrice,
      fit,
      fabric,
      careText,
      sizeNotes,
      weightGrams,
      shippingSummary,
    ],
  );

  const isDirty = Boolean(initialSnapshot) && currentSnapshot !== initialSnapshot;

  const buildCandidateRecord = (targetStatus: EditableProductStatus): AdminProductRecord => {
    const regPrice = Math.max(1, Number(regularPrice) || 0);
    const saleVal = salePrice.trim() ? Number(salePrice) : null;
    const catLabel =
      CANONICAL_CATEGORY_ORDER.find((c) => c.slug === category)?.label ?? category;

    const primaryImage =
      galleryImages.find((img) => img.isPrimary) ?? galleryImages[0];

    const distinctColorsMap = new Map<string, { name: string; hex: string }>();
    for (const v of variants) {
      const cName = v.color.trim();
      if (!cName || distinctColorsMap.has(cName)) continue;
      const existingColor = originalRecord?.colors.find(
        (c) => c.name.toLowerCase() === cName.toLowerCase(),
      );
      distinctColorsMap.set(cName, {
        name: cName,
        hex: existingColor?.hex ?? '#181818',
      });
    }
    if (distinctColorsMap.size === 0) {
      distinctColorsMap.set('Jet Black', { name: 'Jet Black', hex: '#181818' });
    }

    const distinctSizes = Array.from(
      new Set(variants.map((v) => v.size.trim()).filter(Boolean)),
    ) as ProductSize[];

    const normalizedVariants = variants.map((v) => ({
      ...v,
      sku: v.sku.trim().toUpperCase(),
      color: v.color.trim() || 'Default',
      size: v.size.trim() || 'One Size',
      price: v.price !== undefined && Number.isFinite(v.price) ? v.price : regPrice,
      salePrice:
        v.salePrice !== undefined && v.salePrice !== null && Number.isFinite(v.salePrice)
          ? v.salePrice
          : null,
      stock: Math.max(0, Number(v.stock) || 0),
      available: v.available !== false && (Number(v.stock) || 0) > 0,
    }));

    const isArchived = targetStatus === 'Archived';
    const isDraft = targetStatus === 'Draft';

    return {
      id: recordId,
      slug:
        originalRecord?.slug ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') ||
        recordId,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      subtitle: subtitle.trim() || `${fit} Fit ${catLabel}`,
      description: description.trim(),
      category,
      categoryLabel: catLabel,
      collectionIds,
      price: regPrice,
      salePrice: saleVal,
      currency: 'INR',
      fabric: fabric.trim() || '100% Cotton',
      fit,
      careInstructions: careText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      sizeNotes: sizeNotes.trim(),
      weightGrams: weightGrams.trim() ? Number(weightGrams) : null,
      shippingSummary: shippingSummary.trim(),
      tags,
      featured,
      colors: Array.from(distinctColorsMap.values()),
      sizes: distinctSizes.length > 0 ? distinctSizes : (['One Size'] as ProductSize[]),
      imageUrl: primaryImage?.url || '/images/look-04.jpg',
      galleryImages,
      variantStock: normalizedVariants,
      visibility: isArchived || isDraft ? 'Hidden' : 'Visible',
      availabilityStatus: isArchived ? 'Archived' : isDraft ? 'Draft' : 'Available',
      archived: isArchived,
      salesCount: originalRecord?.salesCount ?? 0,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  };

  const validateForm = (targetStatus: EditableProductStatus): FieldErrors => {
    const errors: FieldErrors = {};
    const imageErrors: Record<string, string> = {};
    const variantRowErrors: Record<number, string> = {};

    if (!name.trim()) {
      errors.name = 'Product name is required.';
    }
    if (!sku.trim()) {
      errors.sku = 'Base SKU is required.';
    }

    if (targetStatus === 'Active' && !description.trim()) {
      errors.description = 'Full description is required before publishing.';
    }

    const reg = Number(regularPrice);
    if (!Number.isFinite(reg) || reg <= 0) {
      errors.price = 'Regular price must be greater than ₹0.';
    }

    const sale = salePrice.trim() ? Number(salePrice) : null;
    if (sale !== null && (!Number.isFinite(sale) || sale <= 0 || (Number.isFinite(reg) && sale >= reg))) {
      errors.salePrice = 'Sale price must be greater than ₹0 and lower than the regular price.';
    }

    if (weightGrams.trim()) {
      const w = Number(weightGrams);
      if (!Number.isFinite(w) || w <= 0) {
        errors.weightGrams = 'Weight must be a positive number in grams.';
      }
    }

    galleryImages.forEach((img) => {
      if (!img.alt.trim()) {
        imageErrors[img.id] = 'Descriptive alt text is required for accessibility.';
      }
    });
    if (Object.keys(imageErrors).length > 0) {
      errors.images = imageErrors;
    }

    if (variants.length === 0) {
      errors.variants = 'Add at least one size/color variant.';
    } else {
      const seenSkus = new Set<string>();
      variants.forEach((v, idx) => {
        const cleanSku = v.sku.trim().toUpperCase();
        const rowPrice = v.price !== undefined ? v.price : reg;
        const rowSale = v.salePrice !== undefined ? v.salePrice : null;
        if (!v.size.trim() || !v.color.trim() || !cleanSku) {
          variantRowErrors[idx] = 'Size, Color, and SKU are required.';
        } else if (seenSkus.has(cleanSku)) {
          variantRowErrors[idx] = `Duplicate variant SKU "${cleanSku}".`;
        } else if (!Number.isFinite(v.stock) || v.stock < 0) {
          variantRowErrors[idx] = 'Stock quantity cannot be negative.';
        } else if (!Number.isFinite(rowPrice) || rowPrice <= 0) {
          variantRowErrors[idx] = 'Variant price must be > ₹0.';
        } else if (rowSale !== null && (!Number.isFinite(rowSale) || rowSale <= 0 || rowSale >= rowPrice)) {
          variantRowErrors[idx] = 'Variant sale price must be lower than variant price.';
        }
        seenSkus.add(cleanSku);
      });
    }
    if (Object.keys(variantRowErrors).length > 0) {
      errors.variantRows = variantRowErrors;
    }

    return errors;
  };

  const persistProduct = async (targetStatus: EditableProductStatus) => {
    const errors = validateForm(targetStatus);
    setFieldErrors(errors);

    const hasErrors =
      Boolean(errors.name) ||
      Boolean(errors.sku) ||
      Boolean(errors.description) ||
      Boolean(errors.price) ||
      Boolean(errors.salePrice) ||
      Boolean(errors.weightGrams) ||
      Boolean(errors.variants) ||
      Boolean(errors.images && Object.keys(errors.images).length > 0) ||
      Boolean(errors.variantRows && Object.keys(errors.variantRows).length > 0);

    if (hasErrors) {
      setFormBannerError(
        'Please fix the highlighted validation errors before saving this product.',
      );
      return;
    }

    const record = buildCandidateRecord(targetStatus);
    setSaving(true);
    setFormBannerError(null);

    try {
      await adminService.saveProduct(record);
      const actionLabel =
        targetStatus === 'Draft'
          ? 'Saved draft'
          : targetStatus === 'Archived'
            ? 'Archived'
            : isCreateMode
              ? 'Published product'
              : 'Saved changes to';

      navigate('/admin/products', {
        state: {
          feedback: {
            message: `${actionLabel} "${record.name}" (${record.sku}).`,
            productSlug: targetStatus === 'Active' ? record.slug : undefined,
          },
        },
      });
    } catch (err: unknown) {
      setFormBannerError(
        err instanceof Error ? err.message : 'Unable to save product changes.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void persistProduct(status === 'Draft' ? 'Active' : status);
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().replace(/^#/, '');
    if (!cleaned) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      handleAddTag();
    }
  };

  const handleAddVariant = () => {
    const cleanSize = newVariantSize.trim() || 'M';
    const cleanColor = newVariantColor.trim() || 'Jet Black';
    const baseReg = Math.max(1, Number(regularPrice) || 1499);
    const baseSale = salePrice.trim() ? Number(salePrice) : null;
    const colorSuffix = cleanColor.split(/\s+/)[0].toUpperCase().slice(0, 3);
    const candidateSku = `${sku.trim().toUpperCase() || 'SF'}-${colorSuffix}-${cleanSize.replace(/\s+/g, '')}`;

    setVariants((prev) => [
      ...prev,
      {
        sku: candidateSku,
        color: cleanColor,
        size: cleanSize,
        price: baseReg,
        salePrice: baseSale,
        stock: 8,
        available: true,
      },
    ]);
    setFieldErrors((prev) => ({ ...prev, variants: undefined }));
  };

  const changeSummary = useMemo(() => {
    const regNum = Number(regularPrice) || 0;
    const saleNum = salePrice.trim() ? Number(salePrice) : null;
    const outOfStockCount = variants.filter(
      (v) => v.available === false || v.stock <= 0,
    ).length;
    const totalStockCount = variants.reduce(
      (sum, v) => sum + (v.available === false ? 0 : Math.max(0, v.stock)),
      0,
    );

    const items: string[] = [];
    if (!originalRecord) {
      items.push(`New product "${name.trim() || 'Untitled'}" with ${variants.length} variant(s) and ${totalStockCount} total stock units.`);
    } else {
      if (originalRecord.price !== regNum) {
        items.push(`Regular price: ${formatINR(originalRecord.price)} → ${formatINR(regNum)}`);
      }
      if (originalRecord.salePrice !== saleNum) {
        items.push(
          `Sale price: ${originalRecord.salePrice !== null ? formatINR(originalRecord.salePrice) : 'None'} → ${saleNum !== null ? formatINR(saleNum) : 'None'}`,
        );
      }
      if (originalRecord.variantStock.length !== variants.length) {
        items.push(`Variants count: ${originalRecord.variantStock.length} → ${variants.length}`);
      }
      const prevTotalStock = originalRecord.variantStock.reduce((s, v) => s + v.stock, 0);
      if (prevTotalStock !== totalStockCount) {
        items.push(`Total inventory: ${prevTotalStock} units → ${totalStockCount} units`);
      }
      const prevStatus: EditableProductStatus = originalRecord.archived
        ? 'Archived'
        : originalRecord.availabilityStatus === 'Draft'
          ? 'Draft'
          : 'Active';
      if (prevStatus !== status) {
        items.push(`Status: ${prevStatus} → ${status}`);
      }
    }

    return { items, outOfStockCount, totalStockCount };
  }, [originalRecord, name, regularPrice, salePrice, variants, status]);

  const handleAttemptCancel = () => {
    if (isDirty) {
      setDiscardDialogOpen(true);
    } else {
      navigate('/admin/products');
    }
  };

  if (loading) {
    return (
      <div className="admin-card">
        <div className="admin-panel-header">
          <h2 className="admin-page-head__title">Loading Product Editor…</h2>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="admin-card">
        <div className="admin-banner admin-banner--error" role="alert">
          <span>{loadError}</span>
          <Button to="/admin/products" variant="admin-secondary" size="sm">
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="admin-page-head">
        <div>
          <div style={{ marginBottom: '0.45rem' }}>
            <button
              type="button"
              onClick={handleAttemptCancel}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.8125rem',
                color: 'var(--admin-ink-secondary)',
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Products</span>
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h2 className="admin-page-head__title">
              {isCreateMode ? 'Create Men’s Product' : `Edit Product — ${originalRecord?.name}`}
            </h2>
            <StatusBadge
              status={
                status === 'Active'
                  ? 'Available'
                  : status === 'Draft'
                    ? 'Draft'
                    : 'Archived'
              }
            />
            {featured && <Badge tone="accent">Featured</Badge>}
          </div>
          <p className="admin-page-head__sub">
            Complete catalog details, device photo previews, variants by size &amp; color, and INR pricing.
          </p>
        </div>

        <div className="admin-action-row">
          <Button type="button" variant="admin-secondary" onClick={() => setPreviewOpen(true)}>
            <Eye size={15} aria-hidden="true" />
            <span>Preview Product</span>
          </Button>
          {!isCreateMode && originalRecord?.availabilityStatus === 'Available' && !originalRecord.archived && (
            <Button
              to={`/products/${originalRecord.slug}`}
              variant="admin-secondary"
            >
              View Live Page
            </Button>
          )}
        </div>
      </div>

      {formBannerError && (
        <div className="admin-banner admin-banner--error" role="alert">
          <span>{formBannerError}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Dismiss error"
            onClick={() => setFormBannerError(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form onSubmit={handleFormSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* 1. Product Information */}
        <section className="admin-card" aria-labelledby="sec-info-title">
          <div className="admin-panel-header">
            <h3 id="sec-info-title" className="admin-panel-title">
              1. Product Information
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
              Core storefront metadata &amp; taxonomy
            </span>
          </div>

          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="admin-form-grid">
              <div className="field">
                <label htmlFor="pe-name" className="field__label field__label--plain">
                  Product Name *
                </label>
                <input
                  id="pe-name"
                  className="admin-input"
                  placeholder="e.g. Heavyweight Botanical Oversized Tee"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name && <span className="admin-field-error">{fieldErrors.name}</span>}
              </div>

              <div className="field">
                <label htmlFor="pe-sku" className="field__label field__label--plain">
                  Base SKU *
                </label>
                <input
                  id="pe-sku"
                  className="admin-input"
                  placeholder="e.g. SF-TSH-015"
                  value={sku}
                  onChange={(e) => {
                    setSku(e.target.value);
                    if (fieldErrors.sku) setFieldErrors((p) => ({ ...p, sku: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.sku)}
                />
                {fieldErrors.sku && <span className="admin-field-error">{fieldErrors.sku}</span>}
              </div>

              <div className="field admin-form-grid__full">
                <label htmlFor="pe-short" className="field__label field__label--plain">
                  Short Description
                </label>
                <input
                  id="pe-short"
                  className="admin-input"
                  placeholder="One-line summary shown under the title on PDPs"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div className="field admin-form-grid__full">
                <label htmlFor="pe-desc" className="field__label field__label--plain">
                  Full Description {status === 'Active' ? '*' : ''}
                </label>
                <textarea
                  id="pe-desc"
                  className="admin-textarea"
                  placeholder="Describe silhouette, fabric handfeel, detailing, and styling notes..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((p) => ({ ...p, description: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.description)}
                />
                {fieldErrors.description && (
                  <span className="admin-field-error">{fieldErrors.description}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="pe-category" className="field__label field__label--plain">
                  Category
                </label>
                <select
                  id="pe-category"
                  className="admin-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MenswearCategorySlug)}
                >
                  {CANONICAL_CATEGORY_ORDER.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="pe-status" className="field__label field__label--plain">
                  Product Status
                </label>
                <select
                  id="pe-status"
                  className="admin-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EditableProductStatus)}
                >
                  <option value="Draft">Draft (Hidden from Storefront)</option>
                  <option value="Active">Active (Live on Storefront)</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="field">
              <span className="field__label field__label--plain">Collections</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {collections.map((col) => {
                  const checked = collectionIds.includes(col.id);
                  return (
                    <label key={col.id} className="filter-check">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCollectionIds((prev) =>
                            checked ? prev.filter((id) => id !== col.id) : [...prev, col.id],
                          )
                        }
                      />
                      <span>{col.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="admin-form-grid" style={{ alignItems: 'start' }}>
              <div className="field">
                <label htmlFor="pe-tags" className="field__label field__label--plain">
                  Tags
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="pe-tags"
                    className="admin-input"
                    style={{ flex: 1 }}
                    placeholder="Add tag & press Enter (e.g. Drop Shoulder)"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                  />
                  <Button type="button" variant="admin-secondary" size="sm" onClick={handleAddTag}>
                    Add
                  </Button>
                </div>
                {tags.length > 0 && (
                  <div className="admin-tag-list">
                    {tags.map((tag) => (
                      <span key={tag} className="admin-tag-chip">
                        <span>#{tag}</span>
                        <button
                          type="button"
                          aria-label={`Remove tag ${tag}`}
                          onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="field" style={{ paddingTop: '1.25rem' }}>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                  />
                  <span>
                    <strong>Featured Product</strong> (Prioritize in Atelier &amp; homepage shelves)
                  </span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Product Image Upload */}
        <section className="admin-card" aria-labelledby="sec-images-title">
          <div className="admin-panel-header">
            <h3 id="sec-images-title" className="admin-panel-title">
              2. Product Images ({galleryImages.length})
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
              Upload, reorder, replace, set primary photo &amp; alt text
            </span>
          </div>

          <div style={{ padding: '1.25rem' }}>
            <ProductImageManager
              images={galleryImages}
              productName={name}
              imageErrors={fieldErrors.images}
              onChange={(nextImages) => {
                setGalleryImages(nextImages);
                if (fieldErrors.images) {
                  setFieldErrors((prev) => ({ ...prev, images: undefined }));
                }
              }}
            />
          </div>
        </section>

        {/* 3. Pricing & Product Details */}
        <section className="admin-card" aria-labelledby="sec-pricing-title">
          <div className="admin-panel-header">
            <h3 id="sec-pricing-title" className="admin-panel-title">
              3. Pricing &amp; Product Details
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
              INR base pricing, fit, materials, sizing &amp; dispatch info
            </span>
          </div>

          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="admin-form-grid">
              <div className="field">
                <label htmlFor="pe-price" className="field__label field__label--plain">
                  Regular Price (&#8377;) *
                </label>
                <input
                  id="pe-price"
                  type="number"
                  min={1}
                  step="1"
                  className="admin-input"
                  value={regularPrice}
                  onChange={(e) => {
                    setRegularPrice(e.target.value);
                    if (fieldErrors.price) setFieldErrors((p) => ({ ...p, price: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.price)}
                />
                {fieldErrors.price && (
                  <span className="admin-field-error">{fieldErrors.price}</span>
                )}
              </div>

              <div className="field">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label htmlFor="pe-sale" className="field__label field__label--plain">
                    Sale Price (&#8377; optional)
                  </label>
                  {salePrice.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setSalePrice('');
                        if (fieldErrors.salePrice) {
                          setFieldErrors((p) => ({ ...p, salePrice: undefined }));
                        }
                      }}
                      style={{ fontSize: '0.72rem', textDecoration: 'underline', color: 'var(--admin-ink-muted)' }}
                    >
                      Clear sale
                    </button>
                  )}
                </div>
                <input
                  id="pe-sale"
                  type="number"
                  min={1}
                  step="1"
                  className="admin-input"
                  placeholder="Leave blank if not on sale"
                  value={salePrice}
                  onChange={(e) => {
                    setSalePrice(e.target.value);
                    if (fieldErrors.salePrice) {
                      setFieldErrors((p) => ({ ...p, salePrice: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.salePrice)}
                />
                {fieldErrors.salePrice && (
                  <span className="admin-field-error">{fieldErrors.salePrice}</span>
                )}
              </div>

              <div
                className="admin-form-grid__full"
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--admin-surface-subtle)',
                  border: '1px solid var(--admin-border)',
                  fontSize: '0.8125rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                {(() => {
                  const regVal = Number(regularPrice);
                  const saleVal = salePrice.trim() ? Number(salePrice) : null;
                  if (!Number.isFinite(regVal) || regVal <= 0) {
                    return <span style={{ color: '#991B1B' }}>Enter a valid Regular Price above ₹0.</span>;
                  }
                  if (saleVal !== null && (!Number.isFinite(saleVal) || saleVal <= 0 || saleVal >= regVal)) {
                    return (
                      <span style={{ color: '#991B1B' }}>
                        Sale Price must be lower than {formatINR(regVal)} or cleared.
                      </span>
                    );
                  }
                  if (saleVal !== null) {
                    const pct = Math.round(((regVal - saleVal) / regVal) * 100);
                    return (
                      <>
                        <span>
                          <strong>Storefront Price Preview:</strong> {formatINR(saleVal)}{' '}
                          <s style={{ color: 'var(--admin-ink-muted)' }}>{formatINR(regVal)}</s>
                        </span>
                        <Badge tone="accent">Save {pct}% ({formatINR(regVal - saleVal)})</Badge>
                      </>
                    );
                  }
                  return (
                    <span>
                      <strong>Storefront Price Preview:</strong> {formatINR(regVal)} (Regular INR price)
                    </span>
                  );
                })()}
              </div>

              <div className="field">
                <label htmlFor="pe-fit" className="field__label field__label--plain">
                  Fit
                </label>
                <select
                  id="pe-fit"
                  className="admin-input"
                  value={fit}
                  onChange={(e) => setFit(e.target.value as ProductFit)}
                >
                  <option value="Slim">Slim</option>
                  <option value="Regular">Regular</option>
                  <option value="Relaxed">Relaxed</option>
                  <option value="Oversized">Oversized</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="pe-fabric" className="field__label field__label--plain">
                  Fabric / Material
                </label>
                <input
                  id="pe-fabric"
                  className="admin-input"
                  placeholder="e.g. 240 GSM 100% Combed Cotton"
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="pe-weight" className="field__label field__label--plain">
                  Parcel Weight (grams)
                </label>
                <input
                  id="pe-weight"
                  type="number"
                  min={1}
                  className="admin-input"
                  value={weightGrams}
                  onChange={(e) => {
                    setWeightGrams(e.target.value);
                    if (fieldErrors.weightGrams) {
                      setFieldErrors((p) => ({ ...p, weightGrams: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.weightGrams)}
                />
                {fieldErrors.weightGrams && (
                  <span className="admin-field-error">{fieldErrors.weightGrams}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="pe-shipping" className="field__label field__label--plain">
                  Shipping Information
                </label>
                <input
                  id="pe-shipping"
                  className="admin-input"
                  value={shippingSummary}
                  onChange={(e) => setShippingSummary(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="pe-care" className="field__label field__label--plain">
                  Care Instructions (one per line)
                </label>
                <textarea
                  id="pe-care"
                  className="admin-textarea"
                  value={careText}
                  onChange={(e) => setCareText(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="pe-size-notes" className="field__label field__label--plain">
                  Size Guide / Fit Notes
                </label>
                <textarea
                  id="pe-size-notes"
                  className="admin-textarea"
                  placeholder="Model measurements, chest/waist guidance..."
                  value={sizeNotes}
                  onChange={(e) => setSizeNotes(e.target.value)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Variants & Inventory */}
        <section className="admin-card" aria-labelledby="sec-variants-title">
          <div className="admin-panel-header">
            <div>
              <h3 id="sec-variants-title" className="admin-panel-title">
                4. Variants &amp; Inventory ({variants.length})
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
                {changeSummary.totalStockCount} total available units &middot;{' '}
                {changeSummary.outOfStockCount > 0 ? (
                  <strong style={{ color: '#991B1B' }}>
                    {changeSummary.outOfStockCount} out of stock
                  </strong>
                ) : (
                  'All variants stocked'
                )}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                aria-label="New variant size"
                className="admin-input"
                style={{ width: '5.5rem' }}
                placeholder="Size"
                value={newVariantSize}
                onChange={(e) => setNewVariantSize(e.target.value)}
              />
              <input
                type="text"
                aria-label="New variant color"
                className="admin-input"
                style={{ width: '8.5rem' }}
                placeholder="Color"
                value={newVariantColor}
                onChange={(e) => setNewVariantColor(e.target.value)}
              />
              <Button type="button" variant="admin-secondary" size="sm" onClick={handleAddVariant}>
                <Plus size={14} aria-hidden="true" />
                <span>Add Variant</span>
              </Button>
            </div>
          </div>

          {fieldErrors.variants && (
            <div style={{ padding: '0 1.25rem', paddingTop: '0.75rem' }}>
              <div className="admin-banner admin-banner--error" role="alert">
                <span>{fieldErrors.variants}</span>
              </div>
            </div>
          )}

          {variants.length === 0 ? (
            <div className="admin-empty-box">
              <p>No variants defined yet.</p>
              <Button type="button" variant="admin-secondary" size="sm" onClick={handleAddVariant}>
                Add First Variant
              </Button>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Size</th>
                    <th scope="col">Color</th>
                    <th scope="col">SKU</th>
                    <th scope="col">Price (&#8377;)</th>
                    <th scope="col">Sale (&#8377;)</th>
                    <th scope="col">Stock Qty</th>
                    <th scope="col">Availability</th>
                    <th scope="col">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant, idx) => {
                    const isOut = variant.available === false || variant.stock <= 0;
                    const rowErr = fieldErrors.variantRows?.[idx];
                    return (
                      <tr
                        key={`${idx}-${variant.size}-${variant.color}`}
                        style={isOut ? { backgroundColor: '#FEF2F2' } : undefined}
                      >
                        <td>
                          <input
                            type="text"
                            aria-label={`Variant ${idx + 1} size`}
                            className="admin-input"
                            style={{ width: '5rem' }}
                            value={variant.size}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((v, i) => (i === idx ? { ...v, size: e.target.value } : v)),
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            aria-label={`Variant ${idx + 1} color`}
                            className="admin-input"
                            style={{ width: '8rem' }}
                            value={variant.color}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((v, i) => (i === idx ? { ...v, color: e.target.value } : v)),
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            aria-label={`Variant ${idx + 1} SKU`}
                            className="admin-input"
                            style={{ minWidth: '8.5rem' }}
                            value={variant.sku}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((v, i) => (i === idx ? { ...v, sku: e.target.value } : v)),
                              )
                            }
                          />
                          {rowErr && <div className="admin-field-error">{rowErr}</div>}
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            aria-label={`Variant ${variant.sku} regular price`}
                            className="admin-input"
                            style={{ width: '5.5rem' }}
                            value={variant.price ?? regularPrice}
                            onChange={(e) => {
                              const num = Number(e.target.value);
                              setVariants((prev) =>
                                prev.map((v, i) =>
                                  i === idx ? { ...v, price: Number.isFinite(num) ? num : 0 } : v,
                                ),
                              );
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            placeholder="—"
                            aria-label={`Variant ${variant.sku} sale price`}
                            className="admin-input"
                            style={{ width: '5.25rem' }}
                            value={variant.salePrice !== undefined && variant.salePrice !== null ? variant.salePrice : ''}
                            onChange={(e) => {
                              const val = e.target.value.trim();
                              setVariants((prev) =>
                                prev.map((v, i) =>
                                  i === idx
                                    ? { ...v, salePrice: val ? Number(val) : null }
                                    : v,
                                ),
                              );
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Variant ${variant.sku} stock quantity`}
                            className="admin-input"
                            style={{ width: '4.75rem' }}
                            value={variant.stock}
                            onChange={(e) => {
                              const qty = Math.max(0, Number(e.target.value) || 0);
                              setVariants((prev) =>
                                prev.map((v, i) =>
                                  i === idx
                                    ? { ...v, stock: qty, available: qty > 0 ? v.available !== false : false }
                                    : v,
                                ),
                              );
                            }}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <label className="filter-check" style={{ fontSize: '0.78rem' }}>
                              <input
                                type="checkbox"
                                checked={variant.available !== false && variant.stock > 0}
                                disabled={variant.stock <= 0}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((v, i) =>
                                      i === idx ? { ...v, available: e.target.checked } : v,
                                    ),
                                  )
                                }
                              />
                              <span>{isOut ? 'Out of Stock' : 'Available'}</span>
                            </label>
                            {variant.stock === 0 && (
                              <Badge tone="danger">Out of Stock</Badge>
                            )}
                            {variant.stock > 0 && variant.stock <= 3 && (
                              <Badge tone="warning">Low Stock</Badge>
                            )}
                          </div>
                        </td>
                        <td>
                          <Button
                            type="button"
                            variant="admin-secondary"
                            size="sm"
                            aria-label={`Remove variant ${variant.sku}`}
                            onClick={() => setRemoveVariantIdx(idx)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5. Review Summary Before Saving */}
        <section className="admin-card" aria-labelledby="sec-summary-title">
          <div className="admin-panel-header">
            <h3 id="sec-summary-title" className="admin-panel-title">
              5. Pre-Save Summary
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--admin-ink-muted)' }}>
              {isDirty ? 'Unsaved changes ready to review' : 'No pending changes'}
            </span>
          </div>

          <div style={{ padding: '1rem 1.25rem', fontSize: '0.85rem', color: 'var(--admin-ink-secondary)' }}>
            {changeSummary.items.length === 0 ? (
              <span>No price, inventory, or status changes detected yet.</span>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.3rem' }}>
                {changeSummary.items.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Sticky Footer Action Bar */}
        <div className="admin-sticky-bar">
          <div style={{ fontSize: '0.8rem', color: 'var(--admin-ink-muted)' }}>
            {isDirty ? 'You have unsaved edits.' : 'All changes saved.'}
          </div>

          <div className="admin-action-row">
            <Button type="button" variant="admin-secondary" onClick={handleAttemptCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="admin-secondary"
              disabled={saving}
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={15} aria-hidden="true" />
              <span>Preview Product</span>
            </Button>
            <Button
              type="button"
              variant="admin-secondary"
              disabled={saving}
              onClick={() => void persistProduct('Draft')}
            >
              <Save size={15} aria-hidden="true" />
              <span>Save as Draft</span>
            </Button>
            <Button type="submit" variant="admin-primary" disabled={saving}>
              <span>
                {saving
                  ? 'Saving…'
                  : status === 'Archived'
                    ? 'Save Archived Product'
                    : isCreateMode || status === 'Draft'
                      ? 'Publish Product'
                      : 'Save Changes'}
              </span>
            </Button>
          </div>
        </div>
      </form>

      <ProductPreviewModal
        product={previewOpen ? buildCandidateRecord(status) : null}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmDialog
        open={discardDialogOpen}
        title="Discard unsaved changes?"
        description="You have unsaved changes in this product form. Returning to the catalog will discard them."
        confirmLabel="Discard Changes"
        onCancel={() => setDiscardDialogOpen(false)}
        onConfirm={() => {
          setDiscardDialogOpen(false);
          navigate('/admin/products');
        }}
      />

      <ConfirmDialog
        open={removeVariantIdx !== null}
        title="Remove variant?"
        description={
          removeVariantIdx !== null && variants[removeVariantIdx]
            ? `Remove variant "${variants[removeVariantIdx].sku}" (${variants[removeVariantIdx].color} · ${variants[removeVariantIdx].size})?`
            : ''
        }
        confirmLabel="Remove Variant"
        onCancel={() => setRemoveVariantIdx(null)}
        onConfirm={() => {
          if (removeVariantIdx !== null) {
            setVariants((prev) => prev.filter((_, idx) => idx !== removeVariantIdx));
          }
          setRemoveVariantIdx(null);
        }}
      />
    </>
  );
}
