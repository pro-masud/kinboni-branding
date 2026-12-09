# KINBONI (কিনবনি) — Full-Stack E-Commerce Platform

**KINBONI (কিনবনি)** is a bilingual (English / বাংলা) full-stack e-commerce platform built for Bangladesh's traditional heritage food market, launching with **Premium Dates (প্রিমিয়াম খেজুর)**, **Traditional Date Molasses (খেজুরের গুড়)**, and **Premium Combo Packages** in **BDT (৳)** with **Cash on Delivery (COD)** as the active payment method.

## Key Capabilities

- **Bilingual Storefront (EN / বাংলা)**: Instant language switcher, localized BDT (৳) formatting (`৳1,490` / `৳১,৪৯০`), responsive navigation, live search, category/price/stock/sort filters, product detail pages with image gallery zoom, weight variants, customer reviews, quick view, wishlist, and slide-over shopping bag.
- **Bangladesh COD Checkout & Order Tracking**: 4-step structured checkout with Bangladesh 64-district selector, automatic delivery zone pricing (Inside Dhaka, Dhaka Suburbs, Outside Dhaka) with free-delivery thresholds, server-side coupon & inventory validation, generated Order IDs (`KB-YYYYMMDD-XXXX`), printable order receipts, and live order tracking at `/track-order`.
- **Extensible Payment Architecture**: Cash on Delivery (COD) is active by default; bKash, Nagad, SSLCommerz, and Card gateways are structurally modeled in the database and settings UI and intentionally disabled until real merchant credentials are configured.
- **Customer Accounts**: Phone/Email + password registration with rotated JWT refresh tokens and optional Google Sign-In, saved Bangladesh delivery addresses, wishlist, and order history.
- **Complete Admin Dashboard (`/admin`)**: Real PostgreSQL KPIs and 7-day Recharts analytics, Products/Variants/Image Upload + Categories CRUD (ready to add Honey, Desi Ghee, Nuts, etc.), Orders lifecycle management with printable invoices & CSV export, Customers directory, Homepage/Banners/Reviews/Messages CMS, Coupons, Delivery Zones, Settings, Activity & Inventory Logs, Dark/Light mode, and live order notifications with toggleable audio chimes.

## Quick Start

1. Configure environment variables based on `.env.example` (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `JWT_SECRET`, and optionally `ADMIN_PASSWORD`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the full-stack server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```
4. Run tests and production build:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Admin Access

- Visit `/admin`.
- On first launch, complete the **First-Run Admin Setup** to create a bcrypt-hashed admin password stored in PostgreSQL, set the `ADMIN_PASSWORD` environment secret, or sign in with Google using the store owner account (`kinboni.bd@gmail.com`).

## Documentation Index

- [`docs/REFERENCE_ANALYSIS.md`](docs/REFERENCE_ANALYSIS.md) — Reference website research, limitations, and UX audit.
- [`docs/BRAND_GUIDELINES.md`](docs/BRAND_GUIDELINES.md) — KINBONI visual identity, logo usage, palette, and bilingual typography.
- [`docs/SYSTEM_ARCHITECTURE.md`](docs/SYSTEM_ARCHITECTURE.md) — Stack choices, module separation, security, and scalability.
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — 25-table PostgreSQL relational schema and ER diagram.
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — Storefront, Account, and Admin REST API reference.
- [`docs/ADMIN_GUIDE.md`](docs/ADMIN_GUIDE.md) — Store operator manual for `/admin`.
- [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) — Docker, Cloud Run/Node deployment, SSL, backups, and CI/CD.
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) — Unit tests, PostgreSQL checks, and browser E2E verification results.
