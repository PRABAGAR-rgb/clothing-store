import './env.js';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { optionalAuth } from './auth.js';
import adminRoutes from './routes/admin.js';
import authCartRoutes from './routes/auth-cart.js';
import catalogRoutes from './routes/catalog.js';

if (
  !process.env.SESSION_SECRET ||
  process.env.SESSION_SECRET.length < 32 ||
  process.env.SESSION_SECRET.startsWith('replace_')
) {
  throw new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
}

const app = express();
const port = Number(process.env.PORT || process.env.API_PORT || 3001);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.resolve(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDirectory, {
  dotfiles: 'deny',
  immutable: true,
  maxAge: '1d',
  fallthrough: false,
}));
app.use(optionalAuth);

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});
app.use('/api', authCartRoutes);
app.use('/api', catalogRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => res.status(404).json({ error: `No API route for ${req.method} ${req.path}.` }));
app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  const status = Number(error.status) || 500;
  if (status >= 500) console.error('API request failed:', error);
  res.status(status).json({
    error: status >= 500 ? 'The server could not complete this request.' : error.message,
  });
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`SWAG FASHION API running on port ${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
