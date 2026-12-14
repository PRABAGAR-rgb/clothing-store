import { jsonValue } from './db.js';

export async function getProductRecord(productIdOrSlug, connection) {
  const db = connection || (await import('./db.js')).pool;
  const [products] = await db.query(
    `SELECT p.*, c.slug AS category_slug
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? OR p.slug = ? LIMIT 1`,
    [productIdOrSlug, productIdOrSlug],
  );
  const product = products[0];
  if (!product) return null;

  const [[variants], [images], [memberships]] = await Promise.all([
    db.query(
      `SELECT v.id, v.sku, v.color, v.size, v.price, v.sale_price, v.active, i.quantity
       FROM product_variants v JOIN inventory i ON i.variant_id = v.id
       WHERE v.product_id = ? ORDER BY v.created_at, v.size`,
      [product.id],
    ),
    db.query('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, created_at', [product.id]),
    db.query('SELECT collection_id FROM collection_products WHERE product_id = ?', [product.id]),
  ]);
  return {
    ...product,
    colors: jsonValue(product.colors, []),
    careInstructions: jsonValue(product.care_instructions, []),
    tags: jsonValue(product.tags, []),
    watchDetails: jsonValue(product.watch_details, null),
    variants: variants.map((variant) => ({ ...variant, price: Number(variant.price), salePrice: variant.sale_price === null ? null : Number(variant.sale_price), stock: Number(variant.quantity) })),
    images: images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt_text,
      fileName: image.file_name || undefined,
      isPrimary: Boolean(image.is_primary),
      storageMode: image.file_name ? 'saved' : 'remote',
      mimeType: image.mime_type,
      fileSize: image.file_size,
    })),
    collectionIds: memberships.map((membership) => membership.collection_id),
  };
}

export function toAdminProduct(record) {
  const primaryImage = record.images.find((image) => image.isPrimary) || record.images[0];
  return {
    id: record.id,
    slug: record.slug,
    sku: record.sku,
    name: record.name,
    subtitle: record.subtitle,
    description: record.description,
    category: record.category_slug,
    categoryLabel: record.category_label,
    collectionIds: record.collectionIds,
    price: Number(record.price),
    salePrice: record.sale_price === null ? null : Number(record.sale_price),
    currency: 'INR',
    fabric: record.fabric,
    fit: record.fit,
    careInstructions: record.careInstructions,
    sizeNotes: record.size_notes || '',
    weightGrams: record.weight_grams,
    shippingSummary: record.shipping_summary || '',
    tags: record.tags,
    featured: Boolean(record.featured),
    watchDetails: record.watchDetails || null,
    colors: record.colors,
    sizes: [...new Set(record.variants.map((variant) => variant.size))],
    imageUrl: primaryImage?.url || '',
    galleryImages: record.images,
    variantStock: record.variants.map((variant) => ({
      sku: variant.sku,
      color: variant.color,
      size: variant.size,
      price: variant.price,
      salePrice: variant.salePrice,
      stock: variant.stock,
      available: Boolean(variant.active) && variant.stock > 0,
    })),
    visibility: record.visibility,
    availabilityStatus: record.availability_status,
    archived: Boolean(record.archived),
    salesCount: Number(record.sales_count),
    updatedAt: new Date(record.updated_at).toISOString().slice(0, 10),
  };
}

export function toStorefrontProduct(record, index = 0) {
  const admin = toAdminProduct(record);
  const variants = record.variants.filter((variant) => variant.active);
  const stock = variants.reduce((sum, variant) => sum + variant.stock, 0);
  const prices = variants.map((variant) => variant.salePrice ?? variant.price);
  const price = prices.length ? Math.min(...prices) : Number(record.sale_price ?? record.price);
  const primaryImage = record.images.find((image) => image.isPrimary) || record.images[0];
  const sale = record.sale_price !== null && Number(record.sale_price) < Number(record.price);
  const colors = admin.colors;
  return {
    id: admin.id,
    slug: admin.slug,
    sku: admin.sku,
    name: admin.name,
    subtitle: admin.subtitle || admin.description.slice(0, 90),
    description: admin.description,
    category: admin.category,
    categoryLabel: admin.categoryLabel,
    price,
    originalPrice: sale ? Number(record.price) : undefined,
    currency: 'INR',
    fabric: admin.fabric,
    colorway: colors.map((color) => color.name).join(' / ') || 'Signature Shade',
    colors,
    sizes: admin.sizes,
    unavailableSizes: admin.sizes.filter((size) =>
      variants.length > 0 && !variants.some((variant) => variant.size === size && variant.stock > 0),
    ),
    fit: admin.fit,
    careInstructions: admin.careInstructions,
    sizeNotes: admin.sizeNotes,
    shippingSummary: admin.shippingSummary || 'Free standard delivery across India on orders over ₹2,999.',
    watchDetails: admin.watchDetails || undefined,
    badge: stock === 0 ? 'Sold Out' : sale ? 'Sale' : undefined,
    imageUrl: primaryImage?.url || admin.imageUrl,
    images: record.images.map((image, imageIndex) => ({
      id: image.id,
      url: image.url,
      alt: image.alt || admin.name,
      caption: imageIndex === 0 ? 'Primary view' : `View ${imageIndex + 1}`,
    })),
    imageAlt: primaryImage?.alt || `${admin.name} menswear product photo`,
    inStock: stock > 0 && record.availability_status === 'Available',
    onSale: sale,
    isNewArrival: true,
    createdAt: new Date(record.created_at).toISOString().slice(0, 10),
    salesCount: Number(record.sales_count),
    recommendedRank: admin.featured ? 1 : 100 + index,
    variantStock: variants,
  };
}
