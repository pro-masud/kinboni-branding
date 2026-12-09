# Database Schema — KINBONI (কিনবনি)

KINBONI runs on **PostgreSQL (Cloud SQL)** using **Drizzle ORM** (`src/db/schema.ts`) with **25 normalized relational tables**. All monetary values are stored in **integer BDT (`৳`)** to prevent floating-point rounding drift, and order line items store immutable snapshots of product names, variant labels, and unit prices at purchase time.

## Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
  roles ||--o{ users : assigns
  users ||--o{ refresh_tokens : holds
  users ||--o{ addresses : saves
  users ||--o{ carts : owns
  users ||--o{ wishlists : saves
  users ||--o{ orders : places
  users ||--o{ reviews : writes
  users ||--o{ activity_logs : records

  categories ||--o{ products : contains
  products ||--o{ product_variants : has
  products ||--o{ product_images : displays
  products ||--o{ reviews : receives
  products ||--o{ wishlists : bookmarked_in

  product_variants ||--o{ inventory_logs : tracks
  product_variants ||--o{ cart_items : added_to
  product_variants ||--o{ order_items : snapshotted_in

  carts ||--o{ cart_items : contains
  shipping_zones ||--o{ orders : prices
  orders ||--o{ order_items : includes
  orders ||--o{ payments : settles
```

---

## Table Inventory (25 Tables)

### Identity, Access & Customer Profiles
1. **`roles`**: RBAC definitions (`customer`, `manager`, `admin`) with JSON permission lists.
2. **`users`**: Customer & admin accounts (`email`, normalized BD `phone`, `password_hash`, `firebase_uid`, `full_name`, `role`, `is_active`, timestamps).
3. **`refresh_tokens`**: Rotated SHA-256 hashed refresh tokens with `expires_at` and `revoked_at`.
4. **`otp_codes`**: Extensible OTP verification table (ready when an SMS gateway is configured).
5. **`addresses`**: Saved Bangladesh customer addresses (`label`, `full_name`, `phone`, `district`, `area`, `full_address`, `delivery_instructions`, `is_default`).

### Catalog & Inventory
6. **`categories`**: Bilingual categories (`slug`, `name_en`, `name_bn`, `description_en`, `description_bn`, `image_url`, `sort_order`, `is_visible`). Ships with 3 visible launch categories (`Premium Dates`, `Traditional Date Molasses`, `Premium Combo Packages`) and supports unlimited future categories via `/admin`.
7. **`products`**: Bilingual catalog items (`category_id`, `slug`, `name_en`, `name_bn`, descriptions, `base_price_bdt`, `discount_price_bdt`, origin/storage/nutrition fields, `is_published`, `is_featured`, `is_best_seller`, `is_new_arrival`, `is_sample_data`, SEO metadata).
8. **`product_variants`**: Weight/package SKUs (`product_id`, `sku`, `label_en`, `label_bn`, `weight_grams`, `regular_price_bdt`, `discount_price_bdt`, `stock_quantity`, `low_stock_threshold`, `is_default`, `is_active`).
9. **`product_images`**: Ordered multi-image product gallery (`product_id`, `url`, `alt_en`, `alt_bn`, `sort_order`, `is_primary`).
10. **`inventory_logs`**: Full stock audit trail (`variant_id`, `order_id`, `actor_user_id`, `change_delta`, `previous_stock`, `new_stock`, `reason`).

### Cart, Wishlist, Promotions & Shipping
11. **`carts`**: Persistent guest (`session_token`) or signed-in (`user_id`) shopping bags with attached `coupon_code`.
12. **`cart_items`**: Cart line items linked to `cart_id`, `product_id`, `variant_id`, and `quantity`.
13. **`wishlists`**: Customer saved products (`user_id`, `product_id`, unique composite index).
14. **`shipping_zones`**: Bangladesh delivery zones (`code`, `name_en`, `name_bn`, `districts` JSON array, `charge_bdt`, `free_shipping_min_bdt`, `estimated_days_en/bn`, `is_active`).
15. **`coupons`**: Discount rules (`code`, `type` percentage/fixed, `value`, `min_order_bdt`, `max_discount_bdt`, `usage_limit`, `used_count`, `starts_at`, `expires_at`, `is_active`).

### Orders & Payments
16. **`orders`**: Core order ledger (`order_number` e.g. `KB-20261209-2557`, `user_id`, customer contact & address snapshot, `shipping_zone_id`, `subtotal_bdt`, `discount_bdt`, `delivery_charge_bdt`, `total_bdt`, `coupon_code`, `payment_method`, `payment_status`, `order_status`, `admin_notes`).
17. **`order_items`**: Immutable purchase snapshots (`order_id`, `product_id`, `variant_id`, `product_name_snapshot_en/bn`, `variant_label_snapshot`, `sku_snapshot`, `unit_price_bdt`, `quantity`, `line_total_bdt`).
18. **`payments`**: Extensible payment transactions table (`order_id`, `provider` e.g. `cod` / future `bkash`, `nagad`, `sslcommerz`, `card`, `amount_bdt`, `status`, `transaction_ref`, `metadata`).

### Content, Engagement & Operations
19. **`reviews`**: Product ratings (`1–5`), comments, `is_verified_purchase`, and admin moderation (`is_approved`).
20. **`banners`**: Hero slider and promotional banners (`placement`, bilingual headlines/subtitles/CTAs, `cta_link`, `image_url`, `sort_order`, `is_active`).
21. **`website_settings`**: Key-value JSON settings store (`site_config` for branding/CMS/policies/payment gateway flags, and `admin_credential_hash` for first-run admin setup).
22. **`contact_messages`**: Storefront Contact Us inquiries (`name`, `email`, `phone`, `subject`, `message`, `status`).
23. **`newsletter_subscribers`**: Email subscribers (`email`, `is_active`, `created_at`).
24. **`notifications`**: Live admin alerts for newly placed COD orders and low-stock events (`type`, `title`, `message`, `reference_id`, `is_read`).
25. **`activity_logs`**: Audit log of admin and system mutations (`actor_user_id`, `action`, `entity_type`, `entity_id`, `details`, `created_at`).
