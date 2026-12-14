import { Router } from 'express';
import { z } from 'zod';
import { pool, id } from '../db.js';
import { getProductRecord, toStorefrontProduct } from '../catalog.js';

const router = Router();
const reviewSchema = z.object({
  productId: z.string().min(1).max(64),
  author: z.string().trim().min(2).max(100),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(160),
  comment: z.string().trim().min(8).max(4000),
  fitFeedback: z.enum(['Runs Small', 'True to Size', 'Runs Large']),
  sizePurchased: z.string().trim().max(32).optional(),
});

function dateOnly(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

async function loadCollection(collectionRow) {
  const [memberships] = await pool.query(
    'SELECT product_id FROM collection_products WHERE collection_id = ? ORDER BY display_order',
    [collectionRow.id],
  );
  const records = await Promise.all(
    memberships.map((membership) => getProductRecord(membership.product_id)),
  );
  const visibleRecords = records.filter(
    (record) =>
      record &&
      !record.archived &&
      record.visibility === 'Visible' &&
      record.availability_status === 'Available',
  );
  // Preserve explicit collection display_order when sorting by recommended
  const products = visibleRecords.map((record, index) => ({
    ...toStorefrontProduct(record, index),
    recommendedRank: index,
  }));
  return {
    id: collectionRow.id,
    slug: collectionRow.slug,
    title: collectionRow.title,
    eyebrow: `SWAG FASHION / ${collectionRow.title}`,
    description: collectionRow.description,
    itemCount: products.length,
    imageUrl: collectionRow.image_url,
    imageAlt: `${collectionRow.title} menswear collection`,
    productIds: visibleRecords.map((record) => record.id),
    featured: Boolean(collectionRow.featured),
    updatedAt: dateOnly(collectionRow.updated_at),
    products,
  };
}

router.get('/products', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 100));
  const params = [];
  let where = `p.archived = FALSE AND p.visibility = 'Visible' AND p.availability_status = 'Available'`;
  if (typeof req.query.category === 'string' && req.query.category !== 'all') {
    where += ' AND c.slug = ?';
    params.push(req.query.category);
  }
  if (typeof req.query.collection === 'string' && req.query.collection !== 'all') {
    where += ' AND EXISTS (SELECT 1 FROM collection_products cp JOIN collections col ON col.id = cp.collection_id WHERE cp.product_id = p.id AND col.slug = ?)';
    params.push(req.query.collection);
  }
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    where += ' AND (p.name LIKE ? OR p.subtitle LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR CAST(p.watch_details AS CHAR) LIKE ?)';
    const term = `%${req.query.q.trim().slice(0, 100)}%`;
    params.push(term, term, term, term, term);
  }
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id WHERE ${where}`,
    params,
  );
  const [rows] = await pool.query(
    `SELECT p.id FROM products p JOIN categories c ON c.id = p.category_id
     WHERE ${where} ORDER BY p.featured DESC, p.created_at DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  const records = await Promise.all(rows.map((row) => getProductRecord(row.id)));
  res.json({
    products: records.filter(Boolean).map((record, index) => toStorefrontProduct(record, index)),
    total,
    page,
    pageSize,
  });
});

router.get('/products/:slug', async (req, res) => {
  const record = await getProductRecord(req.params.slug);
  if (!record || record.archived || record.visibility !== 'Visible' || record.availability_status !== 'Available') {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const product = toStorefrontProduct(record);
  const [similarRows] = await pool.query(
    `SELECT id FROM products WHERE category_id = ? AND id <> ? AND archived = FALSE
     AND visibility = 'Visible' ORDER BY featured DESC, created_at DESC LIMIT 4`,
    [record.category_id, record.id],
  );
  const [reviewRows] = await pool.query(
    `SELECT id, product_id AS productId, author, rating, title, comment,
       fit_feedback AS fitFeedback, size_purchased AS sizePurchased, verified_buyer AS verifiedBuyer,
       DATE_FORMAT(created_at, '%Y-%m-%d') AS createdAt
     FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC LIMIT 100`,
    [record.id],
  );
  const similarRecords = await Promise.all(similarRows.map((row) => getProductRecord(row.id)));
  const similarProducts = similarRecords.filter(Boolean).map((item, index) => toStorefrontProduct(item, index));
  const similarIds = new Set(similarProducts.map((item) => item.id));
  const [relatedRows] = await pool.query(
    `SELECT id FROM products WHERE category_id <> ? AND id <> ? AND archived = FALSE AND visibility = 'Visible'
     ORDER BY featured DESC, created_at DESC LIMIT 12`,
    [record.category_id, record.id],
  );
  const relatedRecords = await Promise.all(relatedRows.map((row) => getProductRecord(row.id)));
  const relatedProducts = relatedRecords
    .filter(Boolean)
    .map((item, index) => toStorefrontProduct(item, index))
    .filter((item) => item.inStock && !similarIds.has(item.id))
    .slice(0, 4);
  res.json({ product, similarProducts, relatedProducts, reviews: reviewRows });
});

router.get('/collections', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM collections ORDER BY display_order, title');
  const collections = await Promise.all(rows.map(loadCollection));
  res.json(collections);
});

router.get('/offers', async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, code, discount_type, discount_value, start_date, end_date, scope,
      min_purchase, usage_count FROM offers
     WHERE active = TRUE AND start_date <= UTC_DATE() AND end_date >= UTC_DATE()
     ORDER BY created_at DESC`,
  );
  const offers = await Promise.all(rows.map(async (row) => {
    let eligibleIds = [];
    if (row.scope === 'products') {
      const [products] = await pool.query('SELECT product_id AS id FROM offer_products WHERE offer_id = ?', [row.id]);
      eligibleIds = products.map((item) => item.id);
    } else if (row.scope === 'collections') {
      const [collections] = await pool.query('SELECT collection_id AS id FROM offer_collections WHERE offer_id = ?', [row.id]);
      eligibleIds = collections.map((item) => item.id);
    }
    const start = dateOnly(row.start_date);
    const end = dateOnly(row.end_date);
    return {
      id: row.id, name: row.name, code: row.code, discountType: row.discount_type,
      discountValue: Number(row.discount_value), startDate: start, endDate: end, scope: row.scope,
      eligibleIds, minPurchase: row.min_purchase === null ? null : Number(row.min_purchase),
      usageCount: Number(row.usage_count), status: 'Active',
    };
  }));
  res.json(offers);
});

router.get('/collections/:slug', async (req, res) => {
  if (['all', 'new-arrivals', 'best-sellers', 'sale'].includes(req.params.slug)) {
    let order = 'p.featured DESC, p.created_at DESC';
    let condition = '';
    if (req.params.slug === 'best-sellers') order = 'p.sales_count DESC, p.created_at DESC';
    if (req.params.slug === 'sale') condition = ' AND p.sale_price IS NOT NULL';
    const [rows] = await pool.query(
      `SELECT p.id FROM products p WHERE p.archived=FALSE AND p.visibility='Visible'
       AND p.availability_status='Available'${condition} ORDER BY ${order} LIMIT 100`,
    );
    const records = await Promise.all(rows.map((row) => getProductRecord(row.id)));
    const products = records.filter(Boolean).map((record, index) => toStorefrontProduct(record, index));
    return res.json({
      id: req.params.slug, slug: req.params.slug, title: req.params.slug === 'sale' ? 'Seasonal Archive Sale' : req.params.slug === 'best-sellers' ? 'Best Sellers' : req.params.slug === 'new-arrivals' ? 'New Arrivals' : 'All Men’s Clothing',
      description: 'Curated SWAG FASHION menswear.',
      imageUrl: products[0]?.imageUrl || '/images/look-04.jpg',
      featured: false, productIds: products.map((product) => product.id), products,
    });
  }
  const [rows] = await pool.query('SELECT * FROM collections WHERE slug = ? OR id = ? LIMIT 1', [req.params.slug, req.params.slug]);
  if (!rows[0]) {
    const [categories] = await pool.query('SELECT id, slug, label FROM categories WHERE slug = ? LIMIT 1', [req.params.slug]);
    if (!categories[0]) return res.status(404).json({ error: 'Collection not found.' });
    const [productRows] = await pool.query(
      `SELECT p.id FROM products p WHERE p.category_id = ? AND p.archived=FALSE
       AND p.visibility='Visible' AND p.availability_status='Available'
       ORDER BY p.featured DESC, p.created_at DESC LIMIT 100`,
      [categories[0].id],
    );
    const records = await Promise.all(productRows.map((row) => getProductRecord(row.id)));
    const products = records.filter(Boolean).map((record, index) => toStorefrontProduct(record, index));
    return res.json({
      id: categories[0].id,
      slug: categories[0].slug,
      title: categories[0].label,
      description: `${categories[0].label} from the SWAG FASHION collection.`,
      imageUrl: products[0]?.imageUrl || '/images/look-04.jpg',
      featured: false,
      productIds: products.map((product) => product.id),
      products,
    });
  }
  const collection = await loadCollection(rows[0]);
  res.json(collection);
});

router.get('/storefront/home', async (_req, res) => {
  const [sections] = await pool.query('SELECT * FROM store_sections');
  const sectionByKey = new Map(sections.map((section) => [section.section_key, section]));
  const [collections] = await pool.query('SELECT * FROM collections WHERE featured = TRUE ORDER BY display_order LIMIT 8');
  const highlights = await Promise.all(collections.map(loadCollection));
  const [productRows] = await pool.query(
    `SELECT p.id FROM products p WHERE p.archived = FALSE AND p.visibility = 'Visible'
     AND p.availability_status = 'Available' ORDER BY p.featured DESC, p.created_at DESC LIMIT 12`,
  );
  const records = await Promise.all(productRows.map((row) => getProductRecord(row.id)));
  const products = records.filter(Boolean).map((record, index) => toStorefrontProduct(record, index));
  const hero = sectionByKey.get('hero');
  const announcement = sectionByKey.get('announcement');
  const featuredSection = sectionByKey.get('featured-collections');
  const arrivalSection = sectionByKey.get('new-arrivals');
  res.json({
    announcement: announcement?.published ? announcement.heading : '',
    hero: {
      eyebrow: 'SWAG FASHION / NEW SEASON',
      title: hero?.heading || 'Elevated Street & Casual Menswear',
      subtitle: hero?.subheading || '',
      primaryCtaLabel: hero?.cta_label || 'Shop Casual',
      primaryCtaTo: hero?.cta_target || '/collections/casual',
      secondaryCtaLabel: 'Shop T-shirts',
      secondaryCtaTo: '/collections/t-shirts',
      imageUrl: hero?.image_url || '/images/look-04.jpg',
      imageAlt: hero?.image_alt || 'SWAG FASHION menswear collection',
    },
    featuredCollections: highlights.slice(0, featuredSection?.max_items || 3).map((collection) => ({
      slug: collection.slug,
      title: collection.title,
      eyebrow: collection.eyebrow,
      description: collection.description,
      itemCount: collection.itemCount,
      imageUrl: collection.imageUrl,
      imageAlt: collection.imageAlt,
    })),
    featuredGarments: arrivalSection?.published === false ? [] : products.slice(0, arrivalSection?.max_items || 8),
    pillars: [
      { id: 'pillar-fabric', index: '01', title: 'Heavyweight Fabrics', description: 'Considered fabrics engineered for daily wear and lasting shape.' },
      { id: 'pillar-fit', index: '02', title: 'Modern Menswear Fits', description: 'Relaxed silhouettes and balanced proportions for a contemporary wardrobe.' },
      { id: 'pillar-detail', index: '03', title: 'Thoughtful Finishing', description: 'Precise construction, prints, and details across each collection.' },
    ],
  });
});

router.post('/products/:productId/reviews', async (req, res) => {
  const parsed = reviewSchema.safeParse({ ...req.body, productId: req.params.productId });
  if (!parsed.success) return res.status(400).json({ error: 'Review is invalid.', details: parsed.error.flatten() });
  const [products] = await pool.query('SELECT id FROM products WHERE id = ? AND archived = FALSE', [req.params.productId]);
  if (!products[0]) return res.status(404).json({ error: 'Product not found.' });
  const reviewId = id();
  await pool.query(
    `INSERT INTO product_reviews (id, product_id, user_id, author, rating, title, comment, fit_feedback, size_purchased)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [reviewId, req.params.productId, req.user?.role === 'customer' ? req.user.id : null, parsed.data.author,
      parsed.data.rating, parsed.data.title, parsed.data.comment, parsed.data.fitFeedback, parsed.data.sizePurchased || null],
  );
  const [[review]] = await pool.query(
    `SELECT id, product_id AS productId, author, rating, title, comment, fit_feedback AS fitFeedback,
     size_purchased AS sizePurchased, verified_buyer AS verifiedBuyer, DATE_FORMAT(created_at, '%Y-%m-%d') AS createdAt
     FROM product_reviews WHERE id = ?`,
    [reviewId],
  );
  res.status(201).json(review);
});

export default router;
