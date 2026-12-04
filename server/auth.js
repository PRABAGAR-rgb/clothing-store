import { createHmac, randomBytes } from 'node:crypto';
import { pool } from './db.js';

const SESSION_COOKIE = 'sf_session';
const GUEST_COOKIE = 'sf_guest_cart';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function hashToken(token) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }
  return createHmac('sha256', secret).update(token).digest('hex');
}

function cookieMap(req) {
  return Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=');
        return [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}

function cookieOptions(maxAge) {
  return [
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
    process.env.NODE_ENV === 'production' ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

export async function createSession(res, userId) {
  const token = randomBytes(32).toString('base64url');
  await pool.query(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))',
    [hashToken(token), userId, SESSION_TTL_SECONDS],
  );
  res.append('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(SESSION_TTL_SECONDS)}`);
}

export function clearSessionCookie(res) {
  res.append('Set-Cookie', `${SESSION_COOKIE}=; ${cookieOptions(0)}`);
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = cookieMap(req)[SESSION_COOKIE];
    if (token) {
      const [rows] = await pool.query(
        `SELECT u.id, u.email, u.name, u.phone, u.role, u.status
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.status = 'active'
         LIMIT 1`,
        [hashToken(token)],
      );
      req.user = rows[0] || null;
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in is required.' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in is required.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Administrator access is required.' });
  next();
}

export function sessionTokenFromRequest(req) {
  return cookieMap(req)[SESSION_COOKIE] || null;
}

export function getGuestCartToken(req, res) {
  let token = cookieMap(req)[GUEST_COOKIE];
  if (!token) {
    token = randomBytes(32).toString('base64url');
    res.append('Set-Cookie', `${GUEST_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(60 * 60 * 24 * 30)}`);
  }
  return token;
}

export function tokenHash(token) {
  return createHmac('sha256', process.env.SESSION_SECRET).update(token).digest('hex');
}
