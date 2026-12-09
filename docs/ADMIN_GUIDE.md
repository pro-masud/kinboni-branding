# Store Operator & Admin Guide — KINBONI (কিনবনি)

The KINBONI Admin Portal is available at **`/admin`**. Every edit made in `/admin` persists directly to PostgreSQL and updates the live storefront immediately.

---

## 1. First-Time Sign-In & Security

You have three ways to access `/admin`:

1. **First-Run Admin Setup**: On first visit to `/admin`, enter an administrator name and a strong password (minimum 8 characters). It is hashed with `bcryptjs` and saved in PostgreSQL.
2. **Environment Secret (`ADMIN_PASSWORD`)**: For production deployments, set `ADMIN_PASSWORD` in your hosting environment secrets to enforce a dedicated password without relying on first-run setup.
3. **Store Owner Google Sign-In**: Click **Sign in with Google (Store Owner)** using `kinboni.bd@gmail.com` to automatically receive full administrator privileges.

---

## 2. Managing Products, Variants & Categories

Open **Products & Stock** from the left sidebar:

- **Add / Edit Products**: Click **Add Product** (or the pencil icon on any existing sample item) to update English & Bengali titles, descriptions, category assignment, featured/best-seller/new-arrival flags, gallery images (upload JPG/PNG/WebP up to 5 MB or pick curated studio imagery), and weight variants (`500g`, `1kg`, `2kg`, etc.) with individual SKUs, regular/sale BDT prices, and stock counts.
- **Replacing Sample Data**: The initial 10 products are seeded with transparent sample BDT pricing so you can test immediately. Edit them directly or delete them and publish your final harvest catalog.
- **Expanding Categories**: Switch to the **Categories** sub-tab to add future collections (e.g., *Natural Honey / প্রাকৃতিক মধু*, *Desi Ghee / খাঁটি ঘি*, *Nuts & Seeds*) and toggle storefront visibility with one click.

---

## 3. Order Fulfillment, Invoices & CSV Export

Open **Orders** from the left sidebar:

- **Status Filtering & Search**: Filter by `Pending`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`, or `Returned`, or search by Order ID (`KB-...`) or customer mobile number.
- **Updating Orders**: Click **Details** on any order to inspect the customer's Bangladesh delivery address, ordered items, coupon savings, and COD payable amount. Update **Order Lifecycle Status**, **Payment Status** (e.g., `Paid / Collected` once COD cash is received), and **Private Admin Notes** (such as courier tracking numbers).
- **Automatic Stock Restoration**: Transitioning an order to `Cancelled` or `Returned` automatically restores stock quantities to the corresponding variants and logs an entry in `inventory_logs`.
- **Printing Invoices & Exporting**: Click **Print Invoice** inside the order modal for a clean print-formatted invoice, or click **Export CSV** in the toolbar to download order records for accounting or courier booking.

---

## 4. Homepage CMS, Coupons, Delivery Zones & Settings

- **Homepage & CMS**: Toggle individual storefront sections on or off (Hero, Categories, Featured, Best Sellers, Promo Banner, Brand Story, Testimonials, Newsletter), update the bilingual announcement bar and brand story, add/remove Hero & Promo banners, moderate customer reviews, and reply to Contact Us inquiries.
- **Coupons**: Create percentage or fixed-BDT discount codes with minimum order amounts, maximum discount caps, expiry dates, and usage limits. Sample codes `WELCOME10` and `KINBONI150` can be toggled or deleted anytime.
- **Delivery Zones**: Configure charges and free-delivery thresholds for *Inside Dhaka City*, *Dhaka Suburbs*, and *Outside Dhaka (Nationwide)*, or add custom regional zones.
- **Settings & Logs**: Update store phone/WhatsApp/email/address, toggle Dark/Light mode or audio chime alerts in the top bar, review **Activity Logs** and **Inventory Audit Logs**, and verify payment gateway status (COD active; future bKash/Nagad/SSLCommerz/Card slots ready when merchant credentials are configured).
