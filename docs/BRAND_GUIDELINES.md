# KINBONI (কিনবনি) — Brand Guidelines

## 1. Brand Positioning & Personality

**KINBONI (কিনবনি)** bridges Bangladeshi culinary heritage with calm, modern e-commerce reliability.

- **Core Values**: Authentic sourcing, honest pricing, traditional craftsmanship (winter date palm molasses, select dates, curated household combos), and respectful customer service.
- **Voice & Tone**: Warm, transparent, understated, and culturally grounded in both English and Bengali. Never aggressive, cluttered, or marketplace-noisy.

---

## 2. Logo & Wordmark System

- **Primary Emblem**: `/assets/aistudio/logo_2b84a276.jpg` — deep heritage forest green (`#1A3623`) square emblem featuring the intertwined cream (`#FAF7F2`) and heritage bronze-gold (`#B47B2B`) `KB` monogram, `KINBONI` serif wordmark, and `PURE & NATURAL` subtitle.
- **Bilingual Pairing**:
  - English Wordmark: `KINBONI` (Fraunces SemiBold, tight tracking)
  - Bengali Wordmark: `কিনবনি` (Noto Serif Bengali SemiBold)
- **Clear Space & Framing**: Render with rounded corners (`rounded-md` in header, `rounded-xl` in auth/receipt headers) and subtle border contrast (`border-[#1A3623]/20`). Never stretch or apply drop-shadow glow effects.

---

## 3. Color System & Design Tokens

| Token Name | Hex | Role |
| :--- | :--- | :--- |
| **Heritage Forest** | `#1A3623` | Primary brand surface (logo ground, hero stage, primary CTAs, active nav states) |
| **Deep Forest Hover** | `#13281A` | Primary CTA hover and announcement divider |
| **Warm Cream** | `#FAF7F2` | Primary storefront canvas background |
| **Soft Beige** | `#F2ECE1` | Secondary panels, image placeholders, subtle hover surfaces |
| **Warm Sand Border** | `#E5DDD0` | Crisp 1px structural borders and card hairlines |
| **Deep Brown Ink** | `#2A2118` | Primary headings and body copy (`>12:1` contrast on `#FAF7F2`) |
| **Natural Brown** | `#635647` | Secondary descriptions, metadata, muted labels (`>5.5:1` contrast on `#FAF7F2`) |
| **Heritage Amber** | `#B47B2B` | Secondary editorial accents, hero highlight CTA, star ratings, discount emphasis |
| **Olive Accent** | `#737653` | Organic secondary accents and natural category tags |
| **Pure White** | `#FFFFFF` | Elevated product cards, checkout containers, modal dialogs |

- **Admin Dashboard Surface Palette**: Neutral high-clarity SaaS light (`neutral-50` / `white`) and dark (`neutral-950` / `neutral-900`) theme anchored by Heritage Forest `#1A3623` active indicators, Emerald `#2E7D4F` revenue charts, and Amber `#B47B2B` order volume bars.

---

## 4. Bilingual Typography System

| Role | English Font | Bengali Font | Usage |
| :--- | :--- | :--- | :--- |
| **Display & Headings** | `Fraunces` (600, 700) | `Noto Serif Bengali` (600, 700) | Hero headlines, section headers, product titles, brand wordmark |
| **UI & Body Copy** | `DM Sans` (400, 500, 600) | `Noto Sans Bengali` (400, 500, 600) | Navigation, descriptions, forms, checkout, tables |
| **Numeric & Identifiers** | `JetBrains Mono` (`tabular-nums`) | `JetBrains Mono` + localized numerals | Prices (`৳1,490`), SKUs, Order IDs (`KB-20261209-XXXX`), KPI counters |

---

## 5. Component & Imagery Guidelines

- **Buttons**:
  - Primary Storefront Action: Solid `#1A3623` background, `#FAF7F2` text, `rounded-lg`, `font-medium`.
  - Hero Highlight Action: Solid `#B47B2B` on `#1A3623` dark surface for clear contrast and single primary focal point.
  - Secondary / Outline: `1px` `#E5DDD0` border, `#2A2118` text, soft `#F2ECE1` hover fill.
- **Product Cards**:
  - Clean `4:3` editorial studio photography (`object-cover`), subtle hover scale, max one restrained badge, product title, default weight variant, bold BDT (`৳`) price with optional struck-through regular price, and single direct **Add to Bag** CTA.
- **Photography Direction**:
  - Warm natural morning sunlight, brass bowls, clay *hari* pots, glass jars, woven linen, and warm travertine/wood textures—never harsh white cutouts or synthetic stock collages.
