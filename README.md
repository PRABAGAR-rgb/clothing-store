# SWAG FASHION local development

## Stack and folder structure

- **`frontend/`**: React 19, TypeScript, Vite storefront and admin console (`frontend/src`, `frontend/public`, `frontend/index.html`, `frontend/vite.config.ts`).
- **`backend/`**: Express 5 REST API, MySQL connection pool, schema migrations (`backend/migrations`), seed script (`backend/seed.js`), and local image storage adapter (`backend/storage`).

Browser requests go to `/api` (proxied in dev to `http://localhost:3001`); only the backend API connects to MySQL. Admin/customer sessions use HttpOnly, SameSite cookies backed by hashed tokens in MySQL. Uploaded images are stored under `uploads/`, with their URLs and metadata stored in MySQL.

## Requirements

- Node.js 20 or newer and npm
- MySQL 8.0 or newer

## Create the database and least-privilege users

In a MySQL client, create a database and separate runtime/migration users. Replace the example
passwords with unique local values:

```sql
CREATE DATABASE swag_fashion
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE USER 'swag_app'@'127.0.0.1' IDENTIFIED BY 'replace-with-runtime-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON swag_fashion.* TO 'swag_app'@'127.0.0.1';

CREATE USER 'swag_migrator'@'127.0.0.1' IDENTIFIED BY 'replace-with-migration-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON swag_fashion.* TO 'swag_migrator'@'127.0.0.1';
```

The runtime account has only data access; schema migration privileges are kept on a separate
account. Do not use a MySQL root account for the app.

## Configure and start

From PowerShell in the project directory:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set the MySQL host/port, both database users and passwords, a random
`SESSION_SECRET` of at least 32 characters, and a private `SEED_ADMIN_PASSWORD`. Keep `.env`
local; it is ignored by Git. The example file contains placeholders only.

Install dependencies and apply the versioned schema migrations:

```powershell
npm.cmd install
npm.cmd run db:migrate
npm.cmd run db:seed
```

The seed command is development-only. It imports the existing catalog fixtures and inserts demo
products, variants, inventory, collections, offers, and the admin account configured in `.env`.
It does not run when `NODE_ENV=production`.

Run the backend and frontend from the root folder (or inside `backend/` and `frontend/` directly):

```powershell
# Terminal 1 — Backend API (or: cd backend; npm.cmd run dev)
npm.cmd run dev:api
```

```powershell
# Terminal 2 — Frontend Vite UI (or: cd frontend; npm.cmd run dev)
npm.cmd run dev
```

cd "d:\clothing store\backend"
npm.cmd run dev

cd "d:\clothing store\frontend"
npm.cmd run dev

cd "d:\clothing store"
npm.cmd run dev:api

cd "d:\clothing store"
npm.cmd run dev


Open `http://localhost:5173` (or `http://localhost:5173/admin` for the Admin Dashboard). The Vite dev server proxies `/api` and `/uploads` requests to `http://localhost:3001`. Sign in to `/admin` using `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` configured in `.env`.

For a production frontend build, run `npm.cmd run build`. The production API should be started
with `npm.cmd run start:api` after configuring production environment variables and running
migrations with the separate migration account.

## External services and development limits

- **Payments:** No payment provider is integrated. When `ALLOW_MOCK_CHECKOUT=true` in
  development, checkout stores a development order, validates price/discount/stock on the
  server, and decrements inventory transactionally. UPI and net-banking orders are explicitly
  unpaid mocks; no card data is collected or stored. Production checkout returns unavailable
  until a provider integration is implemented and configured.
- **Images:** `IMAGE_STORAGE_PROVIDER=local` stores uploads under `uploads/`, outside MySQL.
  The directory is ignored by Git. For deployment, provide durable storage and implement a
  compatible adapter in `backend/storage/`; the database stores only the image URL and metadata.
- **Admin bootstrap:** Seeding requires a private `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
  The password must be 12-128 characters and is hashed before it is stored. Rerunning the seed
  updates the password for that existing admin account; it refuses to promote an existing customer
  account. Registration creates customer accounts only.
