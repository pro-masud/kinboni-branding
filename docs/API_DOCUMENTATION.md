# API Documentation — KINBONI (কিনবনি)

All endpoints are served under `/api/*` by `server.ts` on port `3000`. Request and response payloads use JSON (`application/json`), except image upload (`multipart/form-data`) and CSV export (`text/csv`).

- **Authentication Header**: `Authorization: Bearer <accessToken>` (short-lived JWT stored in client memory)
- **Session Cookies**: `kinboni_cart_sid` (`HttpOnly` guest cart identifier) and `kinboni_refresh` (`HttpOnly`, `SameSite=Lax` rotated refresh token)

---

## 1. Health & SEO Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check (`{ ok: true, service: "kinboni-api" }`) |
| `GET` | `/robots.txt` | Crawler directives (allows storefront, disallows `/admin` and `/api/`) |
| `GET` | `/sitemap.xml` | Dynamic XML sitemap including published categories and product URLs |

---

## 2. Public Storefront API (`src/server/routes/storefront.ts`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/storefront/bootstrap` | Loads visible categories, featured/best-seller/new products, active banners, shipping zones, and public site settings |
| `GET` | `/api/products` | Filterable catalog query (`category`, `search`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`) |
| `GET` | `/api/products/:slug` | Single product detail with variants, gallery images, approved reviews, and related products |
| `GET` | `/api/cart` | Hydrated active shopping cart with server-validated subtotal & coupon discount |
| `POST` | `/api/cart/items` | Add `{ productId, variantId, quantity }` to bag (validates active stock) |
| `PATCH` | `/api/cart/items/:id` | Update item `{ quantity }` or swap `{ variantId }` |
| `DELETE` | `/api/cart/items/:id` | Remove item from bag |
| `POST` | `/api/cart/coupon` | Validate and attach `{ code }` coupon against active cart subtotal |
| `DELETE` | `/api/cart/coupon` | Remove applied coupon from active cart |
| `POST` | `/api/orders` | Create Cash on Delivery (COD) order inside PostgreSQL transaction; deducts stock, logs inventory, generates `KB-YYYYMMDD-XXXX`, clears cart |
| `GET` | `/api/orders/track` | Lookup live order status by `?orderNumber=KB-...&phone=017...` |
| `POST` | `/api/products/:id/reviews` | Submit customer product rating & comment |
| `POST` | `/api/contact` | Submit Contact Us message to PostgreSQL `contact_messages` |
| `POST` | `/api/newsletter` | Subscribe email address to `newsletter_subscribers` |

---

## 3. Authentication & Customer Account API (`src/server/routes/account.ts`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register customer with `fullName`, `phone`/`email`, and `password` (bcrypt) |
| `POST` | `/api/auth/login` | Public | Sign in with email or Bangladesh phone + password |
| `POST` | `/api/auth/google` | Public | Exchange verified Firebase Google ID token for KINBONI session (auto-promotes owner email) |
| `POST` | `/api/auth/refresh` | Cookie/Body | Rotate refresh token and issue new short-lived access token |
| `POST` | `/api/auth/logout` | Cookie/Token | Revoke refresh token and clear auth cookie |
| `GET` | `/api/auth/me` | Bearer | Retrieve authenticated user profile |
| `PATCH` | `/api/account/profile` | Bearer | Update customer full name, phone, or email |
| `GET` / `POST` / `DELETE` | `/api/account/addresses` (`/:id`) | Bearer | Manage saved Bangladesh delivery addresses |
| `GET` / `POST` / `DELETE` | `/api/account/wishlist` (`/:productId`) | Bearer | View, add, or remove wishlist items |
| `GET` | `/api/account/orders` | Bearer | View customer's personal order history |

---

## 4. Admin Portal API (`src/server/routes/admin.ts`)

All endpoints below (except `/api/admin/auth/*`) require `requireAdmin` (`admin` or `manager` role).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/auth/status` | Check whether first-run setup is required or `ADMIN_PASSWORD` is configured |
| `POST` | `/api/admin/auth/setup` | First-run administrator password creation (stored bcrypt-hashed in PostgreSQL) |
| `POST` | `/api/admin/auth/login` | Admin password sign-in (checks `ADMIN_PASSWORD` env var or stored hash) |
| `GET` | `/api/admin/analytics` | Real PostgreSQL KPIs, 7-day revenue/order trends, best-sellers, low-stock variants, recent orders, and notifications |
| `PATCH` | `/api/admin/notifications/read-all` | Mark all admin notifications as read |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/products` (`/:id`) | Complete product + variant + image gallery CRUD with inventory audit logs |
| `POST` | `/api/admin/upload` | Validated image upload (`jpeg/png/webp`, max 5 MB) to `/uploads/*` |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/categories` (`/:id`) | Create, edit, reorder, show/hide, or delete categories |
| `GET` / `PATCH` | `/api/admin/orders` (`/:id`) | Filter/search orders, transition order/payment statuses, restock on cancellation/return, save admin notes |
| `GET` | `/api/admin/orders/export/csv` | Download UTF-8 CSV export of orders |
| `GET` | `/api/admin/customers` | Customer directory combining registered accounts and guest COD shoppers with spend totals |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/banners` (`/:id`) | Manage hero slider and promotional banners |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/coupons` (`/:id`) | Create, toggle, or delete promotional coupon codes |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/shipping-zones` (`/:id`) | Manage Bangladesh delivery zones, rates, and free-shipping thresholds |
| `GET` / `PATCH` / `DELETE` | `/api/admin/reviews` (`/:id`) | Approve, hide, or delete product reviews |
| `GET` / `PATCH` | `/api/admin/messages` (`/:id`) | View customer contact inquiries and mark as replied |
| `GET` / `PUT` | `/api/admin/settings` | Read and update store branding, bilingual announcement bar, CMS visibility, contact details, policies, and payment gateway toggles |
| `GET` | `/api/admin/logs` | View recent `activity_logs` and `inventory_logs` |
