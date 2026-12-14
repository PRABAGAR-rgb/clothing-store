import './env.js';
import bcrypt from 'bcryptjs';
import { SAMPLE_COLLECTIONS, SAMPLE_PRODUCTS } from '../frontend/src/data/catalog.ts';
import { pool, id } from './db.js';

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

if (process.env.NODE_ENV === 'production') {
  throw new Error('Development seed data cannot be run with NODE_ENV=production.');
}
if (
  !process.env.SEED_ADMIN_EMAIL ||
  !process.env.SEED_ADMIN_PASSWORD ||
  process.env.SEED_ADMIN_PASSWORD.startsWith('replace_') ||
  process.env.SEED_ADMIN_PASSWORD.length < 12 ||
  process.env.SEED_ADMIN_PASSWORD.length > 128
) {
  throw new Error('Set SEED_ADMIN_EMAIL and a non-placeholder SEED_ADMIN_PASSWORD (12-128 characters) in .env before seeding.');
}

const connection = await pool.getConnection();
try {
  await connection.beginTransaction();
  const categoryIds = new Map();
  for (const product of SAMPLE_PRODUCTS) {
    if (!categoryIds.has(product.category)) {
      const categoryId = id();
      categoryIds.set(product.category, categoryId);
      await connection.query(
        `INSERT INTO categories (id, slug, label) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE label = VALUES(label)`,
        [categoryId, product.category, product.categoryLabel],
      );
      const [rows] = await connection.query('SELECT id FROM categories WHERE slug = ?', [product.category]);
      categoryIds.set(product.category, rows[0].id);
    }
  }

  for (const [index, product] of SAMPLE_PRODUCTS.entries()) {
    const categoryId = categoryIds.get(product.category);
    await connection.query(
      `INSERT INTO products
       (id, slug, sku, name, subtitle, description, category_id, category_label, price, sale_price, fabric, fit, colors,
        care_instructions, size_notes, shipping_summary, tags, watch_details, featured, visibility, availability_status, archived, sales_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Visible', ?, FALSE, ?)
       ON DUPLICATE KEY UPDATE watch_details=COALESCE(watch_details, VALUES(watch_details))`,
      [
        product.id, product.slug, product.sku, product.name, product.subtitle, product.description, categoryId,
        product.categoryLabel, product.originalPrice || product.price, product.onSale ? product.price : null,
        product.fabric, product.fit, JSON.stringify(product.colors), JSON.stringify(product.careInstructions), product.sizeNotes || null,
        product.shippingSummary, JSON.stringify([product.categoryLabel, product.fit, ...(product.onSale ? ['Sale'] : [])]),
        product.watchDetails ? JSON.stringify(product.watchDetails) : null,
        product.recommendedRank <= 6, product.inStock ? 'Available' : 'Draft', product.salesCount,
      ],
    );

    const colors = product.colors.length > 0 ? product.colors : [{ name: 'Default' }];
    const regularPrice = product.originalPrice || product.price;
    for (const [colorIndex, color] of colors.entries()) {
      for (const [sizeIndex, size] of product.sizes.entries()) {
        const variantId = id();
        const sku = `${product.sku}-${slug(color.name)}-${slug(String(size))}`.slice(0, 100);
        const isUnavailable = !product.inStock || product.unavailableSizes?.includes(size);
        const stock = isUnavailable ? 0 : 8 + ((product.recommendedRank + sizeIndex * 3 + colorIndex) % 16);
        await connection.query(
          `INSERT IGNORE INTO product_variants (id, product_id, sku, color, size, price, sale_price, active)
           VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
          [variantId, product.id, sku, color.name, String(size), regularPrice, product.onSale ? product.price : null],
        );
        const [[storedVariant]] = await connection.query('SELECT id FROM product_variants WHERE sku = ?', [sku]);
        await connection.query('INSERT IGNORE INTO inventory (variant_id, quantity) VALUES (?, ?)', [storedVariant.id, stock]);
      }
    }

    const [[{ imageCount }]] = await connection.query(
      'SELECT COUNT(*) AS imageCount FROM product_images WHERE product_id = ?',
      [product.id],
    );
    const images = product.images.filter((image) => image.url);
    const imageList = images.length > 0
      ? images
      : [{ url: product.imageUrl || '/images/look-04.jpg', alt: product.imageAlt || product.name }];
    if (Number(imageCount) === 0) {
      for (const [imageIndex, image] of imageList.entries()) {
        await connection.query(
          `INSERT INTO product_images (id, product_id, url, alt_text, sort_order, is_primary)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id(), product.id, image.url, image.alt || product.name, imageIndex, imageIndex === 0],
        );
      }
    }
    console.log(`Seeded product ${index + 1}/${SAMPLE_PRODUCTS.length}: ${product.name}`);
  }

  const collections = [
    ...SAMPLE_COLLECTIONS.map((collection, index) => ({
      ...collection,
      id: `seed-${collection.slug}`,
      featured: true,
      displayOrder: index,
    })),
    {
      id: 'seed-footwear',
      slug: 'footwear',
      title: 'Men’s Street & Motorsport Footwear',
      description: 'Sculpted runners, motorsport high-tops, platform clogs, and everyday slides.',
      imageUrl: '/images/footwear-03.jpg',
      featured: false,
      displayOrder: 3,
    },
    {
      id: 'seed-watches',
      slug: 'watches',
      title: 'Watches & Horology',
      description: 'Matte steel chronographs, dress automatics, and titanium dive watches engineered for everyday precision.',
      imageUrl: '/images/watch-01.jpg',
      featured: false,
      displayOrder: 4,
    },
  ];
  for (const collection of collections) {
    await connection.query(
      `INSERT INTO collections (id, slug, title, description, image_url, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE id=id`,
      [collection.id, collection.slug, collection.title, collection.description, collection.imageUrl, collection.featured, collection.displayOrder],
    );
    const [collectionRows] = await connection.query('SELECT id FROM collections WHERE slug = ?', [collection.slug]);
    const collectionId = collectionRows[0].id;
    const matchedProducts = SAMPLE_PRODUCTS.filter((product) => product.category === collection.slug);
    for (const [sortOrder, product] of matchedProducts.entries()) {
      await connection.query(
        'INSERT IGNORE INTO collection_products (collection_id, product_id, display_order) VALUES (?, ?, ?)',
        [collectionId, product.id, sortOrder],
      );
    }
  }

  const offers = [
    ['seed-offer-swag15', 'Seasonal 15% Off', 'SWAG15', 'percentage', 15, 'all', 0],
    ['seed-offer-kicks400', 'Footwear ₹400 Off', 'KICKS400', 'fixed', 400, 'collections', 2999],
  ];
  for (const [offerId, name, code, type, value, scope, minPurchase] of offers) {
    await connection.query(
      `INSERT INTO offers (id, name, code, discount_type, discount_value, start_date, end_date, scope, min_purchase, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
       ON DUPLICATE KEY UPDATE id=id`,
      [offerId, name, code, type, value, dateOffset(-30), dateOffset(180), scope, minPurchase],
    );
    const [offerRows] = await connection.query('SELECT id FROM offers WHERE code = ?', [code]);
    if (scope === 'collections') {
      const [collectionRows] = await connection.query('SELECT id FROM collections WHERE slug = ?', ['footwear']);
      await connection.query('INSERT IGNORE INTO offer_collections (offer_id, collection_id) VALUES (?, ?)', [offerRows[0].id, collectionRows[0].id]);
    }
  }

  await connection.query(
    `INSERT INTO store_sections (id, section_key, label, heading, subheading, cta_label, cta_target, image_url, image_alt, published, max_items)
     VALUES
      ('seed-sec-announcement','announcement','Announcement Bar','SWAG FASHION — New Men’s Drop Now Live','Top ribbon across storefront','Shop Casual','/collections/casual',NULL,NULL,TRUE,1),
      ('seed-sec-hero','hero','Homepage Hero Banner','Elevated Street & Casual Menswear','Heavyweight tees, casual shirts, denim and outerwear crafted for men.','Shop Casual','/collections/casual','/images/look-04.jpg','SWAG FASHION menswear collection',TRUE,1),
      ('seed-sec-featured','featured-collections','Featured Collections','Featured collections','','','','',NULL,TRUE,3),
      ('seed-sec-new','new-arrivals','New Arrivals','New Arrivals','','','','',NULL,TRUE,8)
     ON DUPLICATE KEY UPDATE id=id`,
  );

  const email = process.env.SEED_ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
  const [[existingAdmin]] = await connection.query('SELECT id, role FROM users WHERE email = ? LIMIT 1 FOR UPDATE', [email]);
  if (existingAdmin && existingAdmin.role !== 'admin') {
    throw new Error('SEED_ADMIN_EMAIL is already used by a customer account; choose a different admin email.');
  }
  if (existingAdmin) {
    await connection.query(
      "UPDATE users SET password_hash = ?, name = 'Store Director', status = 'active' WHERE id = ?",
      [passwordHash, existingAdmin.id],
    );
  } else {
    await connection.query(
      `INSERT INTO users (id, email, password_hash, name, role, status)
       VALUES (?, ?, ?, 'Store Director', 'admin', 'active')`,
      [id(), email, passwordHash],
    );
  }

  await connection.commit();
  console.log(`Development seed complete (${SAMPLE_PRODUCTS.length} products, ${collections.length} collections). Admin: ${email}`);
} catch (error) {
  await connection.rollback();
  console.error('Development seed failed:', error);
  process.exitCode = 1;
} finally {
  connection.release();
  await pool.end();
}
