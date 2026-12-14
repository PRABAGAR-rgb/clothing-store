import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { pool, id, jsonValue } from '../db.js';
import { getProductRecord, toAdminProduct } from '../catalog.js';
import { requireAdmin } from '../auth.js';
import { imageStorage } from '../storage/index.js';

const router = Router();
router.use(requireAdmin);
const maxUploadBytes = Math.max(1024, Number(process.env.UPLOAD_MAX_BYTES) || 2 * 1024 * 1024);
const permittedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxUploadBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    const ext = file.originalname.toLowerCase().split('.').pop();
    const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif']);
    if (!permittedMimeTypes.has(file.mimetype) || !allowedExtensions.has(ext)) {
      return callback(new Error('Use JPG, PNG, WebP, or AVIF images.'));
    }
    callback(null, true);
  },
});

function hasExpectedImageSignature(file) {
  const buffer = file.buffer;
  switch (file.mimetype) {
    case 'image/jpeg':
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp':
      return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    case 'image/avif':
      return buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis'].includes(buffer.toString('ascii', 8, 12));
    default:
      return false;
  }
}

function isSafeImageUrl(value) {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const productSchema = z.object({
  id: z.string().min(1).max(64),
  slug: z.string().trim().min(1).max(180),
  sku: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(180),
  subtitle: z.string().max(255).default(''),
  description: z.string().min(1).max(20000),
  category: z.string().trim().min(1).max(80),
  categoryLabel: z.string().trim().min(1).max(100),
  collectionIds: z.array(z.string().max(36)).default([]),
  price: z.number().positive().max(10000000),
  salePrice: z.number().positive().nullable(),
  fabric: z.string().max(160).default(''),
  fit: z.enum(['Slim', 'Regular', 'Relaxed', 'Oversized']).default('Regular'),
  careInstructions: z.array(z.string().max(255)).default([]),
  sizeNotes: z.string().max(4000).optional(),
  weightGrams: z.number().int().positive().nullable().optional(),
  shippingSummary: z.string().max(255).optional(),
  tags: z.array(z.string().max(80)).default([]),
  featured: z.boolean().default(false),
  watchDetails: z.object({
    brand: z.string().trim().min(1, 'Watch brand is required.').max(120),
    movement: z.string().trim().min(1, 'Watch movement is required.').max(100),
    caseSize: z.string().trim().min(1, 'Case size is required.').max(40),
    strapMaterial: z.string().trim().min(1, 'Strap material is required.').max(100),
    waterResistance: z.string().trim().min(1, 'Water resistance rating is required.').max(60),
    dialColor: z.string().trim().max(80).optional().default(''),
  }).nullable().optional(),
  colors: z.array(z.object({ name: z.string().min(1).max(80), hex: z.string().max(16) })).default([]),
  galleryImages: z.array(z.object({
    id: z.string().max(36).optional(),
    url: z.string().url().or(z.string().startsWith('/').max(1024)),
    alt: z.string().max(255).default(''),
    isPrimary: z.boolean().optional(),
    fileName: z.string().max(255).optional(),
    storageMode: z.enum(['saved', 'local-preview', 'remote']).optional(),
    mimeType: z.string().max(100).optional(),
    fileSize: z.number().int().nonnegative().optional(),
  })).max(30).default([]),
  variantStock: z.array(z.object({
    sku: z.string().trim().min(1).max(100),
    color: z.string().trim().min(1).max(80),
    size: z.string().trim().min(1).max(32),
    price: z.number().positive().optional(),
    salePrice: z.number().positive().nullable().optional(),
    stock: z.number().int().min(0).max(1000000),
    available: z.boolean().optional(),
  })).max(500),
  visibility: z.enum(['Visible', 'Hidden']),
  availabilityStatus: z.enum(['Available', 'Draft', 'Archived']),
  archived: z.boolean(),
  salesCount: z.number().int().min(0).default(0),
}).superRefine((product, context) => {
  if (product.salePrice !== null && product.salePrice >= product.price) {
    context.addIssue({ code: 'custom', path: ['salePrice'], message: 'Sale price must be below regular price.' });
  }
  if (product.galleryImages.some((image) => image.storageMode === 'local-preview' || image.url.startsWith('data:'))) {
    context.addIssue({ code: 'custom', path: ['galleryImages'], message: 'Upload image files before saving; browser-only previews are not saved.' });
  }
  if (product.galleryImages.some((image) => !isSafeImageUrl(image.url))) {
    context.addIssue({ code: 'custom', path: ['galleryImages'], message: 'Images must use an HTTP(S) URL or a same-origin path.' });
  }
  if (product.category === 'watches' && !product.watchDetails) {
    context.addIssue({ code: 'custom', path: ['watchDetails'], message: 'Watch specifications (brand, movement, case size, strap material, water resistance) are required for watches.' });
  }
  product.variantStock.forEach((variant, index) => {
    const regular = variant.price ?? product.price;
    if (variant.salePrice != null && variant.salePrice >= regular) {
      context.addIssue({ code: 'custom', path: ['variantStock', index, 'salePrice'], message: 'Variant sale price must be below its regular price.' });
    }
  });
});

const sectionSchema = z.object({
  id: z.string().min(1).max(36),
  key: z.enum(['announcement', 'hero', 'featured-collections', 'new-arrivals', 'best-sellers']),
  label: z.string().min(1).max(120),
  heading: z.string().max(255),
  subheading: z.string().max(4000),
  ctaLabel: z.string().max(100),
  ctaTarget: z.string().max(255),
  imageUrl: z.string().max(1024).optional(),
  imageAlt: z.string().max(255).optional(),
  published: z.boolean(),
  maxItems: z.number().int().min(1).max(50).optional(),
}).superRefine((section, context) => {
  if (section.imageUrl && !isSafeImageUrl(section.imageUrl)) {
    context.addIssue({ code: 'custom', path: ['imageUrl'], message: 'Images must use an HTTP(S) URL or a same-origin path.' });
  }
});

function offerDto(row, eligibleIds = []) {
  const today = new Date().toISOString().slice(0, 10);
  const start = new Date(row.start_date).toISOString().slice(0, 10);
  const end = new Date(row.end_date).toISOString().slice(0, 10);
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    startDate: start,
    endDate: end,
    scope: row.scope,
    eligibleIds,
    minPurchase: row.min_purchase === null ? null : Number(row.min_purchase),
    usageCount: Number(row.usage_count),
    status: today < start ? 'Scheduled' : today > end ? 'Expired' : 'Active',
  };
}

async function productDto(idOrSlug) {
  const record = await getProductRecord(idOrSlug);
  return record ? toAdminProduct(record) : null;
}

async function listProductDtos(query = {}) {
  const conditions = [];
  const values = [];
  if (query.q) {
    conditions.push('(p.name LIKE ? OR p.sku LIKE ? OR p.slug LIKE ?)');
    const term = `%${String(query.q).slice(0, 100)}%`;
    values.push(term, term, term);
  }
  if (query.category) {
    conditions.push('c.slug = ?');
    values.push(query.category);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT p.id FROM products p JOIN categories c ON c.id = p.category_id ${where}
     ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`,
    [...values, Math.min(100, Math.max(1, Number(query.pageSize) || 100)), (Math.max(1, Number(query.page) || 1) - 1) * Math.min(100, Math.max(1, Number(query.pageSize) || 100))],
  );
  return Promise.all(rows.map((row) => productDto(row.id)));
}

async function audit(req, action, entityType, entityId, oldValues, newValues) {
  await pool.query(
    `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id(), req.user.id, req.user.name, entityType, entityId, action,
      oldValues === null ? null : JSON.stringify(oldValues), newValues === null ? null : JSON.stringify(newValues)],
  );
}

async function removeIfUnreferencedImage(url) {
  if (!url?.startsWith('/uploads/')) return;
  const [[{ reference_count: references }]] = await pool.query(
    `SELECT
      (SELECT COUNT(*) FROM product_images WHERE url = ?) +
      (SELECT COUNT(*) FROM store_sections WHERE image_url = ?) +
      (SELECT COUNT(*) FROM collections WHERE image_url = ?) AS reference_count`,
    [url, url, url],
  );
  if (Number(references) === 0) {
    try {
      await imageStorage.remove(url);
    } catch (error) {
      console.error(`Unable to remove unused uploaded image ${url}:`, error);
    }
  }
}

router.get('/products', async (req, res) => {
  const products = await listProductDtos(req.query);
  res.json(products);
});

router.get('/products/:id', async (req, res) => {
  const product = await productDto(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json(product);
});

router.put('/products/:id', async (req, res) => {
  const parsed = productSchema.safeParse({ ...req.body, id: req.params.id });
  if (!parsed.success) return res.status(400).json({ error: 'Product details are invalid.', details: parsed.error.flatten() });
  const product = parsed.data;
  const connection = await pool.getConnection();
  let removedImageUrls = [];
  try {
    await connection.beginTransaction();
    const [existingImages] = await connection.query('SELECT url FROM product_images WHERE product_id = ?', [product.id]);
    const nextImageUrls = new Set(product.galleryImages.map((image) => image.url));
    removedImageUrls = existingImages.map((image) => image.url).filter((url) => !nextImageUrls.has(url));
    const [[category]] = await connection.query('SELECT id FROM categories WHERE slug = ? LIMIT 1', [product.category]);
    const categoryId = category?.id || id();
    if (!category) await connection.query('INSERT INTO categories (id, slug, label) VALUES (?, ?, ?)', [categoryId, product.category, product.categoryLabel]);
    const [[existing]] = await connection.query('SELECT price, sale_price FROM products WHERE id = ? FOR UPDATE', [product.id]);
    if (existing && (Number(existing.price) !== product.price || Number(existing.sale_price ?? 0) !== Number(product.salePrice ?? 0))) {
      await connection.query(
        `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
         VALUES (?, ?, ?, 'price', ?, 'product_price_update', ?, ?)`,
        [id(), req.user.id, req.user.name, product.id, JSON.stringify({ price: Number(existing.price), salePrice: existing.sale_price === null ? null : Number(existing.sale_price) }),
          JSON.stringify({ price: product.price, salePrice: product.salePrice })],
      );
    }
    const watchDetailsJson = product.category === 'watches' && product.watchDetails
      ? JSON.stringify(product.watchDetails)
      : null;
    await connection.query(
      `INSERT INTO products
       (id, slug, sku, name, subtitle, description, category_id, category_label, price, sale_price, fabric, fit, colors,
        care_instructions, size_notes, weight_grams, shipping_summary, tags, watch_details, featured, visibility, availability_status, archived, sales_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE slug=VALUES(slug), sku=VALUES(sku), name=VALUES(name), subtitle=VALUES(subtitle),
        description=VALUES(description), category_id=VALUES(category_id), category_label=VALUES(category_label),
        price=VALUES(price), sale_price=VALUES(sale_price), fabric=VALUES(fabric), fit=VALUES(fit), colors=VALUES(colors),
        care_instructions=VALUES(care_instructions), size_notes=VALUES(size_notes), weight_grams=VALUES(weight_grams),
        shipping_summary=VALUES(shipping_summary), tags=VALUES(tags), watch_details=VALUES(watch_details), featured=VALUES(featured), visibility=VALUES(visibility),
        availability_status=VALUES(availability_status), archived=VALUES(archived), sales_count=VALUES(sales_count)`,
      [product.id, product.slug, product.sku, product.name, product.subtitle, product.description, categoryId,
        product.categoryLabel, product.price, product.salePrice, product.fabric, product.fit, JSON.stringify(product.colors),
        JSON.stringify(product.careInstructions), product.sizeNotes || null, product.weightGrams || null,
        product.shippingSummary || null, JSON.stringify(product.tags), watchDetailsJson, product.featured, product.visibility,
        product.availabilityStatus, product.archived, product.salesCount],
    );
    const [existingVariants] = await connection.query('SELECT id, sku, price, sale_price FROM product_variants WHERE product_id = ?', [product.id]);
    const variantBySku = new Map(existingVariants.map((variant) => [variant.sku, variant]));
    const activeSkus = [];
    for (const variant of product.variantStock) {
      activeSkus.push(variant.sku);
      const found = variantBySku.get(variant.sku);
      const variantId = found?.id || id();
      const variantPrice = variant.price ?? product.price;
      const variantSale = variant.salePrice === undefined ? product.salePrice : variant.salePrice;
      const [[previousInventory]] = await connection.query('SELECT quantity FROM inventory WHERE variant_id = ?', [variantId]);
      await connection.query(
        `INSERT INTO product_variants (id, product_id, sku, color, size, price, sale_price, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE color=VALUES(color), size=VALUES(size), price=VALUES(price), sale_price=VALUES(sale_price), active=VALUES(active)`,
        [variantId, product.id, variant.sku, variant.color, variant.size, variantPrice, variantSale ?? null, variant.available !== false],
      );
      await connection.query(
        `INSERT INTO inventory (variant_id, quantity) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE quantity=VALUES(quantity)`,
        [variantId, variant.stock],
      );
      if (Number(previousInventory?.quantity ?? 0) !== variant.stock) {
        await connection.query(
          `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
           VALUES (?, ?, ?, 'inventory', ?, 'admin_inventory_update', ?, ?)`,
          [id(), req.user.id, req.user.name, variant.sku,
            JSON.stringify({ quantity: Number(previousInventory?.quantity ?? 0) }), JSON.stringify({ quantity: variant.stock })],
        );
      }
      if (found && (Number(found.price) !== variantPrice || Number(found.sale_price ?? 0) !== Number(variantSale ?? 0))) {
        await connection.query(
          `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
           VALUES (?, ?, ?, 'price', ?, 'variant_price_update', ?, ?)`,
          [id(), req.user.id, req.user.name, variant.sku, JSON.stringify({ price: Number(found.price), salePrice: found.sale_price }),
            JSON.stringify({ price: variantPrice, salePrice: variantSale ?? null })],
        );
      }
    }
    if (activeSkus.length) {
      const placeholders = activeSkus.map(() => '?').join(',');
      await connection.query(`UPDATE product_variants SET active = FALSE WHERE product_id = ? AND sku NOT IN (${placeholders})`, [product.id, ...activeSkus]);
    }
    await connection.query('DELETE FROM product_images WHERE product_id = ?', [product.id]);
    const primaryImageIndex = product.galleryImages.findIndex((image) => image.isPrimary);
    for (const [imageIndex, image] of product.galleryImages.entries()) {
      await connection.query(
        `INSERT INTO product_images (id, product_id, url, alt_text, file_name, mime_type, file_size, sort_order, is_primary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [image.id && /^[0-9a-f-]{36}$/i.test(image.id) ? image.id : id(), product.id, image.url, image.alt || '',
          image.fileName || null, image.mimeType || null, image.fileSize || null, imageIndex,
          primaryImageIndex === -1 ? imageIndex === 0 : imageIndex === primaryImageIndex],
      );
    }
    await connection.query('DELETE FROM collection_products WHERE product_id = ?', [product.id]);
    for (const [order, collectionId] of product.collectionIds.entries()) {
      await connection.query(
        'INSERT INTO collection_products (collection_id, product_id, display_order) VALUES (?, ?, ?)',
        [collectionId, product.id, order],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Product slug, SKU, or variant SKU must be unique.' });
    throw error;
  } finally {
    connection.release();
  }
  for (const url of removedImageUrls) await removeIfUnreferencedImage(url);
  res.json(await productDto(product.id));
});

router.patch('/products/:id/archive', async (req, res) => {
  const archived = z.boolean().safeParse(req.body.archived);
  if (!archived.success) return res.status(400).json({ error: 'archived must be a boolean.' });
  await pool.query(
    `UPDATE products SET archived = ?, visibility = ?, availability_status = ? WHERE id = ?`,
    [archived.data, archived.data ? 'Hidden' : 'Visible', archived.data ? 'Archived' : 'Available', req.params.id],
  );
  res.json(await listProductDtos());
});

router.post('/uploads', (req, res, next) => {
  upload.single('file')(req, res, (error) => {
    if (error) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: error.message });
    next();
  });
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Select an image file to upload.' });
  if (!hasExpectedImageSignature(req.file)) return res.status(400).json({ error: 'The uploaded file content does not match an allowed image format.' });
  const saved = await imageStorage.save(req.file);
  res.status(201).json({
    id: id(),
    ...saved,
    storageMode: 'saved',
  });
});

async function listAdminCollections() {
  const [rows] = await pool.query('SELECT * FROM collections ORDER BY display_order, title');
  return Promise.all(rows.map(async (row) => {
    const [membership] = await pool.query(
      'SELECT product_id FROM collection_products WHERE collection_id = ? ORDER BY display_order',
      [row.id],
    );
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      imageUrl: row.image_url,
      featured: Boolean(row.featured),
      productIds: membership.map((item) => item.product_id),
      updatedAt: new Date(row.updated_at).toISOString().slice(0, 10),
    };
  }));
}

router.get('/collections', async (_req, res) => {
  res.json(await listAdminCollections());
});

router.put('/collections/:id', async (req, res) => {
  const schema = z.object({
    id: z.string().trim().min(1).max(36),
    slug: z.string().trim().min(1).max(100)
      .transform((value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))
      .refine((value) => value.length > 0 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), {
        message: 'Collection slug must contain lowercase letters, numbers, or hyphens.',
      }),
    title: z.string().trim().min(1, 'Collection title is required.').max(180),
    description: z.string().trim().min(1, 'Collection description is required.').max(5000),
    imageUrl: z.string().trim().max(1024).default(''),
    featured: z.boolean(),
    productIds: z.array(z.string().trim().min(1).max(64)).max(500),
  }).superRefine((value, context) => {
    if (value.imageUrl && !isSafeImageUrl(value.imageUrl)) {
      context.addIssue({
        code: 'custom',
        path: ['imageUrl'],
        message: 'Cover image must use an HTTP(S) URL or a same-origin path.',
      });
    }
  });
  const parsed = schema.safeParse({ ...req.body, id: req.params.id });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return res.status(400).json({ error: firstIssue || 'Collection details are invalid.', details: parsed.error.flatten() });
  }
  const collection = {
    ...parsed.data,
    productIds: [...new Set(parsed.data.productIds)],
  };
  let previousImageUrl = '';
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[existing]] = await connection.query('SELECT image_url FROM collections WHERE id = ? FOR UPDATE', [collection.id]);
    previousImageUrl = existing?.image_url || '';

    if (collection.productIds.length > 0) {
      const placeholders = collection.productIds.map(() => '?').join(',');
      const [foundProducts] = await connection.query(
        `SELECT id FROM products WHERE id IN (${placeholders}) AND archived = FALSE`,
        collection.productIds,
      );
      if (foundProducts.length !== collection.productIds.length) {
        const foundSet = new Set(foundProducts.map((item) => item.id));
        const missingId = collection.productIds.find((pid) => !foundSet.has(pid));
        throw Object.assign(new Error(`Selected product "${missingId}" does not exist or is archived.`), { status: 400 });
      }
    }

    await connection.query(
      `INSERT INTO collections (id, slug, title, description, image_url, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, 0) ON DUPLICATE KEY UPDATE slug=VALUES(slug), title=VALUES(title),
        description=VALUES(description), image_url=VALUES(image_url), featured=VALUES(featured)`,
      [collection.id, collection.slug, collection.title, collection.description, collection.imageUrl, collection.featured],
    );
    await connection.query('DELETE FROM collection_products WHERE collection_id = ?', [collection.id]);
    for (const [displayOrder, productId] of collection.productIds.entries()) {
      await connection.query(
        'INSERT INTO collection_products (collection_id, product_id, display_order) VALUES (?, ?, ?)',
        [collection.id, productId, displayOrder],
      );
    }
    await audit(req, existing ? 'collection_update' : 'collection_create', 'collection', collection.id, null, {
      slug: collection.slug, title: collection.title, featured: collection.featured, productCount: collection.productIds.length,
    });
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Collection slug is already in use.' });
    throw error;
  } finally {
    connection.release();
  }
  if (previousImageUrl && previousImageUrl !== collection.imageUrl) {
    await removeIfUnreferencedImage(previousImageUrl);
  }
  res.json(await listAdminCollections());
});

router.delete('/collections/:id', async (req, res) => {
  const [[existing]] = await pool.query('SELECT image_url FROM collections WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Collection not found.' });
  await pool.query('DELETE FROM collections WHERE id = ?', [req.params.id]);
  await audit(req, 'collection_delete', 'collection', req.params.id, { imageUrl: existing.image_url }, null);
  if (existing.image_url) {
    await removeIfUnreferencedImage(existing.image_url);
  }
  res.json(await listAdminCollections());
});

router.get('/sections', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM store_sections ORDER BY section_key');
  res.json(rows.map((row) => ({
    id: row.id, key: row.section_key, label: row.label, heading: row.heading, subheading: row.subheading,
    ctaLabel: row.cta_label, ctaTarget: row.cta_target, imageUrl: row.image_url || undefined,
    imageAlt: row.image_alt || undefined, published: Boolean(row.published), maxItems: row.max_items || undefined,
    updatedAt: new Date(row.updated_at).toISOString().slice(0, 10),
  })));
});

router.put('/sections/:id', async (req, res) => {
  const parsed = sectionSchema.safeParse({ ...req.body, id: req.params.id });
  if (!parsed.success) return res.status(400).json({ error: 'Store section details are invalid.', details: parsed.error.flatten() });
  const section = parsed.data;
  const [[previousSection]] = await pool.query('SELECT image_url FROM store_sections WHERE id = ?', [section.id]);
  await pool.query(
    `INSERT INTO store_sections (id, section_key, label, heading, subheading, cta_label, cta_target, image_url, image_alt, published, max_items)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE section_key=VALUES(section_key), label=VALUES(label), heading=VALUES(heading),
      subheading=VALUES(subheading), cta_label=VALUES(cta_label), cta_target=VALUES(cta_target),
      image_url=VALUES(image_url), image_alt=VALUES(image_alt), published=VALUES(published), max_items=VALUES(max_items)`,
    [section.id, section.key, section.label, section.heading, section.subheading, section.ctaLabel, section.ctaTarget,
      section.imageUrl || null, section.imageAlt || null, section.published, section.maxItems || null],
  );
  if (previousSection?.image_url && previousSection.image_url !== section.imageUrl) {
    await removeIfUnreferencedImage(previousSection.image_url);
  }
  const [rows] = await pool.query('SELECT * FROM store_sections ORDER BY section_key');
  res.json(rows.map((row) => ({
    id: row.id, key: row.section_key, label: row.label, heading: row.heading, subheading: row.subheading,
    ctaLabel: row.cta_label, ctaTarget: row.cta_target, imageUrl: row.image_url || undefined,
    imageAlt: row.image_alt || undefined, published: Boolean(row.published), maxItems: row.max_items || undefined,
    updatedAt: new Date(row.updated_at).toISOString().slice(0, 10),
  })));
});

router.get('/offers', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM offers ORDER BY created_at DESC');
  const offers = await Promise.all(rows.map(async (row) => {
    let ids = [];
    if (row.scope === 'products') {
      const [eligible] = await pool.query('SELECT product_id AS id FROM offer_products WHERE offer_id = ?', [row.id]);
      ids = eligible.map((item) => item.id);
    } else if (row.scope === 'collections') {
      const [eligible] = await pool.query('SELECT collection_id AS id FROM offer_collections WHERE offer_id = ?', [row.id]);
      ids = eligible.map((item) => item.id);
    }
    return offerDto(row, ids);
  }));
  res.json(offers);
});

router.put('/offers/:id', async (req, res) => {
  const schema = z.object({
    id: z.string().max(36), name: z.string().trim().min(1).max(160), code: z.string().trim().min(2).max(48).transform((value) => value.toUpperCase()),
    discountType: z.enum(['percentage', 'fixed']), discountValue: z.number().positive().max(1000000),
    startDate: z.string().date(), endDate: z.string().date(), scope: z.enum(['all', 'collections', 'products']),
    eligibleIds: z.array(z.string().max(64)).max(500), minPurchase: z.number().nonnegative().nullable(),
  }).refine((value) => value.endDate >= value.startDate, { message: 'Offer end date must not precede its start date.' })
    .refine((value) => value.discountType !== 'percentage' || value.discountValue <= 100, { message: 'Percentage discount cannot exceed 100%.' });
  const parsed = schema.safeParse({ ...req.body, id: req.params.id });
  if (!parsed.success) return res.status(400).json({ error: 'Offer details are invalid.', details: parsed.error.flatten() });
  const offer = parsed.data;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO offers (id, name, code, discount_type, discount_value, start_date, end_date, scope, min_purchase, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
       ON DUPLICATE KEY UPDATE name=VALUES(name), code=VALUES(code), discount_type=VALUES(discount_type),
        discount_value=VALUES(discount_value), start_date=VALUES(start_date), end_date=VALUES(end_date),
        scope=VALUES(scope), min_purchase=VALUES(min_purchase), active=TRUE`,
      [offer.id, offer.name, offer.code, offer.discountType, offer.discountValue, offer.startDate, offer.endDate, offer.scope, offer.minPurchase],
    );
    await connection.query('DELETE FROM offer_products WHERE offer_id = ?', [offer.id]);
    await connection.query('DELETE FROM offer_collections WHERE offer_id = ?', [offer.id]);
    for (const eligibleId of offer.eligibleIds) {
      if (offer.scope === 'products') await connection.query('INSERT INTO offer_products (offer_id, product_id) VALUES (?, ?)', [offer.id, eligibleId]);
      if (offer.scope === 'collections') await connection.query('INSERT INTO offer_collections (offer_id, collection_id) VALUES (?, ?)', [offer.id, eligibleId]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Offer code is already in use.' });
    throw error;
  } finally {
    connection.release();
  }
  const [rows] = await pool.query('SELECT * FROM offers ORDER BY created_at DESC');
  res.json(await Promise.all(rows.map(async (row) => {
    const table = row.scope === 'products' ? 'offer_products' : 'offer_collections';
    const field = row.scope === 'products' ? 'product_id' : 'collection_id';
    const [eligible] = row.scope === 'all' ? [[]] : await pool.query(`SELECT ${field} AS id FROM ${table} WHERE offer_id = ?`, [row.id]);
    return offerDto(row, eligible.map((item) => item.id));
  })));
});

router.delete('/offers/:id', async (req, res) => {
  await pool.query('DELETE FROM offers WHERE id = ?', [req.params.id]);
  const [rows] = await pool.query('SELECT * FROM offers ORDER BY created_at DESC');
  res.json(rows.map((row) => offerDto(row)));
});

async function priceAuditEntries() {
  const [rows] = await pool.query(
    `SELECT a.id, a.entity_id, a.actor_name, a.created_at, a.old_values, a.new_values, p.name, p.sku
     FROM audit_logs a LEFT JOIN products p ON p.id = a.entity_id
     WHERE a.entity_type = 'price' ORDER BY a.created_at DESC LIMIT 100`,
  );
  return rows.map((row) => {
    const old = jsonValue(row.old_values, {});
    const next = jsonValue(row.new_values, {});
    return {
      id: row.id, productId: row.entity_id, productName: row.name || row.entity_id, sku: row.sku || row.entity_id,
      adminName: row.actor_name, timestamp: new Date(row.created_at).toISOString(),
      previousRegularPrice: Number(old.price || 0), newRegularPrice: Number(next.price || 0),
      previousSalePrice: old.salePrice === undefined ? null : old.salePrice,
      newSalePrice: next.salePrice === undefined ? null : next.salePrice,
      reason: row.action,
    };
  });
}

router.get('/price-audit', async (_req, res) => res.json(await priceAuditEntries()));

router.post('/prices', async (req, res) => {
  const schema = z.object({
    updates: z.array(z.object({
      productId: z.string().max(64), newRegularPrice: z.number().positive(), newSalePrice: z.number().positive().nullable(),
      reason: z.string().trim().max(255).default('Admin pricing review'),
    })).min(1).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Price updates are invalid.', details: parsed.error.flatten() });
  for (const update of parsed.data.updates) {
    if (update.newSalePrice !== null && update.newSalePrice >= update.newRegularPrice) {
      return res.status(400).json({ error: 'Sale price must be below regular price.' });
    }
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const update of parsed.data.updates) {
      const [[product]] = await connection.query('SELECT id, price, sale_price FROM products WHERE id = ? FOR UPDATE', [update.productId]);
      if (!product) throw Object.assign(new Error(`Product ${update.productId} was not found.`), { status: 404 });
      await connection.query('UPDATE products SET price = ?, sale_price = ? WHERE id = ?', [update.newRegularPrice, update.newSalePrice, update.productId]);
      await connection.query('UPDATE product_variants SET price = ?, sale_price = ? WHERE product_id = ?', [update.newRegularPrice, update.newSalePrice, update.productId]);
      await connection.query(
        `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
         VALUES (?, ?, ?, 'price', ?, ?, ?, ?)`,
        [id(), req.user.id, req.user.name, update.productId, update.reason || 'admin_price_update',
          JSON.stringify({ price: Number(product.price), salePrice: product.sale_price === null ? null : Number(product.sale_price) }),
          JSON.stringify({ price: update.newRegularPrice, salePrice: update.newSalePrice })],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ products: await listProductDtos(), audit: await priceAuditEntries() });
});

router.patch('/inventory/:sku', async (req, res) => {
  const parsed = z.object({ quantity: z.number().int().min(0).max(1000000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Inventory quantity must be a non-negative integer.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[variant]] = await connection.query(
      `SELECT v.id, i.quantity FROM product_variants v JOIN inventory i ON i.variant_id = v.id WHERE v.sku = ? FOR UPDATE`,
      [req.params.sku],
    );
    if (!variant) throw Object.assign(new Error('Variant SKU not found.'), { status: 404 });
    await connection.query('UPDATE inventory SET quantity = ? WHERE variant_id = ?', [parsed.data.quantity, variant.id]);
    await connection.query(
      `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, old_values, new_values)
       VALUES (?, ?, ?, 'inventory', ?, 'admin_inventory_update', ?, ?)`,
      [id(), req.user.id, req.user.name, req.params.sku, JSON.stringify({ quantity: Number(variant.quantity) }), JSON.stringify({ quantity: parsed.data.quantity })],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ sku: req.params.sku, quantity: parsed.data.quantity });
});

function orderStatus(value) {
  const payment = { paid: 'Paid', pending: 'Pending', mock_unpaid: 'Pending', cod_due: 'COD Due', refunded: 'Refunded' };
  const fulfillment = { unfulfilled: 'Unfulfilled', packing: 'Packing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
  return { payment: payment[value.payment_status] || 'Pending', fulfillment: fulfillment[value.fulfillment_status] || 'Unfulfilled' };
}

router.get('/orders', async (req, res) => {
  res.json(await listOrders(String(req.query.q || '')));
});

router.patch('/orders/:id/fulfillment', async (req, res) => {
  const statuses = { Unfulfilled: 'unfulfilled', Packing: 'packing', Shipped: 'shipped', Delivered: 'delivered', Cancelled: 'cancelled' };
  const parsed = z.enum(['Unfulfilled', 'Packing', 'Shipped', 'Delivered', 'Cancelled']).safeParse(req.body.fulfillmentStatus);
  if (!parsed.success) return res.status(400).json({ error: 'Fulfillment status is invalid.' });
  const [[existing]] = await pool.query('SELECT fulfillment_status FROM orders WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Order not found.' });
  await pool.query('UPDATE orders SET fulfillment_status = ? WHERE id = ?', [statuses[parsed.data], req.params.id]);
  await audit(req, 'fulfillment_status_update', 'order', req.params.id, { status: existing.fulfillment_status }, { status: statuses[parsed.data] });
  res.json(await listOrders());
});

async function listOrders(search = '', limit = 200) {
  const params = [];
  let where = '';
  if (search) {
    where = 'WHERE o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ?';
    const term = `%${search.slice(0, 100)}%`;
    params.push(term, term, term);
  }
  const [orders] = await pool.query(
    `SELECT o.*, u.id AS customer_id FROM orders o LEFT JOIN users u ON u.id = o.user_id
     ${where} ORDER BY o.created_at DESC LIMIT ?`,
    [...params, Math.min(200, Math.max(1, limit))],
  );
  return Promise.all(orders.map(async (order) => {
    const [items] = await pool.query(
      `SELECT product_name_snapshot AS productName, sku_snapshot AS sku, color_snapshot AS color,
       size_snapshot AS size, quantity, unit_price AS unitPrice FROM order_items WHERE order_id = ?`,
      [order.id],
    );
    const address = jsonValue(order.shipping_address, {});
    const status = orderStatus(order);
    return {
      id: order.id, orderNumber: order.order_number, placedAt: new Date(order.created_at).toISOString(),
      customerId: order.customer_id || '', customerName: order.customer_name, customerEmail: order.customer_email,
      shippingCity: address.city || '', shippingAddress: [address.line1, address.line2].filter(Boolean).join(', '),
      items, subtotal: Number(order.subtotal), codFeeRs: Number(order.cod_fee),
      paymentMethod: order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method === 'net-banking' ? 'Net Banking' : 'UPI',
      paymentStatus: status.payment, fulfillmentStatus: status.fulfillment,
    };
  }));
}

router.get('/customers', async (req, res) => {
  res.json(await listCustomers(String(req.query.q || '')));
});

async function listCustomers(search = '') {
  const params = [];
  let where = "WHERE u.role = 'customer'";
  if (search.trim()) {
    where += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
    const term = `%${search.trim().slice(0, 100)}%`;
    params.push(term, term, term);
  }
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
      COUNT(DISTINCT o.id) AS order_count,
      COALESCE(SUM(CASE WHEN o.payment_status IN ('paid','cod_due') THEN o.total_amount ELSE 0 END), 0) AS lifetime_spend,
      (SELECT CONCAT_WS(', ', a.address_line1, a.city) FROM user_addresses a WHERE a.user_id=u.id ORDER BY a.is_default DESC, a.created_at DESC LIMIT 1) AS address
     FROM users u LEFT JOIN orders o ON o.user_id = u.id ${where}
     GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`,
    params,
  );
  return rows.map((row) => ({
    id: row.id, name: row.name, email: row.email, phone: row.phone || '', address: row.address || '',
    city: row.address?.split(', ').slice(-1)[0] || '', status: row.status === 'suspended' ? 'Suspended' : Number(row.lifetime_spend) >= 50000 ? 'VIP' : 'Active',
    joinedAt: new Date(row.created_at).toISOString().slice(0, 10), orderCount: Number(row.order_count),
    lifetimeSpend: Number(row.lifetime_spend),
  }));
}

router.patch('/customers/:id/status', async (req, res) => {
  const parsed = z.enum(['Active', 'VIP', 'Suspended']).safeParse(req.body.status);
  if (!parsed.success) return res.status(400).json({ error: 'Customer status is invalid.' });
  if (parsed.data === 'VIP') return res.status(400).json({ error: 'VIP status is calculated from order history.' });
  const status = parsed.data === 'Suspended' ? 'suspended' : 'active';
  const [result] = await pool.query("UPDATE users SET status = ? WHERE id = ? AND role = 'customer'", [status, req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Customer not found.' });
  res.json(await listCustomers());
});

function rangeStart(range) {
  const now = new Date();
  if (range === 'ytd') return `${now.getUTCFullYear()}-01-01`;
  const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
  now.setUTCDate(now.getUTCDate() - days);
  return now.toISOString().slice(0, 10);
}

async function overview(range) {
  const start = rangeStart(range);
  const [[summary]] = await pool.query(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount),0) AS sales
     FROM orders WHERE created_at >= ? AND payment_status IN ('paid','cod_due')`,
    [start],
  );
  const [[open]] = await pool.query("SELECT COUNT(*) AS count FROM orders WHERE fulfillment_status IN ('unfulfilled','packing')");
  const [[aov]] = await pool.query(
    `SELECT COALESCE(AVG(total_amount),0) AS value FROM orders
     WHERE created_at >= ? AND payment_status IN ('paid','cod_due')`,
    [start],
  );
  const [best] = await pool.query(
    `SELECT p.id, p.name, p.category_label AS category, SUM(oi.quantity) AS unitsSold,
     SUM(oi.line_total) AS revenue FROM order_items oi JOIN products p ON p.id=oi.product_id
     JOIN orders o ON o.id=oi.order_id WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')
     GROUP BY p.id ORDER BY revenue DESC LIMIT 5`,
    [start],
  );
  const [low] = await pool.query(
    `SELECT p.id AS productId, v.sku, CONCAT(p.name, ' (', v.size, ')') AS name,
     p.category_label AS category, i.quantity AS remainingUnits
     FROM inventory i JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id
     WHERE p.archived=FALSE AND i.quantity <= 3 ORDER BY i.quantity ASC LIMIT 20`,
  );
  const [changeRows] = await pool.query('SELECT id, actor_name, entity_type, action, entity_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10');
  const recentOrders = await listOrders('', 5);
  const [[inventoryCounts]] = await pool.query('SELECT SUM(quantity <= 3 AND quantity > 0) AS lowCount, SUM(quantity = 0) AS outCount FROM inventory');
  return {
    dateRange: range,
    storefrontStatus: 'SWAG FASHION Menswear Storefront · MySQL Live Data',
    metrics: [
      { id: 'metric-sales', label: `Sales (${range})`, value: `₹${Number(summary.sales).toLocaleString('en-IN')}`, delta: 'Live', deltaTrend: 'neutral', helperText: 'Paid and COD orders in selected range' },
      { id: 'metric-orders', label: 'Number of Orders', value: String(Number(summary.count)), delta: `${Number(open.count)} open`, deltaTrend: 'neutral', helperText: 'Recorded orders in selected range' },
      { id: 'metric-aov', label: 'Average Order Value', value: `₹${Math.round(Number(aov.value)).toLocaleString('en-IN')}`, delta: 'Live', deltaTrend: 'neutral', helperText: 'Average paid order value' },
      { id: 'metric-best', label: 'Best Seller', value: best[0]?.name || '—', delta: `${Number(best[0]?.unitsSold || 0)} units`, deltaTrend: 'neutral', helperText: best[0]?.category || 'No sales yet' },
      { id: 'metric-low-stock', label: 'Low-Stock Variants', value: `${Number(inventoryCounts.lowCount || 0) + Number(inventoryCounts.outCount || 0)} SKUs`, delta: `${Number(inventoryCounts.lowCount || 0)} low · ${Number(inventoryCounts.outCount || 0)} out`, deltaTrend: 'neutral', helperText: 'Variants at or below 3 units' },
    ],
    bestSellingProducts: best.map((row) => ({ ...row, unitsSold: Number(row.unitsSold), revenue: Number(row.revenue) })),
    lowStockProducts: low.map((row) => ({ ...row, remainingUnits: Number(row.remainingUnits), level: Number(row.remainingUnits) === 0 ? 'Out of Stock' : 'Low Stock' })),
    recentOrders,
    recentCatalogChanges: changeRows.map((row) => ({
      id: row.id, summary: `${row.action.replaceAll('_', ' ')}: ${row.entity_id}`, actor: row.actor_name,
      timestamp: new Date(row.created_at).toISOString(), area: row.entity_type === 'price' ? 'Pricing' : row.entity_type === 'collection' ? 'Collections' : row.entity_type === 'store_section' ? 'Store Sections' : 'Products',
    })),
  };
}

router.get('/analytics/overview', async (req, res) => {
  const range = z.enum(['7d', '30d', '90d', 'ytd']).catch('30d').parse(req.query.range);
  res.json(await overview(range));
});

router.get('/analytics/report', async (req, res) => {
  const range = z.enum(['7d', '30d', '90d', 'ytd']).catch('30d').parse(req.query.range);
  const category = String(req.query.category || 'all');
  const start = rangeStart(range);
  const categoryClause = category === 'all' ? '' : ' AND c.slug = ?';
  const params = category === 'all' ? [start] : [start, category];
  const [[totals]] = await pool.query(
    `SELECT COUNT(DISTINCT o.id) AS orders, COALESCE(SUM(oi.line_total),0) AS sales,
       COALESCE(SUM(oi.quantity),0) AS units
     FROM orders o JOIN order_items oi ON oi.order_id=o.id
     LEFT JOIN products p ON p.id=oi.product_id LEFT JOIN categories c ON c.id=p.category_id
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')${categoryClause}`,
    params,
  );
  const [[discounts]] = await pool.query(
    `SELECT COALESCE(SUM(o.discount_amount),0) AS total FROM orders o
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')`,
    [start],
  );
  const [categories] = await pool.query(
    `SELECT c.label AS category, SUM(oi.line_total) AS revenue, SUM(oi.quantity) AS units
     FROM orders o JOIN order_items oi ON oi.order_id=o.id
     LEFT JOIN products p ON p.id=oi.product_id LEFT JOIN categories c ON c.id=p.category_id
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')${categoryClause}
     GROUP BY c.label ORDER BY revenue DESC`,
    params,
  );
  const [top] = await pool.query(
    `SELECT oi.product_name_snapshot AS name, oi.sku_snapshot AS sku, SUM(oi.quantity) AS units,
     SUM(oi.line_total) AS revenue FROM order_items oi JOIN orders o ON o.id=oi.order_id
     LEFT JOIN products p ON p.id=oi.product_id LEFT JOIN categories c ON c.id=p.category_id
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')${categoryClause}
     GROUP BY oi.product_name_snapshot, oi.sku_snapshot ORDER BY revenue DESC LIMIT 5`,
    params,
  );
  const [collections] = await pool.query(
    `SELECT col.title AS collection, SUM(oi.line_total) AS revenue, COUNT(DISTINCT o.id) AS orders
     FROM orders o JOIN order_items oi ON oi.order_id=o.id
     JOIN collection_products cp ON cp.product_id=oi.product_id JOIN collections col ON col.id=cp.collection_id
     LEFT JOIN products p ON p.id=oi.product_id LEFT JOIN categories c ON c.id=p.category_id
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')${categoryClause} GROUP BY col.id ORDER BY revenue DESC`,
    params,
  );
  const [lowPerformers] = await pool.query(
    `SELECT oi.product_name_snapshot AS name, oi.sku_snapshot AS sku, SUM(oi.quantity) AS units,
       COALESCE((SELECT SUM(i.quantity) FROM product_variants v
         JOIN inventory i ON i.variant_id=v.id WHERE v.product_id=p.id),0) AS stock
     FROM order_items oi JOIN orders o ON o.id=oi.order_id
     LEFT JOIN products p ON p.id=oi.product_id LEFT JOIN categories c ON c.id=p.category_id
     WHERE o.created_at >= ? AND o.payment_status IN ('paid','cod_due')${categoryClause}
     GROUP BY p.id, oi.product_name_snapshot, oi.sku_snapshot ORDER BY units ASC LIMIT 5`,
    params,
  );
  const [inventory] = await pool.query(
    `SELECT p.name, v.sku, SUM(i.quantity) AS totalStock,
       CASE WHEN SUM(i.quantity)=0 THEN 'Out of Stock' WHEN SUM(i.quantity)<=3 THEN 'Low Stock' ELSE 'Healthy' END AS level
     FROM inventory i JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id
     WHERE p.archived=FALSE GROUP BY p.id,v.sku ORDER BY totalStock ASC LIMIT 20`,
  );
  const [offers] = await pool.query('SELECT name, code, active, usage_count AS usageCount, discount_value FROM offers ORDER BY usage_count DESC LIMIT 20');
  const totalOrders = Number(totals.orders);
  const totalSales = Number(totals.sales);
  const labels = range === '7d' ? ['Last 7 days'] : range === '90d' ? ['Last 90 days'] : range === 'ytd' ? ['Year to date'] : ['Last 30 days'];
  res.json({
    dateRange: range, isSampleData: false, totalSales, totalOrders,
    averageOrderValue: totalOrders ? Math.round(totalSales / totalOrders) : 0,
    totalDiscountsGranted: Number(discounts.total),
    trendPoints: labels.map((label) => ({ label, sales: totalSales, orders: totalOrders })),
    categoryBreakdown: categories.map((row) => ({ category: row.category || 'Uncategorized', revenue: Number(row.revenue), units: Number(row.units) })),
    collectionBreakdown: collections.map((row) => ({ collection: row.collection, revenue: Number(row.revenue), orders: Number(row.orders) })),
    topProducts: top.map((row) => ({ ...row, units: Number(row.units), revenue: Number(row.revenue) })),
    lowPerformingProducts: lowPerformers.map((row) => ({ name: row.name, sku: row.sku, units: Number(row.units), stock: Number(row.stock) })),
    offerPerformance: offers.map((offer) => ({
      name: offer.name, code: offer.code, status: offer.active ? 'Active' : 'Expired',
      usageCount: Number(offer.usageCount), estimatedDiscountTotal: Number(offer.usageCount) * Number(offer.discount_value),
    })),
    inventorySummary: inventory.map((row) => ({ ...row, totalStock: Number(row.totalStock) })),
  });
});

export default router;
