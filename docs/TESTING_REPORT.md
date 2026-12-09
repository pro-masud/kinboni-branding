# Testing & Verification Report — KINBONI (কিনবনি)

All verification results documented below reflect real executions against the running full-stack server (`http://localhost:3000`) and live Cloud SQL PostgreSQL database (`ai-studio-e2fa02af`).

---

## 1. Automated Unit Tests (`src/lib/commerce.test.ts`)

Executed via `npx --yes tsx --test src/lib/commerce.test.ts`: **10 / 10 passed (0 failed)**.

| # | Test Case | Result |
| :--- | :--- | :--- |
| 1 | Effective price uses valid discount price and ignores invalid ones | PASS |
| 2 | Discount percentage computes rounded savings | PASS |
| 3 | Subtotal sums variant discount prices multiplied by quantity | PASS |
| 4 | Coupon evaluation enforces min order, percentage cap, expiry, and usage limit | PASS |
| 5 | Delivery charge respects free shipping thresholds | PASS |
| 6 | Full order totals combine subtotal, coupon discount, and zone delivery | PASS |
| 7 | Bangladesh phone normalization handles local (`017...`) and international (`+880...`) formats | PASS |
| 8 | BDT formatting localizes digits for English (`৳1,490`) and Bangla (`৳১,৪৯০`) | PASS |
| 9 | Order number generator produces deterministic `KB-YYYYMMDD-XXXX` format | PASS |
| 10 | Order status transitions follow valid lifecycle rules | PASS |

---

## 2. Database & API Verification

- **PostgreSQL Schema Sync**: All **25 normalized tables** applied cleanly via Drizzle ORM and verified via live `information_schema.columns` inspection.
- **HTTP Endpoints Verified**:
  - `GET /api/health` -> `200 OK` (`{"ok":true,"service":"kinboni-api"}`)
  - `GET /api/storefront/bootstrap` -> `200 OK` (`3` visible categories, `10` products, `3` banners, `3` shipping zones)
  - `GET /robots.txt` & `GET /sitemap.xml` -> `200 OK` with valid dynamic XML URLs
  - `GET /api/cart`, `POST /api/cart/items`, `POST /api/cart/coupon`, `POST /api/orders`, `GET /api/orders/track` -> `200/201 OK`
  - Admin endpoints (`/api/admin/auth/setup`, `/login`, `/analytics`, `/products`, `/orders/:id`) -> `200/201 OK`

---

## 3. End-to-End Real Browser Verification (Headless Chromium via `playwright-cli`)

### Round 1 — Full Customer & Admin Journeys + Visual Audit
- **Desktop (`1440×900`)**:
  - Verified homepage render with KINBONI logo, bespoke heritage photography, 3 categories, product grids, and instant **EN / বাংলা** toggle.
  - Searched `"Ajwa"` via header search -> opened `/product/select-ajwa-dates` -> selected `1kg Family Box` -> clicked **Add to Bag** -> applied `WELCOME10` coupon (`-৳149`) -> completed Bangladesh COD Checkout (`Dhaka`, `Dhanmondi`, `01712345678`) -> generated Order ID `KB-20261209-2557` (`৳1,401` COD) -> verified order on `/track-order` and in live PostgreSQL `orders` table.
  - Opened `/admin` -> completed First-Run Admin Setup -> verified live PostgreSQL KPIs and Recharts graphs -> created and published `"E2E Verified Sundarban Gur"` -> deleted test product cleanly -> verified Admin Dark Mode.
- **Defects Identified in Round 1 & Fixed**:
  1. Mobile (`390×844`) header `Bag` button sat tight against the right edge -> refined mobile spacing and icon-compact Bag pill on `<640px`.
  2. Order ID on checkout receipt wrapped across two lines and Bag badge updated after render -> added `whitespace-nowrap shrink-0` and awaited `refreshCart()` prior to showing receipt.
  3. Dark mode 7-Day Revenue Trend curve had low contrast and delayed initial animation -> updated stroke to high-contrast emerald (`#2E7D4F`) and disabled initial draw delay (`isAnimationActive={false}`).
  4. Added preset banner image selector to Admin CMS banner form.

### Round 2 — Post-Fix Re-Verification
- Re-ran COD checkout (`Traditional Jhola Gur` -> Order `KB-20261209-4280`): verified single-line Order ID and immediate `Bag 0` badge reset.
- Verified Admin Dark Mode charts rendered crisply with zero console errors.
- Confirmed `KB-20261209-2557` transitioned from `pending` -> `confirmed` via Admin Orders modal and verified `order_status = 'confirmed'` directly in PostgreSQL.
- Re-checked Mobile (`390×844`): confirmed `0px` horizontal overflow (`scrollWidth === innerWidth`) and clean right-edge spacing on the header Bag button.
- Synthetic E2E test orders and temporary setup hash were cleaned from PostgreSQL afterward so the store starts fresh with First-Run Admin Setup ready for the owner.

---

## 4. Static Verification & Dependency Audit

- **TypeScript (`npm run lint`)**: Passed with 0 errors.
- **Production Bundle (`npm run build`)**: Passed cleanly.
- **Dependency Audit (`bun audit`)**: Reported only upstream transitive advisories in `firebase`/`firebase-admin` (`@grpc/grpc-js`) and dev-only `esbuild` (`drizzle-kit`/`tsx`/`vite`); no hardcoded secrets, raw SQL injection vectors, or unauthenticated admin routes exist in application code.
