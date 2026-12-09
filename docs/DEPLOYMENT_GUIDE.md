# Deployment Guide — KINBONI (কিনবনি)

## 1. Required Environment Variables

Create a `.env` file (or configure Cloud Run / container secrets) based on `.env.example`:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No (default `3000`) | HTTP port served by Express (`server.ts`) |
| `NODE_ENV` | Yes (`production`) | Switches Express from Vite dev middleware to compiled `dist/` assets |
| `APP_URL` | Recommended | Public HTTPS origin used in `/sitemap.xml` and `/robots.txt` |
| `SQL_HOST` | Yes | PostgreSQL / Cloud SQL host or Unix socket path |
| `SQL_PORT` | No (`5432`) | PostgreSQL port |
| `SQL_USER` | Yes | PostgreSQL username |
| `SQL_PASSWORD` | Yes | PostgreSQL password |
| `SQL_DB_NAME` | Yes | PostgreSQL database name |
| `JWT_SECRET` | Yes (Production) | High-entropy random secret (min 32 chars) for signing access tokens |
| `ADMIN_PASSWORD` | Recommended | Dedicated strong admin password secret for `/admin` |
| `STORE_OWNER_EMAIL` | Optional | Google account email auto-promoted to `admin` (defaults to `kinboni.bd@gmail.com`) |

---

## 2. Production Build & Node Deployment

```bash
# 1. Install dependencies
npm ci

# 2. Verify TypeScript & pure commerce unit tests
npm run lint
npm test

# 3. Build Vite production frontend bundle into dist/
npm run build

# 4. Start production server (serves dist/ + /api/* on PORT 3000)
NODE_ENV=production npx tsx server.ts
```

> Note: Database schema changes are defined in `src/db/schema.ts` and applied via Drizzle Kit (`npx drizzle-kit push --config=src/db/drizzle.config.ts`) or Cloud SQL schema sync. Initial seed data runs idempotently on first request.

---

## 3. Docker Container Deployment

A multi-stage `Dockerfile` and `.dockerignore` are included in the repository root:

```bash
# Build container image
docker build -t kinboni-ecommerce:latest .

# Run container (pass production secrets via env-file or secret manager)
docker run -d \
  --name kinboni \
  -p 3000:3000 \
  --env-file .env.production \
  -v kinboni_uploads:/app/public/uploads \
  kinboni-ecommerce:latest
```

The container runs as the non-root `node` user and exposes a Docker `HEALTHCHECK` against `GET /api/health`.

---

## 4. Production Hardening Checklist

- **HTTPS / SSL**: Terminate TLS via Cloud Run managed certificates, Cloudflare, or Nginx + Let's Encrypt in front of port `3000`. Express enables `trust proxy` and sets `Secure` on `HttpOnly` refresh cookies when `NODE_ENV=production`.
- **Media Storage**: Mount a persistent volume on `/app/public/uploads` (or swap the upload adapter in `/api/admin/upload` to Google Cloud Storage / Cloudinary for multi-instance horizontal scaling).
- **Database Backups**: Enable automated daily point-in-time recovery (PITR) snapshots on your Cloud SQL PostgreSQL instance.
- **CI/CD**: `.github/workflows/ci.yml` automatically runs `npm run lint`, `npm test`, and `npm run build` on every push and pull request to `main`.
