import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { pool, id } from '../db.js';
import {
  clearSessionCookie,
  createSession,
  getGuestCartToken,
  requireAuth,
  requireAdmin,
  tokenHash,
} from '../auth.js';

const router = Router();
const credentialsSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
});
const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(32),
});
const cartItemSchema = z.object({
  productId: z.string().min(1).max(64),
  color: z.string().trim().min(1).max(80),
  size: z.string().trim().min(1).max(32),
  quantity: z.number().int().min(1).max(10),
});
const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(254),
  phone: z.string().trim().min(6).max(32),
  addressLine1: z.string().trim().min(4).max(255),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().min(2).max(100).default('India'),
  postalCode: z.string().trim().min(4).max(20),
  paymentMethod: z.enum(['upi', 'net-banking', 'cod']),
  promoCode: z.string().trim().max(48).optional(),
});

async function getCartId(req, res, connection = pool) {
  if (req.user) {
    const [existing] = await connection.query('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [req.user.id]);
    const guestToken = getGuestCartToken(req, res);
    const guestHash = tokenHash(guestToken);
    const [guest] = await connection.query('SELECT id FROM carts WHERE guest_token_hash = ? LIMIT 1', [guestHash]);
    if (existing[0]) {
      if (guest[0]) {
        await connection.query(
          `INSERT INTO cart_items (id, cart_id, variant_id, quantity)
           SELECT UUID(), ?, variant_id, quantity FROM cart_items WHERE cart_id = ?
           ON DUPLICATE KEY UPDATE quantity = LEAST(10, quantity + VALUES(quantity))`,
          [existing[0].id, guest[0].id],
        );
        await connection.query('DELETE FROM carts WHERE id = ?', [guest[0].id]);
      }
      return existing[0].id;
    }
    if (guest[0]) {
      await connection.query('UPDATE carts SET user_id = ?, guest_token_hash = NULL WHERE id = ?', [req.user.id, guest[0].id]);
      return guest[0].id;
    }
    const cartId = id();
    await connection.query('INSERT INTO carts (id, user_id) VALUES (?, ?)', [cartId, req.user.id]);
    return cartId;
  }
  const guestHash = tokenHash(getGuestCartToken(req, res));
  const [existing] = await connection.query('SELECT id FROM carts WHERE guest_token_hash = ? LIMIT 1', [guestHash]);
  if (existing[0]) return existing[0].id;
  const cartId = id();
  await connection.query('INSERT INTO carts (id, guest_token_hash) VALUES (?, ?)', [cartId, guestHash]);
  return cartId;
}

async function readCart(cartId, connection = pool) {
  const [rows] = await connection.query(
    `SELECT ci.id, ci.quantity, v.id AS variant_id, v.sku, v.color, v.size, v.price, v.sale_price,
       i.quantity AS stock, p.id AS product_id, p.slug, p.name, p.currency,
       pi.url AS image_url, pi.alt_text AS image_alt
     FROM cart_items ci
     JOIN product_variants v ON v.id = ci.variant_id
     JOIN inventory i ON i.variant_id = v.id
     JOIN products p ON p.id = v.product_id
     LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = TRUE
     WHERE ci.cart_id = ? ORDER BY ci.updated_at`,
    [cartId],
  );
  const items = rows.map((row) => ({
    key: `${row.product_id}::${row.color}::${row.size}`,
    productId: row.product_id,
    productSlug: row.slug,
    name: row.name,
    price: Number(row.sale_price ?? row.price),
    currency: row.currency,
    color: row.color,
    size: row.size,
    quantity: Number(row.quantity),
    imageUrl: row.image_url || undefined,
    imageAlt: row.image_alt || row.name,
    stock: Number(row.stock),
  }));
  return {
    items,
    totalQuantity: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.price * item.quantity, 0),
  };
}

async function cartFor(req, res, connection = pool) {
  return readCart(await getCartId(req, res, connection), connection);
}

async function calculateQuote(cart, input, connection = pool) {
  let discountAmount = 0;
  let offer = null;
  const code = input.promoCode?.trim().toUpperCase();
  if (code) {
    const [rows] = await connection.query(
      `SELECT * FROM offers WHERE code = ? AND active = TRUE AND start_date <= UTC_DATE() AND end_date >= UTC_DATE() LIMIT 1`,
      [code],
    );
    offer = rows[0] || null;
    if (!offer) throw Object.assign(new Error('Offer code is invalid or inactive.'), { status: 400 });
    if (offer.min_purchase !== null && cart.subtotal < Number(offer.min_purchase)) {
      throw Object.assign(new Error(`Offer requires a minimum purchase of ₹${Number(offer.min_purchase).toFixed(0)}.`), { status: 400 });
    }
    const eligibleIds = new Set();
    if (offer.scope === 'products') {
      const [eligible] = await connection.query('SELECT product_id AS id FROM offer_products WHERE offer_id = ?', [offer.id]);
      eligible.forEach((row) => eligibleIds.add(row.id));
    } else if (offer.scope === 'collections') {
      const [eligible] = await connection.query(
        `SELECT cp.product_id AS id FROM offer_collections oc
         JOIN collection_products cp ON cp.collection_id = oc.collection_id WHERE oc.offer_id = ?`,
        [offer.id],
      );
      eligible.forEach((row) => eligibleIds.add(row.id));
    }
    const eligibleSubtotal = offer.scope === 'all'
      ? cart.subtotal
      : cart.items.filter((item) => eligibleIds.has(item.productId)).reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (eligibleSubtotal <= 0) throw Object.assign(new Error('No items in the cart qualify for this offer.'), { status: 400 });
    discountAmount = offer.discount_type === 'percentage'
      ? Math.round((eligibleSubtotal * Number(offer.discount_value)) / 100)
      : Math.min(eligibleSubtotal, Number(offer.discount_value));
  }
  const shippingAmount = 0;
  const codFee = input.paymentMethod === 'cod' ? 12 : 0;
  return {
    subtotal: cart.subtotal,
    discountAmount,
    shippingAmount,
    codFee,
    totalAmount: Math.max(0, cart.subtotal - discountAmount + shippingAmount + codFee),
    offer,
  };
}

router.post('/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Registration details are invalid.', details: parsed.error.flatten() });
  const userId = id();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    await pool.query(
      `INSERT INTO users (id, email, password_hash, name, phone, role, status)
       VALUES (?, ?, ?, ?, ?, 'customer', 'active')`,
      [userId, parsed.data.email, passwordHash, parsed.data.name, parsed.data.phone],
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An account already exists for this email.' });
    throw error;
  }
  await createSession(res, userId);
  res.status(201).json({ id: userId, email: parsed.data.email, name: parsed.data.name, role: 'customer' });
});

router.post('/auth/login', async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and password.' });
  const [rows] = await pool.query('SELECT id, email, name, phone, password_hash, role, status FROM users WHERE email = ? LIMIT 1', [parsed.data.email]);
  const user = rows[0];
  if (!user || user.status !== 'active' || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  await createSession(res, user.id);
  res.json({ id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role });
});

router.get('/auth/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'You are not signed in.' });
  res.json({ id: req.user.id, email: req.user.email, name: req.user.name, phone: req.user.phone, role: req.user.role });
});

router.post('/auth/logout', async (req, res) => {
  const token = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('sf_session='))?.slice('sf_session='.length);
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(decodeURIComponent(token))]);
  clearSessionCookie(res);
  res.status(204).end();
});

router.get('/account', requireAuth, (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account access is required.' });
  res.json({ id: req.user.id, name: req.user.name, email: req.user.email, phone: req.user.phone });
});

router.get('/account/orders', requireAuth, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account access is required.' });
  const [orders] = await pool.query(
    `SELECT id, order_number AS orderNumber, created_at AS placedAt, payment_method AS paymentMethod,
       payment_status AS paymentStatus, fulfillment_status AS fulfillmentStatus, subtotal, discount_amount AS discountAmount,
       total_amount AS totalAmount, shipping_address AS shippingAddress
     FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`,
    [req.user.id],
  );
  for (const order of orders) {
    const [items] = await pool.query(
      `SELECT product_name_snapshot AS productName, sku_snapshot AS sku, color_snapshot AS color,
       size_snapshot AS size, quantity, unit_price AS unitPrice FROM order_items WHERE order_id = ?`,
      [order.id],
    );
    order.items = items;
  }
  res.json(orders);
});

router.get('/account/addresses', requireAuth, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account access is required.' });
  const [addresses] = await pool.query(
    `SELECT id, recipient_name AS recipientName, phone, address_line1 AS addressLine1, address_line2 AS addressLine2,
     city, region, postal_code AS postalCode, country, is_default AS isDefault
     FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`,
    [req.user.id],
  );
  res.json(addresses);
});

router.post('/account/addresses', requireAuth, async (req, res) => {
  if (req.user.role !== 'customer') return res.status(403).json({ error: 'Customer account access is required.' });
  const parsed = z.object({
    recipientName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(6).max(32),
    addressLine1: z.string().trim().min(4).max(255),
    addressLine2: z.string().trim().max(255).optional(),
    city: z.string().trim().min(2).max(100),
    region: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(4).max(20),
    country: z.string().trim().min(2).max(80).default('India'),
    isDefault: z.boolean().default(false),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Address details are invalid.', details: parsed.error.flatten() });
  const addressId = id();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (parsed.data.isDefault) await connection.query('UPDATE user_addresses SET is_default = FALSE WHERE user_id = ?', [req.user.id]);
    await connection.query(
      `INSERT INTO user_addresses
       (id, user_id, recipient_name, phone, address_line1, address_line2, city, region, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [addressId, req.user.id, parsed.data.recipientName, parsed.data.phone, parsed.data.addressLine1,
        parsed.data.addressLine2 || null, parsed.data.city, parsed.data.region, parsed.data.postalCode,
        parsed.data.country, parsed.data.isDefault],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.status(201).json({ id: addressId, ...parsed.data });
});

router.get('/cart', async (req, res) => {
  res.json(await cartFor(req, res));
});

router.post('/cart/items', async (req, res) => {
  const parsed = cartItemSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Cart item is invalid.', details: parsed.error.flatten() });
  const item = parsed.data;
  const [variants] = await pool.query(
    `SELECT v.id, i.quantity AS stock FROM product_variants v
     JOIN inventory i ON i.variant_id = v.id JOIN products p ON p.id = v.product_id
     WHERE v.product_id = ? AND v.color = ? AND v.size = ? AND v.active = TRUE
       AND p.archived = FALSE AND p.visibility = 'Visible' AND p.availability_status = 'Available' LIMIT 1`,
    [item.productId, item.color, item.size],
  );
  if (!variants[0]) return res.status(404).json({ error: 'Selected product variant is unavailable.' });
  const cartId = await getCartId(req, res);
  const [[existingCartItem]] = await pool.query(
    'SELECT quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?',
    [cartId, variants[0].id],
  );
  const nextQuantity = Math.min(10, Number(existingCartItem?.quantity || 0) + item.quantity);
  if (Number(variants[0].stock) < nextQuantity) return res.status(409).json({ error: 'Not enough stock is available for this quantity.' });
  await pool.query(
    `INSERT INTO cart_items (id, cart_id, variant_id, quantity) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = LEAST(10, quantity + VALUES(quantity))`,
    [id(), cartId, variants[0].id, item.quantity],
  );
  res.status(201).json(await readCart(cartId));
});

router.put('/cart/items', async (req, res) => {
  const parsed = cartItemSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Cart item is invalid.', details: parsed.error.flatten() });
  const cartId = await getCartId(req, res);
  const [rows] = await pool.query(
    `SELECT v.id, i.quantity AS stock FROM product_variants v
     JOIN inventory i ON i.variant_id = v.id JOIN products p ON p.id = v.product_id
     WHERE v.product_id = ? AND v.color = ? AND v.size = ? AND v.active = TRUE
       AND p.archived = FALSE AND p.visibility = 'Visible' AND p.availability_status = 'Available' LIMIT 1`,
    [parsed.data.productId, parsed.data.color, parsed.data.size],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Selected product variant no longer exists.' });
  if (Number(rows[0].stock) < parsed.data.quantity) return res.status(409).json({ error: 'Not enough stock is available for this quantity.' });
  const [result] = await pool.query('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND variant_id = ?', [parsed.data.quantity, cartId, rows[0].id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'This variant is not in your cart.' });
  res.json(await readCart(cartId));
});

router.delete('/cart/items', async (req, res) => {
  const parsed = cartItemSchema.omit({ quantity: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Cart item is invalid.' });
  const cartId = await getCartId(req, res);
  await pool.query(
    `DELETE ci FROM cart_items ci JOIN product_variants v ON v.id = ci.variant_id
     WHERE ci.cart_id = ? AND v.product_id = ? AND v.color = ? AND v.size = ?`,
    [cartId, parsed.data.productId, parsed.data.color, parsed.data.size],
  );
  res.json(await readCart(cartId));
});

router.delete('/cart', async (req, res) => {
  const cartId = await getCartId(req, res);
  await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
  res.json(await readCart(cartId));
});

router.post('/checkout/quote', async (req, res) => {
  const paymentMethod = z.enum(['upi', 'net-banking', 'cod']).safeParse(req.body.paymentMethod);
  if (!paymentMethod.success) return res.status(400).json({ error: 'Select a supported payment method.' });
  const cart = await cartFor(req, res);
  if (!cart.items.length) return res.status(400).json({ error: 'Your cart is empty.' });
  const quote = await calculateQuote(cart, { ...req.body, paymentMethod: paymentMethod.data });
  res.json({ ...quote, offer: quote.offer ? { code: quote.offer.code, name: quote.offer.name } : null });
});

router.post('/checkout', async (req, res) => {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_MOCK_CHECKOUT !== 'true') {
    return res.status(503).json({ error: 'Checkout is unavailable until a payment provider is configured.' });
  }
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Checkout details are invalid.', details: parsed.error.flatten() });
  const input = parsed.data;
  const cartId = await getCartId(req, res);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [cartRows] = await connection.query(
      `SELECT ci.quantity, v.id AS variant_id, v.sku, v.color, v.size, v.price, v.sale_price, v.active,
        p.id AS product_id, p.name, p.archived, p.visibility, p.availability_status
       FROM cart_items ci JOIN product_variants v ON v.id = ci.variant_id
       JOIN products p ON p.id = v.product_id WHERE ci.cart_id = ? FOR UPDATE`,
      [cartId],
    );
    if (!cartRows.length) throw Object.assign(new Error('Your cart is empty.'), { status: 400 });
    const lockedItems = [];
    for (const row of cartRows) {
      const [[inventory]] = await connection.query('SELECT quantity FROM inventory WHERE variant_id = ? FOR UPDATE', [row.variant_id]);
      if (!row.active || row.archived || row.visibility !== 'Visible' || row.availability_status !== 'Available' || !inventory || Number(inventory.quantity) < Number(row.quantity)) {
        throw Object.assign(new Error(`Insufficient stock for ${row.name} (${row.size}).`), { status: 409 });
      }
      const unitPrice = Number(row.sale_price ?? row.price);
      lockedItems.push({ ...row, quantity: Number(row.quantity), unitPrice, lineTotal: unitPrice * Number(row.quantity) });
    }
    const cart = {
      items: lockedItems.map((item) => ({ productId: item.product_id, quantity: item.quantity, price: item.unitPrice })),
      subtotal: lockedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    };
    const quote = await calculateQuote(cart, input, connection);
    const orderId = id();
    const orderNumber = `SF-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    const shippingAddress = {
      name: input.customerName,
      phone: input.phone,
      line1: input.addressLine1,
      line2: input.addressLine2 || '',
      city: input.city,
      region: input.region,
      postalCode: input.postalCode,
      country: 'India',
    };
    await connection.query(
      `INSERT INTO orders (id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address,
       payment_method, payment_status, fulfillment_status, promo_code, subtotal, discount_amount, shipping_amount, cod_fee, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unfulfilled', ?, ?, ?, ?, ?, ?)`,
      [orderId, orderNumber, req.user?.role === 'customer' ? req.user.id : null, input.customerName,
        (req.user?.email || input.customerEmail).toLowerCase(), input.phone, JSON.stringify(shippingAddress),
        input.paymentMethod, input.paymentMethod === 'cod' ? 'cod_due' : 'mock_unpaid',
        quote.discountAmount > 0 ? input.promoCode?.toUpperCase() || null : null, quote.subtotal,
        quote.discountAmount, quote.shippingAmount, quote.codFee, quote.totalAmount],
    );
    for (const item of lockedItems) {
      await connection.query(
        `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name_snapshot, sku_snapshot,
         color_snapshot, size_snapshot, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id(), orderId, item.product_id, item.variant_id, item.name, item.sku, item.color, item.size, item.quantity, item.unitPrice, item.lineTotal],
      );
      await connection.query('UPDATE inventory SET quantity = quantity - ? WHERE variant_id = ?', [item.quantity, item.variant_id]);
      await connection.query(
        `INSERT INTO audit_logs (id, user_id, actor_name, entity_type, entity_id, action, new_values)
         VALUES (?, ?, ?, 'inventory', ?, 'checkout_stock_decrement', ?)`,
        [id(), req.user?.id || null, req.user?.name || 'Guest checkout', item.sku, JSON.stringify({ quantityDelta: -item.quantity, orderNumber })],
      );
    }
    if (quote.offer) await connection.query('UPDATE offers SET usage_count = usage_count + 1 WHERE id = ?', [quote.offer.id]);
    await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    await connection.commit();
    res.status(201).json({
      id: orderId,
      orderNumber,
      customerName: input.customerName,
      phone: input.phone,
      address: [shippingAddress.line1, shippingAddress.line2].filter(Boolean).join(', '),
      city: input.city,
      postalCode: input.postalCode,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'cod' ? 'COD Due' : 'Mock / Not Paid',
      codFeeRs: quote.codFee,
      promoCode: quote.discountAmount > 0 ? input.promoCode?.toUpperCase() : undefined,
      discountRs: quote.discountAmount,
      subtotal: quote.subtotal,
      totalAmount: quote.totalAmount,
      items: lockedItems.map((item) => ({ productId: item.product_id, name: item.name, sku: item.sku, color: item.color, size: item.size, quantity: item.quantity, price: item.unitPrice })),
      confirmedAt: new Date().toISOString(),
      developmentMock: true,
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

router.post('/admin/session/check', requireAdmin, (_req, res) => res.json({ ok: true }));

export default router;
