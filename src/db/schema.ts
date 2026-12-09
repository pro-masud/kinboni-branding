import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Roles
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), // 'customer' | 'admin' | 'manager'
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Users (supports Firebase Google Sign-In UID + phone/email credentials)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    roleId: integer('role_id').references(() => roles.id),
    role: text('role').notNull().default('customer'), // 'customer' | 'admin' | 'manager'
    fullName: text('full_name').notNull().default(''),
    phone: text('phone').unique(),
    email: text('email').unique(),
    passwordHash: text('password_hash'),
    preferredLang: text('preferred_lang').notNull().default('en'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_users_role').on(table.role),
    index('idx_users_phone').on(table.phone),
  ]
);

// 3. Refresh Tokens
export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_refresh_tokens_user').on(table.userId)]
);

// 4. OTP Codes (OTP-ready architecture for future Bangladesh SMS gateway)
export const otpCodes = pgTable(
  'otp_codes',
  {
    id: serial('id').primaryKey(),
    phone: text('phone').notNull(),
    codeHash: text('code_hash').notNull(),
    purpose: text('purpose').notNull().default('login'), // 'login' | 'password_reset' | 'verify_phone'
    expiresAt: timestamp('expires_at').notNull(),
    usedAt: timestamp('used_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_otp_phone').on(table.phone)]
);

// 5. Customer Addresses
export const addresses = pgTable(
  'addresses',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull().default('Home'),
    fullName: text('full_name').notNull(),
    phone: text('phone').notNull(),
    district: text('district').notNull(),
    area: text('area').notNull(),
    fullAddress: text('full_address').notNull(),
    deliveryInstructions: text('delivery_instructions'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_addresses_user').on(table.userId)]
);

// 6. Categories (extensible for future Honey, Nuts, Mustard Oil, Desi Ghee)
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    nameEn: text('name_en').notNull(),
    nameBn: text('name_bn').notNull(),
    slug: text('slug').notNull().unique(),
    descriptionEn: text('description_en'),
    descriptionBn: text('description_bn'),
    imageUrl: text('image_url'),
    isVisible: boolean('is_visible').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_categories_visible_sort').on(table.isVisible, table.sortOrder)]
);

// 7. Products
export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
    nameEn: text('name_en').notNull(),
    nameBn: text('name_bn').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescEn: text('short_desc_en').notNull(),
    shortDescBn: text('short_desc_bn').notNull(),
    descriptionEn: text('description_en').notNull(),
    descriptionBn: text('description_bn').notNull(),
    basePriceBdt: integer('base_price_bdt').notNull(),
    discountPriceBdt: integer('discount_price_bdt'),
    originInfoEn: text('origin_info_en'),
    originInfoBn: text('origin_info_bn'),
    storageInfoEn: text('storage_info_en'),
    storageInfoBn: text('storage_info_bn'),
    specificationsJson: text('specifications_json').notNull().default('[]'),
    isPublished: boolean('is_published').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    isBestSeller: boolean('is_best_seller').notNull().default(false),
    isNewArrival: boolean('is_new_arrival').notNull().default(false),
    isSampleData: boolean('is_sample_data').notNull().default(true),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_products_category').on(table.categoryId),
    index('idx_products_published').on(table.isPublished),
  ]
);

// 8. Product Variants (weight/package variants + variant-level pricing & inventory)
export const productVariants = pgTable(
  'product_variants',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull().unique(),
    labelEn: text('label_en').notNull(),
    labelBn: text('label_bn').notNull(),
    weightGrams: integer('weight_grams').notNull().default(500),
    regularPriceBdt: integer('regular_price_bdt').notNull(),
    discountPriceBdt: integer('discount_price_bdt'),
    stockQuantity: integer('stock_quantity').notNull().default(0),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(10),
    isDefault: boolean('is_default').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_variants_product').on(table.productId)]
);

// 9. Product Images
export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    altEn: text('alt_en').notNull().default(''),
    altBn: text('alt_bn').notNull().default(''),
    isPrimary: boolean('is_primary').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_images_product').on(table.productId)]
);

// 10. Inventory Logs (atomic stock history audit trail)
export const inventoryLogs = pgTable(
  'inventory_logs',
  {
    id: serial('id').primaryKey(),
    variantId: integer('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    changeAmount: integer('change_amount').notNull(),
    previousStock: integer('previous_stock').notNull(),
    newStock: integer('new_stock').notNull(),
    reason: text('reason').notNull(), // 'order_placed' | 'order_cancelled' | 'admin_adjustment' | 'initial_seed'
    referenceId: text('reference_id'),
    actorUserId: integer('actor_user_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_inventory_variant').on(table.variantId)]
);

// 11. Carts (supports both guest sessionId and logged-in userId)
export const carts = pgTable(
  'carts',
  {
    id: serial('id').primaryKey(),
    sessionId: text('session_id').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    couponCode: text('coupon_code'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_carts_user').on(table.userId)]
);

// 12. Cart Items
export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    cartId: integer('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: integer('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idx_cart_items_unique').on(table.cartId, table.variantId),
  ]
);

// 13. Wishlists
export const wishlists = pgTable(
  'wishlists',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('idx_wishlist_unique').on(table.userId, table.productId)]
);

// 14. Shipping Zones
export const shippingZones = pgTable('shipping_zones', {
  id: serial('id').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  code: text('code').notNull().unique(), // 'inside_dhaka' | 'dhaka_suburbs' | 'outside_dhaka'
  districtsJson: text('districts_json').notNull().default('[]'),
  chargeBdt: integer('charge_bdt').notNull(),
  freeShippingMinBdt: integer('free_shipping_min_bdt'),
  estimatedDaysEn: text('estimated_days_en').notNull(),
  estimatedDaysBn: text('estimated_days_bn').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 15. Coupons
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  descriptionEn: text('description_en'),
  descriptionBn: text('description_bn'),
  discountType: text('discount_type').notNull(), // 'percentage' | 'fixed'
  discountValue: integer('discount_value').notNull(),
  maxDiscountBdt: integer('max_discount_bdt'),
  minOrderBdt: integer('min_order_bdt').notNull().default(0),
  usageLimit: integer('usage_limit'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. Orders
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerEmail: text('customer_email'),
    district: text('district').notNull(),
    area: text('area').notNull(),
    fullAddress: text('full_address').notNull(),
    deliveryInstructions: text('delivery_instructions'),
    shippingZoneId: integer('shipping_zone_id').references(() => shippingZones.id),
    shippingZoneName: text('shipping_zone_name').notNull(),
    subtotalBdt: integer('subtotal_bdt').notNull(),
    deliveryChargeBdt: integer('delivery_charge_bdt').notNull(),
    discountBdt: integer('discount_bdt').notNull().default(0),
    couponCode: text('coupon_code'),
    totalBdt: integer('total_bdt').notNull(),
    paymentMethod: text('payment_method').notNull().default('cod'),
    paymentStatus: text('payment_status').notNull().default('unpaid'), // 'unpaid' | 'paid' | 'refunded'
    orderStatus: text('order_status').notNull().default('pending'), // 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned'
    adminNotes: text('admin_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_orders_status').on(table.orderStatus),
    index('idx_orders_phone').on(table.customerPhone),
    index('idx_orders_created').on(table.createdAt),
  ]
);

// 17. Order Items (immutable price & product snapshots)
export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    variantId: integer('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    productNameSnapshotEn: text('product_name_snapshot_en').notNull(),
    productNameSnapshotBn: text('product_name_snapshot_bn').notNull(),
    variantLabelSnapshot: text('variant_label_snapshot').notNull(),
    imageSnapshot: text('image_snapshot'),
    unitPriceBdt: integer('unit_price_bdt').notNull(),
    regularPriceBdt: integer('regular_price_bdt').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalBdt: integer('line_total_bdt').notNull(),
  },
  (table) => [index('idx_order_items_order').on(table.orderId)]
);

// 18. Payments (COD active; bKash, Nagad, SSLCommerz, Card extensible)
export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull().default('cod'), // 'cod' | 'bkash' | 'nagad' | 'sslcommerz' | 'card'
    amountBdt: integer('amount_bdt').notNull(),
    status: text('status').notNull().default('pending'), // 'pending' | 'collected' | 'failed' | 'refunded'
    transactionRef: text('transaction_ref'),
    gatewayPayloadJson: text('gateway_payload_json'),
    paidAt: timestamp('paid_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_payments_order').on(table.orderId)]
);

// 19. Reviews
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull(),
    authorLocation: text('author_location'),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
    isApproved: boolean('is_approved').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_reviews_product').on(table.productId)]
);

// 20. Banners (Hero & Promo banners managed by Admin)
export const banners = pgTable('banners', {
  id: serial('id').primaryKey(),
  placement: text('placement').notNull().default('hero'), // 'hero' | 'promo'
  titleEn: text('title_en').notNull(),
  titleBn: text('title_bn').notNull(),
  subtitleEn: text('subtitle_en'),
  subtitleBn: text('subtitle_bn'),
  ctaLabelEn: text('cta_label_en'),
  ctaLabelBn: text('cta_label_bn'),
  ctaLink: text('cta_link').notNull().default('/shop'),
  imageUrl: text('image_url').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 21. Website Settings (key-value JSON store for business settings, CMS content, policies, FAQs)
export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  valueJson: text('value_json').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 22. Contact Messages
export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'replied' | 'archived'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 23. Newsletter Subscribers
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 24. Notifications (Admin new-order alerts & low-stock alerts)
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    type: text('type').notNull(), // 'new_order' | 'low_stock' | 'contact_message'
    title: text('title').notNull(),
    message: text('message').notNull(),
    link: text('link'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_read').on(table.isRead)]
);

// 25. Activity Logs (Admin audit trail)
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id'),
    actorName: text('actor_name').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    detailsJson: text('details_json'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_activity_created').on(table.createdAt)]
);

// Drizzle Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  variants: many(productVariants),
  images: many(productImages),
  reviews: many(reviews),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
  payments: many(payments),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
}));
