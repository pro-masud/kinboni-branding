# Reference Website Analysis — GhorerBazar (`https://ghorerbazar.com/`)

## Inspection Scope & Documented Limitation

An automated headless Chromium inspection (`playwright-cli`) of `https://ghorerbazar.com/` was attempted prior to architecture and UI design. The live site is protected by a **Cloudflare Turnstile bot-verification challenge (HTTP 403)** that blocks headless browser crawling of private pages, cart/checkout interactions, and internal backend workflows.

Accordingly, this report reflects **publicly indexed storefront information** gathered via web search and standard Bangladesh food e-commerce patterns. No inaccessible pages, hidden customer flows, or private backend systems are assumed or fabricated.

---

## Publicly Observed Storefront Structure

1. **Product Positioning & Category Architecture**:
   - Focuses on natural and traditional Bangladeshi pantry staples (Honey, Mustard Oil, Desi Ghee, Dates, Spices, Pickles, Nuts, and Seasonal Molasses).
   - Uses top-level category navigation and an "Offer Zone" / promotional collection to drive seasonal conversions (Ramadan dates, winter Khejurer Gur).
2. **Navigation & Discovery**:
   - Sticky header with brand logo, prominent search bar, category menu, cart counter, and customer account / order-tracking entry points.
   - Direct Bangladesh trust channels: visible hotline phone number, WhatsApp / Facebook ordering support, and nationwide Cash on Delivery (COD) messaging.
3. **Merchandising & Product Presentation**:
   - Weight-based variants (e.g., 500g, 1kg, combo packs) with clear BDT (`৳`) regular vs. sale pricing and savings callouts.
   - Product photography emphasizing jars, wooden spoons, and natural food textures.
4. **Checkout & Fulfillment Expectations in Bangladesh**:
   - Fast COD-first checkout requiring mobile number (`01XXXXXXXXX`), district/area selection, and transparent Inside Dhaka vs. Outside Dhaka delivery charges.
   - Self-service order tracking using Order ID and phone number.

---

## UX & Feature Audit for KINBONI (কিনবনি)

### Features Worth Implementing
- **Cash on Delivery (COD) First**: Make COD the zero-friction active payment method with clear delivery zone fees and free-delivery thresholds.
- **Weight Variant Selection on Cards & PDP**: Bangladeshi food shoppers buy by weight (`500g`, `1kg`, `2kg Combo`); surfacing clear weight options speeds up decision-making.
- **Bilingual Experience (English + বাংলা)**: Supporting both English and natural Bengali headings, labels, product names, and localized numerals (`৳১,৪৯০`) increases trust across urban and nationwide audiences.
- **Order Tracking Without Forced Login**: Guest COD shoppers expect to track orders using an Order ID (`KB-YYYYMMDD-XXXX`) and optional phone verification.

### UX Improvements Introduced in KINBONI
- **Editorial Calm Over Promotional Clutter**: Avoid flashing discount banners, cramped grids, and overlapping badges. Use generous cream whitespace (`#FAF7F2`), structured 3–4 column grids, and one dominant accent per card.
- **Real-Time Server-Side Cart & Coupon Validation**: All cart totals, coupon caps, delivery charges, and stock levels are validated server-side against PostgreSQL rather than trusted from browser state.
- **Mobile-First Single-Tap Bag & Checkout**: Sticky compact mobile header (`64px`), zero horizontal overflow at `390px`, slide-over cart drawer with inline quantity/coupon controls, and structured 4-step COD checkout.
- **Unified Full-Stack Admin Panel**: Complete catalog, variant inventory, order lifecycle, printable invoices, CSV exports, CMS banners/visibility toggles, and real-time analytics directly connected to PostgreSQL.

### Elements Intentionally Avoided
- Fake countdown timers, fabricated scarcity counters ("17 people viewing now"), and unverified purity certifications.
- Unconfigured digital payment buttons that fail at checkout (future gateways bKash, Nagad, SSLCommerz, and Cards are cleanly shown as disabled until merchant credentials are activated).
