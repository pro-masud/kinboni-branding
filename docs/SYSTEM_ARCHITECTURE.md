# System Architecture — KINBONI (কিনবনি)

## 1. Architecture Overview & Technology Decisions

KINBONI is implemented as a cohesive, full-stack TypeScript application running a dedicated **Express REST API** backed by **PostgreSQL (Cloud SQL)** alongside a **React 19 + Vite + Tailwind CSS v4** storefront and admin dashboard.

### Why This Stack
- **Frontend (`React 19`, `TypeScript`, `Tailwind CSS v4`, `Lucide Icons`, `Recharts`)**: Matches the container runtime cleanly with fast SPA navigation (`History API`), instant bilingual (`EN / বাংলা`) state switching, responsive layouts, accessible native HTML controls, and real data visualization in `/admin`.
- **Backend (`Node.js`, `Express 4`, `TypeScript`, `Zod`, `Multer`)**: Explicit, modular REST API (`src/server/routes/storefront.ts`, `account.ts`, `admin.ts`) serving both dev (via Vite middleware on port 3000) and production (`dist/` static bundle + `/api/*` + `/sitemap.xml` + `/robots.txt`).
- **Database (`PostgreSQL` + `Drizzle ORM` + `pg`)**: Fully normalized 25-table relational schema (`src/db/schema.ts`) managed with Drizzle ORM and parameterized queries against Cloud SQL PostgreSQL. Integer BDT currency columns avoid floating-point rounding bugs; order item snapshots preserve historical pricing and labels even after catalog edits.
- **Authentication & RBAC (`bcryptjs`, `jsonwebtoken`, `Firebase Auth / Admin SDK`)**:
  - Customer registration/login using email or Bangladesh mobile number (`01XXXXXXXXX`) + bcrypt-hashed passwords, issuing short-lived JWT access tokens (kept in memory, never `localStorage`) and rotated SHA-256-hashed refresh tokens stored in PostgreSQL (`refresh_tokens`).
  - Optional Google Sign-In verified server-side via Firebase Admin SDK (`src/lib/firebase-admin.ts`), automatically promoting the configured store owner email (`kinboni.bd@gmail.com`) to `admin`.
  - First-run Admin Setup (`/api/admin/auth/setup`) allowing the store owner to claim a bcrypt-hashed admin password in PostgreSQL (overridable via `process.env.ADMIN_PASSWORD`).
- **Pure Domain Logic Separation (`src/lib/commerce.ts`)**: Pricing, discount percentages, coupon eligibility/caps, delivery zone free-shipping thresholds, Bangladesh phone normalization, localized BDT formatting, Order ID generation, and order status transition rules live in pure, unit-tested TypeScript functions shared across frontend and backend.

---

## 2. Directory Structure

```text
/
├── server.ts                          # Express app entry point, API router, SEO routes, Vite/dist serving
├── src/
│   ├── db/
│   │   ├── index.ts                   # Lazy pg.Pool + Drizzle ORM instance (SQL_* env vars)
│   │   ├── schema.ts                  # 25 normalized PostgreSQL tables
│   │   ├── drizzle.config.ts          # Drizzle Kit schema configuration
│   │   └── seed.ts                    # Idempotent sample data & settings bootstrap
│   ├── lib/
│   │   ├── commerce.ts                # Pure e-commerce pricing, coupon, phone & status logic
│   │   ├── commerce.test.ts           # Node test runner unit tests (10/10 passing)
│   │   ├── api.ts                     # Typed fetch wrapper with in-memory JWT & refresh rotation
│   │   ├── i18n.ts                    # Bilingual English/Bengali copy & status labels
│   │   ├── firebase.ts                # Client Firebase Auth initialization
│   │   └── firebase-admin.ts          # Server Firebase Admin ID token verification
│   ├── server/
│   │   ├── auth.ts                    # Password hashing, JWT signing, RBAC middleware
│   │   ├── catalogService.ts          # Aggregated product/order hydration helpers
│   │   └── routes/
│   │       ├── storefront.ts          # Public catalog, cart, coupons, COD checkout, tracking, reviews
│   │       ├── account.ts             # Auth, profile, addresses, wishlist, customer order history
│   │       └── admin.ts               # Protected Admin CRUD, analytics, uploads, CSV export, CMS
│   ├── context/StoreContext.tsx       # App routing, language, cart, wishlist, user & toast state
│   ├── components/                    # StoreHeader, StoreFooter, ProductCard, CartDrawer, QuickViewModal
│   ├── pages/                         # Home, Shop, ProductDetail, Cart, Checkout, Account, TrackOrder, InfoPages
│   ├── admin/                         # AdminAuthGate, AdminDashboard, Overview, Products, Orders, Customers/CMS, Marketing/Settings
│   └── types/ecommerce.ts             # Shared DTO contracts between backend and frontend
├── public/
│   ├── assets/aistudio/               # Uploaded brand logo asset
│   └── uploads/                       # Admin-uploaded product images (UUID filenames, size/MIME validated)
└── docs/                              # Architecture, brand, schema, API, admin, deployment & testing docs
```

---

## 3. Security & Integrity Controls

- **Server-Authoritative Checkout**: Client requests send only `shippingZoneId`, delivery details, and optional `couponCode`. The server loads active cart rows from PostgreSQL, recalculates every variant's effective price, validates stock inside a database transaction (`db.transaction`), deducts stock, records `inventory_logs`, creates immutable `order_items` snapshots, and generates the unique `KB-YYYYMMDD-XXXX` Order ID.
- **Input Validation & Parameterization**: All request payloads are validated with `zod`, and all database access uses Drizzle ORM parameterized queries.
- **Upload Safety**: Admin image uploads (`/api/admin/upload`) enforce strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`), 5 MB size cap, randomized filenames, and strict confinement inside `public/uploads`.
- **Token Security**: JWT access tokens live strictly in JavaScript memory (`src/lib/api.ts`), refresh tokens are stored in `HttpOnly`, `SameSite=Lax` cookies and SHA-256 hashed in PostgreSQL, and admin mutations require verified `admin` or `manager` role middleware (`requireAdmin`).
- **Rate Limiting**: Dedicated in-memory sliding-window rate limiters protect auth, order checkout, and order tracking endpoints.
