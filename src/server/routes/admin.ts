import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { Router } from 'express';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  activityLogs,
  addresses,
  banners,
  categories,
  contactMessages,
  coupons,
  inventoryLogs,
  notifications,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariants,
  reviews,
  shippingZones,
  users,
  websiteSettings,
} from '../../db/schema.ts';
import { ensureSeeded, getSiteSettings } from '../../db/seed.ts';
import { canTransitionOrderStatus, slugify } from '../../lib/commerce.ts';
import {
  claimFirstRunAdminPassword,
  getAdminAuthStatus,
  getOrCreatePrimaryAdminUser,
  issueRefreshToken,
  rateLimit,
  requireAdmin,
  signAccessToken,
  verifyAdminPasscode,
  type AuthRequest,
} from '../auth.ts';
import {
  listBanners,
  listCategories,
  listShippingZones,
  logActivity,
  queryCatalogProducts,
} from '../catalogService.ts';
import { escapeCsvCell, isPgErrorCode, isSafeUrl, parsePositiveIntId } from '../validation.ts';
import type { OrderStatus } from '../../types/ecommerce.ts';

const router = Router();

// Safe image upload storage confined strictly to public/uploads
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME[file.mimetype] || '.jpg';
      const safeName = `kb-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images up to 5MB are allowed.'));
    }
  },
});

// 1. Admin Auth Status, First-Run Setup & Login
router.get('/admin/auth/status', async (_req, res) => {
  try {
    await ensureSeeded();
    const status = await getAdminAuthStatus();
    res.json(status);
  } catch (error) {
    console.error('GET /admin/auth/status failed:', error);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

router.post('/admin/auth/setup', rateLimit(10, 60000), async (req, res) => {
  try {
    await ensureSeeded();
    const schema = z.object({
      adminName: z.string().trim().min(2).max(80).optional(),
      password: z.string().min(8, 'Admin password must be at least 8 characters').max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
      return;
    }

    const adminUser = await claimFirstRunAdminPassword(parsed.data.password, parsed.data.adminName);
    const accessToken = signAccessToken(adminUser);
    const refreshToken = await issueRefreshToken(adminUser.id);

    await logActivity({
      actorUserId: adminUser.id,
      actorName: adminUser.fullName,
      action: 'admin_setup_claimed',
      entityType: 'auth',
      entityId: adminUser.id,
    });

    res.status(201).json({ user: adminUser, accessToken, refreshToken });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to claim admin setup.';
    res.status(msg.includes('already been configured') ? 409 : 500).json({ error: msg });
  }
});

router.post('/admin/auth/login', rateLimit(15, 60000), async (req, res) => {
  try {
    await ensureSeeded();
    const password = String(req.body?.password || '');
    if (!password) {
      res.status(400).json({ error: 'Admin password is required.' });
      return;
    }
    const valid = await verifyAdminPasscode(password);
    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }
    const adminUser = await getOrCreatePrimaryAdminUser();
    const accessToken = signAccessToken(adminUser);
    const refreshToken = await issueRefreshToken(adminUser.id);

    await logActivity({
      actorUserId: adminUser.id,
      actorName: adminUser.fullName,
      action: 'admin_login',
      entityType: 'auth',
      entityId: adminUser.id,
    });

    res.json({ user: adminUser, accessToken, refreshToken });
  } catch (error) {
    console.error('POST /admin/auth/login failed:', error);
    res.status(500).json({ error: 'Admin login failed.' });
  }
});

// Protect all subsequent /admin/* routes
router.use('/admin', requireAdmin);

// 2. Real PostgreSQL Analytics Overview
router.get('/admin/analytics', async (_req, res) => {
  try {
    await ensureSeeded();
    const [allOrders, allOrderItems, allUsers, lowStockRows, unreadNotifs] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db
        .select({
          variantId: productVariants.id,
          productId: products.id,
          productNameEn: products.nameEn,
          labelEn: productVariants.labelEn,
          sku: productVariants.sku,
          stockQuantity: productVariants.stockQuantity,
          lowStockThreshold: productVariants.lowStockThreshold,
        })
        .from(productVariants)
        .innerJoin(products, eq(productVariants.productId, products.id))
        .where(sql`${productVariants.stockQuantity} <= ${productVariants.lowStockThreshold}`)
        .orderBy(asc(productVariants.stockQuantity))
        .limit(12),
      db
        .select()
        .from(notifications)
        .orderBy(desc(notifications.createdAt))
        .limit(20),
    ]);

    const todayKey = new Date().toISOString().slice(0, 10);
    const nonCancelledOrders = allOrders.filter(
      (o) => o.orderStatus !== 'cancelled' && o.orderStatus !== 'returned'
    );

    const totalSalesBdt = nonCancelledOrders.reduce((s, o) => s + o.totalBdt, 0);
    const todayRevenueBdt = nonCancelledOrders
      .filter((o) => new Date(o.createdAt).toISOString().slice(0, 10) === todayKey)
      .reduce((s, o) => s + o.totalBdt, 0);

    const statusCounts = {
      total: allOrders.length,
      pending: allOrders.filter((o) => o.orderStatus === 'pending').length,
      confirmed: allOrders.filter((o) => o.orderStatus === 'confirmed').length,
      processing: allOrders.filter((o) => o.orderStatus === 'processing').length,
      shipped: allOrders.filter((o) => o.orderStatus === 'shipped').length,
      delivered: allOrders.filter((o) => o.orderStatus === 'delivered').length,
      cancelled: allOrders.filter((o) => o.orderStatus === 'cancelled').length,
      returned: allOrders.filter((o) => o.orderStatus === 'returned').length,
    };

    // Unique customers across registered users + guest order phone numbers
    const uniquePhones = new Set(allOrders.map((o) => o.customerPhone));
    const totalCustomers = Math.max(allUsers[0]?.count ?? 0, uniquePhones.size);

    // Best-selling products from real order_items
    const cancelledOrderIds = new Set(
      allOrders
        .filter((o) => o.orderStatus === 'cancelled' || o.orderStatus === 'returned')
        .map((o) => o.id)
    );
    const salesByProduct = new Map<
      string,
      { nameEn: string; unitsSold: number; revenueBdt: number }
    >();
    for (const oi of allOrderItems) {
      if (cancelledOrderIds.has(oi.orderId)) continue;
      const key = oi.productNameSnapshotEn;
      const cur = salesByProduct.get(key) ?? { nameEn: key, unitsSold: 0, revenueBdt: 0 };
      cur.unitsSold += oi.quantity;
      cur.revenueBdt += oi.lineTotalBdt;
      salesByProduct.set(key, cur);
    }
    const bestSellers = Array.from(salesByProduct.values())
      .sort((a, b) => b.revenueBdt - a.revenueBdt)
      .slice(0, 6);

    // 7-day revenue & order trend from real orders
    const trend: { date: string; label: string; revenueBdt: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dayOrders = nonCancelledOrders.filter(
        (o) => new Date(o.createdAt).toISOString().slice(0, 10) === iso
      );
      trend.push({
        date: iso,
        label,
        revenueBdt: dayOrders.reduce((s, o) => s + o.totalBdt, 0),
        orders: dayOrders.length,
      });
    }

    res.json({
      kpis: {
        totalSalesBdt,
        todayRevenueBdt,
        totalCustomers,
        ...statusCounts,
      },
      bestSellers,
      lowStock: lowStockRows,
      recentOrders: allOrders.slice(0, 8),
      salesTrend: trend,
      notifications: unreadNotifs,
      unreadCount: unreadNotifs.filter((n) => !n.isRead).length,
    });
  } catch (error) {
    console.error('GET /admin/analytics failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard analytics.' });
  }
});

// 3. Safe File Upload
router.post('/admin/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please choose an image file (JPEG, PNG, or WebP).' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, req.file.filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

// 4. Products CRUD (including Variants & Images)
router.get('/admin/products', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
    const result = await queryCatalogProducts({
      includeUnpublished: true,
      search,
      categorySlug,
      limit: 100,
    });
    res.json(result);
  } catch (error) {
    console.error('GET /admin/products failed:', error);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

const productUpsertSchema = z.object({
  categoryId: z.number().int().positive(),
  nameEn: z.string().trim().min(2).max(160),
  nameBn: z.string().trim().min(1).max(160),
  slug: z.string().trim().optional(),
  shortDescEn: z.string().trim().min(2).max(400),
  shortDescBn: z.string().trim().min(1).max(400),
  descriptionEn: z.string().trim().min(2).max(4000),
  descriptionBn: z.string().trim().min(1).max(4000),
  basePriceBdt: z.number().int().min(1),
  discountPriceBdt: z.number().int().positive().nullable().optional(),
  originInfoEn: z.string().trim().max(500).nullable().optional(),
  originInfoBn: z.string().trim().max(500).nullable().optional(),
  storageInfoEn: z.string().trim().max(500).nullable().optional(),
  storageInfoBn: z.string().trim().max(500).nullable().optional(),
  specifications: z
    .array(
      z.object({
        labelEn: z.string(),
        labelBn: z.string(),
        valueEn: z.string(),
        valueBn: z.string(),
      })
    )
    .optional(),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isSampleData: z.boolean().default(false),
  metaTitle: z.string().trim().max(160).nullable().optional(),
  metaDescription: z.string().trim().max(300).nullable().optional(),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .min(1)
          .max(500)
          .refine((val) => isSafeUrl(val, true), 'Image URL must be a valid relative path or http(s) URL'),
        altEn: z.string().optional(),
        altBn: z.string().optional(),
        isPrimary: z.boolean().optional(),
      })
    )
    .min(1, 'At least one product image is required'),
  variants: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        sku: z.string().trim().min(2).max(60),
        labelEn: z.string().trim().min(1).max(80),
        labelBn: z.string().trim().min(1).max(80),
        weightGrams: z.number().int().min(1).default(500),
        regularPriceBdt: z.number().int().min(1),
        discountPriceBdt: z.number().int().positive().nullable().optional(),
        stockQuantity: z.number().int().min(0),
        lowStockThreshold: z.number().int().min(0).default(10),
        isDefault: z.boolean().default(false),
        isActive: z.boolean().default(true),
      })
    )
    .min(1, 'At least one variant is required'),
});

router.post('/admin/products', async (req: AuthRequest, res) => {
  try {
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product payload.' });
      return;
    }
    const d = parsed.data;
    const catCheck = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, d.categoryId))
      .limit(1);
    if (!catCheck.length) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const baseSlug = slugify(d.slug || d.nameEn) || `product-${Date.now()}`;
    const existingSlug = await db.select().from(products).where(eq(products.slug, baseSlug)).limit(1);
    const finalSlug = existingSlug.length > 0 ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const hasExplicitDefault = d.variants.some((v) => v.isDefault && v.isActive);
    const createdId = await db.transaction(async (tx) => {
      const [prod] = await tx
        .insert(products)
        .values({
          categoryId: d.categoryId,
          nameEn: d.nameEn,
          nameBn: d.nameBn,
          slug: finalSlug,
          shortDescEn: d.shortDescEn,
          shortDescBn: d.shortDescBn,
          descriptionEn: d.descriptionEn,
          descriptionBn: d.descriptionBn,
          basePriceBdt: d.basePriceBdt,
          discountPriceBdt: d.discountPriceBdt ?? null,
          originInfoEn: d.originInfoEn ?? null,
          originInfoBn: d.originInfoBn ?? null,
          storageInfoEn: d.storageInfoEn ?? null,
          storageInfoBn: d.storageInfoBn ?? null,
          specificationsJson: JSON.stringify(d.specifications ?? []),
          isPublished: d.isPublished,
          isFeatured: d.isFeatured,
          isBestSeller: d.isBestSeller,
          isNewArrival: d.isNewArrival,
          isSampleData: d.isSampleData,
          metaTitle: d.metaTitle ?? `${d.nameEn} | KINBONI`,
          metaDescription: d.metaDescription ?? d.shortDescEn,
        })
        .returning();

      for (let i = 0; i < d.images.length; i++) {
        await tx.insert(productImages).values({
          productId: prod.id,
          url: d.images[i].url,
          altEn: d.images[i].altEn || d.nameEn,
          altBn: d.images[i].altBn || d.nameBn,
          isPrimary: d.images[i].isPrimary ?? i === 0,
          sortOrder: i,
        });
      }

      for (let i = 0; i < d.variants.length; i++) {
        const v = d.variants[i];
        const [insVar] = await tx
          .insert(productVariants)
          .values({
            productId: prod.id,
            sku: v.sku,
            labelEn: v.labelEn,
            labelBn: v.labelBn,
            weightGrams: v.weightGrams,
            regularPriceBdt: v.regularPriceBdt,
            discountPriceBdt: v.discountPriceBdt ?? null,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
            isDefault: hasExplicitDefault ? v.isDefault : i === 0,
            isActive: v.isActive,
          })
          .returning();

        await tx.insert(inventoryLogs).values({
          variantId: insVar.id,
          productId: prod.id,
          changeAmount: v.stockQuantity,
          previousStock: 0,
          newStock: v.stockQuantity,
          reason: 'admin_adjustment',
          referenceId: 'PRODUCT-CREATED',
          actorUserId: req.user?.id ?? null,
        });
      }

      return prod.id;
    });

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'product_created',
      entityType: 'product',
      entityId: createdId,
      details: { nameEn: d.nameEn, slug: finalSlug },
    });

    res.status(201).json({ id: createdId, slug: finalSlug });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A product variant with this SKU already exists.' });
      return;
    }
    console.error('POST /admin/products failed:', error);
    res.status(500).json({ error: 'Unable to create product.' });
  }
});

router.put('/admin/products/:id', async (req: AuthRequest, res) => {
  try {
    const productId = parsePositiveIntId(req.params.id);
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!productId || !parsed.success) {
      res.status(400).json({ error: parsed.success ? 'Invalid product ID.' : parsed.error.issues[0]?.message });
      return;
    }
    const d = parsed.data;

    const [existingProduct, catCheck] = await Promise.all([
      db.select({ id: products.id }).from(products).where(eq(products.id, productId)).limit(1),
      db.select({ id: categories.id }).from(categories).where(eq(categories.id, d.categoryId)).limit(1),
    ]);
    if (!existingProduct.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (!catCheck.length) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const firstActiveIdx = d.variants.findIndex((v) => v.isActive);
    const hasDefaultActive = d.variants.some((v) => v.isDefault && v.isActive);

    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          categoryId: d.categoryId,
          nameEn: d.nameEn,
          nameBn: d.nameBn,
          shortDescEn: d.shortDescEn,
          shortDescBn: d.shortDescBn,
          descriptionEn: d.descriptionEn,
          descriptionBn: d.descriptionBn,
          basePriceBdt: d.basePriceBdt,
          discountPriceBdt: d.discountPriceBdt ?? null,
          originInfoEn: d.originInfoEn ?? null,
          originInfoBn: d.originInfoBn ?? null,
          storageInfoEn: d.storageInfoEn ?? null,
          storageInfoBn: d.storageInfoBn ?? null,
          specificationsJson: JSON.stringify(d.specifications ?? []),
          isPublished: d.isPublished,
          isFeatured: d.isFeatured,
          isBestSeller: d.isBestSeller,
          isNewArrival: d.isNewArrival,
          isSampleData: d.isSampleData,
          metaTitle: d.metaTitle ?? `${d.nameEn} | KINBONI`,
          metaDescription: d.metaDescription ?? d.shortDescEn,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId));

      // Replace images cleanly
      await tx.delete(productImages).where(eq(productImages.productId, productId));
      for (let i = 0; i < d.images.length; i++) {
        await tx.insert(productImages).values({
          productId,
          url: d.images[i].url,
          altEn: d.images[i].altEn || d.nameEn,
          altBn: d.images[i].altBn || d.nameBn,
          isPrimary: d.images[i].isPrimary ?? i === 0,
          sortOrder: i,
        });
      }

      // Upsert variants & log stock adjustments
      const existingVariants = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId));
      const existingMap = new Map(existingVariants.map((v) => [v.id, v]));
      const keptIds: number[] = [];

      for (let i = 0; i < d.variants.length; i++) {
        const v = d.variants[i];
        const resolvedDefault = hasDefaultActive
          ? v.isDefault
          : i === (firstActiveIdx >= 0 ? firstActiveIdx : 0);

        if (v.id && existingMap.has(v.id)) {
          const prev = existingMap.get(v.id)!;
          await tx
            .update(productVariants)
            .set({
              sku: v.sku,
              labelEn: v.labelEn,
              labelBn: v.labelBn,
              weightGrams: v.weightGrams,
              regularPriceBdt: v.regularPriceBdt,
              discountPriceBdt: v.discountPriceBdt ?? null,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isDefault: resolvedDefault,
              isActive: v.isActive,
            })
            .where(eq(productVariants.id, v.id));
          keptIds.push(v.id);

          if (prev.stockQuantity !== v.stockQuantity) {
            await tx.insert(inventoryLogs).values({
              variantId: v.id,
              productId,
              changeAmount: v.stockQuantity - prev.stockQuantity,
              previousStock: prev.stockQuantity,
              newStock: v.stockQuantity,
              reason: 'admin_adjustment',
              referenceId: 'ADMIN-EDIT',
              actorUserId: req.user?.id ?? null,
            });
          }
        } else {
          const [ins] = await tx
            .insert(productVariants)
            .values({
              productId,
              sku: v.sku,
              labelEn: v.labelEn,
              labelBn: v.labelBn,
              weightGrams: v.weightGrams,
              regularPriceBdt: v.regularPriceBdt,
              discountPriceBdt: v.discountPriceBdt ?? null,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isDefault: resolvedDefault,
              isActive: v.isActive,
            })
            .returning();
          keptIds.push(ins.id);
        }
      }

      for (const old of existingVariants) {
        if (!keptIds.includes(old.id)) {
          await tx
            .update(productVariants)
            .set({ isActive: false, isDefault: false })
            .where(eq(productVariants.id, old.id));
        }
      }
    });

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'product_updated',
      entityType: 'product',
      entityId: productId,
      details: { nameEn: d.nameEn },
    });

    res.json({ updated: true });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A product variant with this SKU already exists.' });
      return;
    }
    console.error('PUT /admin/products/:id failed:', error);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

router.delete('/admin/products/:id', async (req: AuthRequest, res) => {
  try {
    const productId = parsePositiveIntId(req.params.id);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const deleted = await db
      .delete(products)
      .where(eq(products.id, productId))
      .returning({ id: products.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'product_deleted',
      entityType: 'product',
      entityId: productId,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/products/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete product.' });
  }
});

// 5. Categories CRUD
router.get('/admin/categories', async (_req, res) => {
  try {
    const cats = await listCategories(false);
    res.json({ categories: cats });
  } catch (error) {
    console.error('GET /admin/categories failed:', error);
    res.status(500).json({ error: 'Unable to load categories.' });
  }
});

const categorySchema = z.object({
  nameEn: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().min(1).max(120),
  slug: z.string().trim().optional(),
  descriptionEn: z.string().trim().max(600).nullable().optional(),
  descriptionBn: z.string().trim().max(600).nullable().optional(),
  imageUrl: z
    .string()
    .trim()
    .max(400)
    .nullable()
    .optional()
    .refine((val) => !val || isSafeUrl(val, true), 'Invalid category image URL'),
  isVisible: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

router.post('/admin/categories', async (req: AuthRequest, res) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category payload.' });
      return;
    }
    const slug = slugify(parsed.data.slug || parsed.data.nameEn) || `cat-${Date.now()}`;
    const [created] = await db
      .insert(categories)
      .values({ ...parsed.data, slug })
      .returning();

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'category_created',
      entityType: 'category',
      entityId: created.id,
      details: { nameEn: created.nameEn },
    });
    res.status(201).json({ category: created });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A category with this slug already exists.' });
      return;
    }
    console.error('POST /admin/categories failed:', error);
    res.status(500).json({ error: 'Unable to create category.' });
  }
});

router.put('/admin/categories/:id', async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const parsed = categorySchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: parsed.success ? 'Invalid category ID.' : parsed.error.issues[0]?.message });
      return;
    }
    const [updated] = await db
      .update(categories)
      .set({
        nameEn: parsed.data.nameEn,
        nameBn: parsed.data.nameBn,
        descriptionEn: parsed.data.descriptionEn ?? null,
        descriptionBn: parsed.data.descriptionBn ?? null,
        imageUrl: parsed.data.imageUrl ?? null,
        isVisible: parsed.data.isVisible,
        sortOrder: parsed.data.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    res.json({ category: updated });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A category with this slug already exists.' });
      return;
    }
    console.error('PUT /admin/categories/:id failed:', error);
    res.status(500).json({ error: 'Unable to update category.' });
  }
});

router.delete('/admin/categories/:id', async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }
    const linked = await db.select().from(products).where(eq(products.categoryId, id)).limit(1);
    if (linked.length > 0) {
      res.status(400).json({ error: 'Cannot delete a category that still has products assigned.' });
      return;
    }
    const deleted = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/categories/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete category.' });
  }
});

// 6. Orders Management + CSV Export
router.get('/admin/orders', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';

    const orderRows = await db
      .select()
      .from(orders)
      .where(status && status !== 'all' ? eq(orders.orderStatus, status) : undefined)
      .orderBy(desc(orders.createdAt));

    const filtered = search
      ? orderRows.filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(search) ||
            o.customerPhone.toLowerCase().includes(search) ||
            o.customerName.toLowerCase().includes(search) ||
            o.district.toLowerCase().includes(search)
        )
      : orderRows;

    const ids = filtered.map((o) => o.id);
    const items =
      ids.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
        : [];

    const itemMap = new Map<number, (typeof orderItems.$inferSelect)[]>();
    for (const it of items) {
      const list = itemMap.get(it.orderId) ?? [];
      list.push(it);
      itemMap.set(it.orderId, list);
    }

    res.json({
      orders: filtered.map((o) => ({
        ...o,
        items: itemMap.get(o.id) ?? [],
      })),
    });
  } catch (error) {
    console.error('GET /admin/orders failed:', error);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

router.get('/admin/orders/export/csv', async (_req, res) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const header = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'District',
      'Area',
      'Subtotal (BDT)',
      'Delivery (BDT)',
      'Discount (BDT)',
      'Total (BDT)',
      'Payment Method',
      'Payment Status',
      'Order Status',
    ];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.orderNumber,
          new Date(r.createdAt).toISOString(),
          r.customerName,
          r.customerPhone,
          r.district,
          r.area,
          r.subtotalBdt,
          r.deliveryChargeBdt,
          r.discountBdt,
          r.totalBdt,
          r.paymentMethod,
          r.paymentStatus,
          r.orderStatus,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kinboni-orders.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('GET /admin/orders/export/csv failed:', error);
    res.status(500).json({ error: 'Unable to export orders.' });
  }
});

const orderUpdateSchema = z.object({
  orderStatus: z
    .enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'])
    .optional(),
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional(),
  adminNotes: z.string().max(1000).nullable().optional(),
});

router.patch('/admin/orders/:id', async (req: AuthRequest, res) => {
  try {
    const orderId = parsePositiveIntId(req.params.id);
    const parsed = orderUpdateSchema.safeParse(req.body);
    if (!orderId || !parsed.success) {
      res.status(400).json({ error: 'Invalid order update payload.' });
      return;
    }

    const existingRows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!existingRows.length) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const existing = existingRows[0];
    const nextStatus = (parsed.data.orderStatus ?? existing.orderStatus) as OrderStatus;

    if (!canTransitionOrderStatus(existing.orderStatus as OrderStatus, nextStatus)) {
      res.status(400).json({
        error: `Cannot move order from "${existing.orderStatus}" to "${nextStatus}".`,
      });
      return;
    }

    const updatedOrder = await db.transaction(async (tx) => {
      // Restore stock automatically if moving into cancelled/returned from an active state
      const wasActive = existing.orderStatus !== 'cancelled' && existing.orderStatus !== 'returned';
      const nowRestoring = nextStatus === 'cancelled' || nextStatus === 'returned';

      if (wasActive && nowRestoring) {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
        for (const it of items) {
          if (it.variantId && it.productId) {
            const [v] = await tx
              .select()
              .from(productVariants)
              .where(eq(productVariants.id, it.variantId))
              .limit(1);
            if (v) {
              const newStock = v.stockQuantity + it.quantity;
              await tx
                .update(productVariants)
                .set({ stockQuantity: newStock })
                .where(eq(productVariants.id, v.id));
              await tx.insert(inventoryLogs).values({
                variantId: v.id,
                productId: it.productId,
                changeAmount: it.quantity,
                previousStock: v.stockQuantity,
                newStock,
                reason: 'order_cancelled',
                referenceId: existing.orderNumber,
                actorUserId: req.user?.id ?? null,
              });
            }
          }
        }
      }

      let nextPaymentStatus = parsed.data.paymentStatus ?? existing.paymentStatus;
      if (nextStatus === 'delivered' && existing.paymentMethod === 'cod' && !parsed.data.paymentStatus) {
        nextPaymentStatus = 'paid';
      }

      const [row] = await tx
        .update(orders)
        .set({
          orderStatus: nextStatus,
          paymentStatus: nextPaymentStatus,
          adminNotes: parsed.data.adminNotes !== undefined ? parsed.data.adminNotes : existing.adminNotes,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId))
        .returning();

      if (nextPaymentStatus === 'paid') {
        await tx
          .update(payments)
          .set({ status: 'collected', paidAt: new Date() })
          .where(eq(payments.orderId, orderId));
      }

      return row;
    });

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'order_updated',
      entityType: 'order',
      entityId: existing.orderNumber,
      details: { from: existing.orderStatus, to: nextStatus },
    });

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    res.json({ order: { ...updatedOrder, items } });
  } catch (error) {
    console.error('PATCH /admin/orders/:id failed:', error);
    res.status(500).json({ error: 'Unable to update order.' });
  }
});

// 7. Customer Management
router.get('/admin/customers', async (_req, res) => {
  try {
    const [userRows, orderRows, addressRows] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(addresses),
    ]);

    interface CustomerRecord {
      id: number | null;
      fullName: string;
      phone: string;
      email: string | null;
      role: string;
      orderCount: number;
      totalSpentBdt: number;
      lastOrderAt: string | null;
      addresses: (typeof addresses.$inferSelect)[];
      orders: (typeof orders.$inferSelect)[];
    }

    const customerList: CustomerRecord[] = [];
    const byUserId = new Map<number, CustomerRecord>();
    const byPhone = new Map<string, CustomerRecord>();

    for (const u of userRows) {
      if (u.role === 'admin') continue;
      const rec: CustomerRecord = {
        id: u.id,
        fullName: u.fullName || 'Registered Customer',
        phone: u.phone || '—',
        email: u.email,
        role: u.role,
        orderCount: 0,
        totalSpentBdt: 0,
        lastOrderAt: null,
        addresses: addressRows.filter((a) => a.userId === u.id),
        orders: [],
      };
      customerList.push(rec);
      byUserId.set(u.id, rec);
      if (u.phone) {
        byPhone.set(u.phone, rec);
      }
    }

    for (const o of orderRows) {
      let rec = (o.userId ? byUserId.get(o.userId) : undefined) ?? byPhone.get(o.customerPhone);
      if (!rec) {
        rec = {
          id: o.userId,
          fullName: o.customerName,
          phone: o.customerPhone,
          email: o.customerEmail,
          role: 'guest',
          orderCount: 0,
          totalSpentBdt: 0,
          lastOrderAt: null,
          addresses: [],
          orders: [],
        };
        customerList.push(rec);
        byPhone.set(o.customerPhone, rec);
      } else {
        if (rec.phone === '—' && o.customerPhone) {
          rec.phone = o.customerPhone;
          byPhone.set(o.customerPhone, rec);
        }
        if (!rec.email && o.customerEmail) {
          rec.email = o.customerEmail;
        }
      }
      rec.orderCount += 1;
      if (o.orderStatus !== 'cancelled' && o.orderStatus !== 'returned') {
        rec.totalSpentBdt += o.totalBdt;
      }
      if (!rec.lastOrderAt) {
        rec.lastOrderAt = new Date(o.createdAt).toISOString();
      }
      rec.orders.push(o);
    }

    res.json({ customers: customerList });
  } catch (error) {
    console.error('GET /admin/customers failed:', error);
    res.status(500).json({ error: 'Unable to load customers.' });
  }
});

// 8. Banners CRUD
router.get('/admin/banners', async (_req, res) => {
  try {
    const items = await listBanners(false);
    res.json({ banners: items });
  } catch (error) {
    console.error('GET /admin/banners failed:', error);
    res.status(500).json({ error: 'Unable to load banners.' });
  }
});

const bannerSchema = z.object({
  placement: z.enum(['hero', 'promo']).default('hero'),
  titleEn: z.string().trim().min(2).max(200),
  titleBn: z.string().trim().min(1).max(200),
  subtitleEn: z.string().trim().max(500).nullable().optional(),
  subtitleBn: z.string().trim().max(500).nullable().optional(),
  ctaLabelEn: z.string().trim().max(60).nullable().optional(),
  ctaLabelBn: z.string().trim().max(60).nullable().optional(),
  ctaLink: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .default('/shop')
    .refine((val) => isSafeUrl(val, true), 'CTA link must be a valid relative path or http(s) URL'),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(400)
    .refine((val) => isSafeUrl(val, true), 'Image URL must be a valid relative path or http(s) URL'),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

router.post('/admin/banners', async (req: AuthRequest, res) => {
  try {
    const parsed = bannerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid banner data.' });
      return;
    }
    const [created] = await db.insert(banners).values(parsed.data).returning();
    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'banner_created',
      entityType: 'banner',
      entityId: created.id,
    });
    res.status(201).json({ banner: created });
  } catch (error) {
    console.error('POST /admin/banners failed:', error);
    res.status(500).json({ error: 'Unable to save banner.' });
  }
});

router.put('/admin/banners/:id', async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const parsed = bannerSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: parsed.success ? 'Invalid banner ID.' : parsed.error.issues[0]?.message });
      return;
    }
    const [updated] = await db
      .update(banners)
      .set(parsed.data)
      .where(eq(banners.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    res.json({ banner: updated });
  } catch (error) {
    console.error('PUT /admin/banners/:id failed:', error);
    res.status(500).json({ error: 'Unable to update banner.' });
  }
});

router.delete('/admin/banners/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid banner ID.' });
      return;
    }
    const deleted = await db.delete(banners).where(eq(banners.id, id)).returning({ id: banners.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/banners/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete banner.' });
  }
});

// 9. Coupons CRUD
router.get('/admin/coupons', async (_req, res) => {
  try {
    const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    res.json({ coupons: rows });
  } catch (error) {
    console.error('GET /admin/coupons failed:', error);
    res.status(500).json({ error: 'Unable to load coupons.' });
  }
});

const couponSchema = z
  .object({
    code: z.string().trim().min(3).max(32),
    descriptionEn: z.string().trim().max(300).nullable().optional(),
    descriptionBn: z.string().trim().max(300).nullable().optional(),
    discountType: z.enum(['percentage', 'fixed']),
    discountValue: z.number().int().min(1),
    maxDiscountBdt: z.number().int().positive().nullable().optional(),
    minOrderBdt: z.number().int().min(0).default(0),
    usageLimit: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => data.discountType !== 'percentage' || data.discountValue <= 100,
    { message: 'Percentage discount cannot exceed 100%.' }
  )
  .refine(
    (data) => !data.expiresAt || !Number.isNaN(new Date(data.expiresAt).getTime()),
    { message: 'Invalid coupon expiry date.' }
  );

router.post('/admin/coupons', async (req: AuthRequest, res) => {
  try {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid coupon details.' });
      return;
    }
    const [created] = await db
      .insert(coupons)
      .values({
        code: parsed.data.code.toUpperCase(),
        descriptionEn: parsed.data.descriptionEn ?? null,
        descriptionBn: parsed.data.descriptionBn ?? null,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        maxDiscountBdt: parsed.data.maxDiscountBdt ?? null,
        minOrderBdt: parsed.data.minOrderBdt,
        usageLimit: parsed.data.usageLimit ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: parsed.data.isActive,
      })
      .returning();

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'coupon_created',
      entityType: 'coupon',
      entityId: created.code,
    });

    res.status(201).json({ coupon: created });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A coupon with this code already exists.' });
      return;
    }
    console.error('POST /admin/coupons failed:', error);
    res.status(500).json({ error: 'Unable to create coupon.' });
  }
});

router.put('/admin/coupons/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const parsed = couponSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: parsed.success ? 'Invalid coupon ID.' : parsed.error.issues[0]?.message });
      return;
    }
    const [updated] = await db
      .update(coupons)
      .set({
        code: parsed.data.code.toUpperCase(),
        descriptionEn: parsed.data.descriptionEn ?? null,
        descriptionBn: parsed.data.descriptionBn ?? null,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        maxDiscountBdt: parsed.data.maxDiscountBdt ?? null,
        minOrderBdt: parsed.data.minOrderBdt,
        usageLimit: parsed.data.usageLimit ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: parsed.data.isActive,
      })
      .where(eq(coupons.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ coupon: updated });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A coupon with this code already exists.' });
      return;
    }
    console.error('PUT /admin/coupons/:id failed:', error);
    res.status(500).json({ error: 'Unable to update coupon.' });
  }
});

router.delete('/admin/coupons/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid coupon ID.' });
      return;
    }
    const deleted = await db.delete(coupons).where(eq(coupons.id, id)).returning({ id: coupons.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/coupons/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete coupon.' });
  }
});

// 10. Shipping Zones CRUD
router.get('/admin/shipping-zones', async (_req, res) => {
  try {
    const zones = await listShippingZones(false);
    res.json({ shippingZones: zones });
  } catch (error) {
    console.error('GET /admin/shipping-zones failed:', error);
    res.status(500).json({ error: 'Unable to load shipping zones.' });
  }
});

const shippingZoneSchema = z.object({
  nameEn: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().min(1).max(120),
  code: z.string().trim().min(2).max(60),
  districts: z.array(z.string()).default([]),
  chargeBdt: z.number().int().min(0),
  freeShippingMinBdt: z.number().int().positive().nullable().optional(),
  estimatedDaysEn: z.string().trim().min(1).max(80),
  estimatedDaysBn: z.string().trim().min(1).max(80),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

router.post('/admin/shipping-zones', async (req: AuthRequest, res) => {
  try {
    const parsed = shippingZoneSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid delivery zone payload.' });
      return;
    }
    const [created] = await db
      .insert(shippingZones)
      .values({
        nameEn: parsed.data.nameEn,
        nameBn: parsed.data.nameBn,
        code: slugify(parsed.data.code).replace(/-/g, '_'),
        districtsJson: JSON.stringify(parsed.data.districts),
        chargeBdt: parsed.data.chargeBdt,
        freeShippingMinBdt: parsed.data.freeShippingMinBdt ?? null,
        estimatedDaysEn: parsed.data.estimatedDaysEn,
        estimatedDaysBn: parsed.data.estimatedDaysBn,
        isActive: parsed.data.isActive,
        sortOrder: parsed.data.sortOrder,
      })
      .returning();

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'shipping_zone_created',
      entityType: 'shipping_zone',
      entityId: created.id,
    });
    res.status(201).json({ shippingZone: created });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A delivery zone with this code already exists.' });
      return;
    }
    console.error('POST /admin/shipping-zones failed:', error);
    res.status(500).json({ error: 'Unable to create shipping zone.' });
  }
});

router.put('/admin/shipping-zones/:id', async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const parsed = shippingZoneSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: parsed.success ? 'Invalid delivery zone ID.' : parsed.error.issues[0]?.message });
      return;
    }
    const [updated] = await db
      .update(shippingZones)
      .set({
        nameEn: parsed.data.nameEn,
        nameBn: parsed.data.nameBn,
        districtsJson: JSON.stringify(parsed.data.districts),
        chargeBdt: parsed.data.chargeBdt,
        freeShippingMinBdt: parsed.data.freeShippingMinBdt ?? null,
        estimatedDaysEn: parsed.data.estimatedDaysEn,
        estimatedDaysBn: parsed.data.estimatedDaysBn,
        isActive: parsed.data.isActive,
        sortOrder: parsed.data.sortOrder,
      })
      .where(eq(shippingZones.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Delivery zone not found.' });
      return;
    }

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'shipping_zone_updated',
      entityType: 'shipping_zone',
      entityId: id,
      details: { chargeBdt: parsed.data.chargeBdt },
    });
    res.json({ shippingZone: updated });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'A delivery zone with this code already exists.' });
      return;
    }
    console.error('PUT /admin/shipping-zones/:id failed:', error);
    res.status(500).json({ error: 'Unable to update shipping zone.' });
  }
});

router.delete('/admin/shipping-zones/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid delivery zone ID.' });
      return;
    }
    const linkedOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.shippingZoneId, id))
      .limit(1);
    if (linkedOrders.length > 0) {
      res.status(400).json({
        error: 'Cannot delete a delivery zone linked to existing orders. Deactivate it instead.',
      });
      return;
    }
    const deleted = await db
      .delete(shippingZones)
      .where(eq(shippingZones.id, id))
      .returning({ id: shippingZones.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Delivery zone not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/shipping-zones/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete shipping zone.' });
  }
});

// 11. Website Settings & CMS Content
router.get('/admin/settings', async (_req, res) => {
  try {
    const settings = await getSiteSettings();
    res.json({ settings });
  } catch (error) {
    console.error('GET /admin/settings failed:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

router.put('/admin/settings', async (req: AuthRequest, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }

    if (typeof body.logoUrl === 'string' && body.logoUrl.trim() && !isSafeUrl(body.logoUrl, true)) {
      res.status(400).json({ error: 'Logo URL must be a valid relative path or http(s) URL.' });
      return;
    }

    if (body.socialLinks && typeof body.socialLinks === 'object') {
      for (const key of ['facebook', 'instagram', 'youtube'] as const) {
        const val = body.socialLinks[key];
        if (typeof val === 'string' && val.trim() && !isSafeUrl(val, false)) {
          res.status(400).json({ error: `Social link (${key}) must start with http:// or https://.` });
          return;
        }
      }
    }

    const current = await getSiteSettings();
    const next = {
      ...current,
      businessNameEn:
        typeof body.businessNameEn === 'string' ? body.businessNameEn.trim() : current.businessNameEn,
      businessNameBn:
        typeof body.businessNameBn === 'string' ? body.businessNameBn.trim() : current.businessNameBn,
      taglineEn: typeof body.taglineEn === 'string' ? body.taglineEn.trim() : current.taglineEn,
      taglineBn: typeof body.taglineBn === 'string' ? body.taglineBn.trim() : current.taglineBn,
      logoUrl: typeof body.logoUrl === 'string' ? body.logoUrl.trim() : current.logoUrl,
      announcementEn:
        typeof body.announcementEn === 'string' ? body.announcementEn.trim() : current.announcementEn,
      announcementBn:
        typeof body.announcementBn === 'string' ? body.announcementBn.trim() : current.announcementBn,
      phone: typeof body.phone === 'string' ? body.phone.trim() : current.phone,
      whatsapp: typeof body.whatsapp === 'string' ? body.whatsapp.trim() : current.whatsapp,
      email: typeof body.email === 'string' ? body.email.trim() : current.email,
      addressEn: typeof body.addressEn === 'string' ? body.addressEn.trim() : current.addressEn,
      addressBn: typeof body.addressBn === 'string' ? body.addressBn.trim() : current.addressBn,
      currencySymbol:
        typeof body.currencySymbol === 'string' ? body.currencySymbol.trim() : current.currencySymbol,
      currencyCode:
        typeof body.currencyCode === 'string' ? body.currencyCode.trim() : current.currencyCode,
      codEnabled: typeof body.codEnabled === 'boolean' ? body.codEnabled : current.codEnabled,
      maintenanceMode:
        typeof body.maintenanceMode === 'boolean' ? body.maintenanceMode : current.maintenanceMode,
      socialLinks: { ...current.socialLinks, ...(body.socialLinks ?? {}) },
      homepageSections: { ...current.homepageSections, ...(body.homepageSections ?? {}) },
      heroSlider: { ...current.heroSlider, ...(body.heroSlider ?? {}) },
      brandStory: { ...current.brandStory, ...(body.brandStory ?? {}) },
      aboutUs: { ...current.aboutUs, ...(body.aboutUs ?? {}) },
      policies: { ...current.policies, ...(body.policies ?? {}) },
      seo: { ...current.seo, ...(body.seo ?? {}) },
      paymentGateways: { ...current.paymentGateways, ...(body.paymentGateways ?? {}) },
      faqs: Array.isArray(body.faqs) ? body.faqs : current.faqs,
    };

    await db
      .insert(websiteSettings)
      .values({ key: 'site_settings', valueJson: JSON.stringify(next), updatedAt: new Date() })
      .onConflictDoUpdate({
        target: websiteSettings.key,
        set: { valueJson: JSON.stringify(next), updatedAt: new Date() },
      });

    await logActivity({
      actorUserId: req.user?.id,
      actorName: req.user!.fullName,
      action: 'settings_updated',
      entityType: 'settings',
      entityId: 'site_settings',
    });

    res.json({ settings: next });
  } catch (error) {
    console.error('PUT /admin/settings failed:', error);
    res.status(500).json({ error: 'Unable to save website settings.' });
  }
});

// 12. Reviews, Contact Messages, Notifications & Logs
router.get('/admin/reviews', async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        productNameEn: products.nameEn,
        authorName: reviews.authorName,
        authorLocation: reviews.authorLocation,
        rating: reviews.rating,
        comment: reviews.comment,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        isApproved: reviews.isApproved,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(reviews.createdAt));
    res.json({ reviews: rows });
  } catch (error) {
    console.error('GET /admin/reviews failed:', error);
    res.status(500).json({ error: 'Unable to load reviews.' });
  }
});

router.patch('/admin/reviews/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id || typeof req.body?.isApproved !== 'boolean') {
      res.status(400).json({ error: 'Invalid review update request.' });
      return;
    }
    const updated = await db
      .update(reviews)
      .set({ isApproved: req.body.isApproved })
      .where(eq(reviews.id, id))
      .returning({ id: reviews.id });
    if (!updated.length) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ updated: true });
  } catch (error) {
    console.error('PATCH /admin/reviews/:id failed:', error);
    res.status(500).json({ error: 'Unable to update review.' });
  }
});

router.delete('/admin/reviews/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid review ID.' });
      return;
    }
    const deleted = await db.delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /admin/reviews/:id failed:', error);
    res.status(500).json({ error: 'Unable to delete review.' });
  }
});

router.get('/admin/messages', async (_req, res) => {
  try {
    const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
    res.json({ messages: rows });
  } catch (error) {
    console.error('GET /admin/messages failed:', error);
    res.status(500).json({ error: 'Unable to load contact inquiries.' });
  }
});

const messageStatusSchema = z.object({
  status: z.enum(['new', 'replied', 'archived']),
});

router.patch('/admin/messages/:id', async (req, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    const parsed = messageStatusSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid inquiry status update.' });
      return;
    }
    const updated = await db
      .update(contactMessages)
      .set({ status: parsed.data.status })
      .where(eq(contactMessages.id, id))
      .returning({ id: contactMessages.id });
    if (!updated.length) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ updated: true });
  } catch (error) {
    console.error('PATCH /admin/messages/:id failed:', error);
    res.status(500).json({ error: 'Unable to update inquiry.' });
  }
});

router.patch('/admin/notifications/read-all', async (_req, res) => {
  try {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.isRead, false));
    res.json({ updated: true });
  } catch (error) {
    console.error('PATCH /admin/notifications/read-all failed:', error);
    res.status(500).json({ error: 'Unable to mark notifications read.' });
  }
});

router.get('/admin/activity-logs', async (_req, res) => {
  try {
    const [logs, invLogs] = await Promise.all([
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(60),
      db
        .select({
          id: inventoryLogs.id,
          productNameEn: products.nameEn,
          variantLabelEn: productVariants.labelEn,
          changeAmount: inventoryLogs.changeAmount,
          previousStock: inventoryLogs.previousStock,
          newStock: inventoryLogs.newStock,
          reason: inventoryLogs.reason,
          referenceId: inventoryLogs.referenceId,
          createdAt: inventoryLogs.createdAt,
        })
        .from(inventoryLogs)
        .innerJoin(products, eq(inventoryLogs.productId, products.id))
        .innerJoin(productVariants, eq(inventoryLogs.variantId, productVariants.id))
        .orderBy(desc(inventoryLogs.createdAt))
        .limit(60),
    ]);
    res.json({ activityLogs: logs, inventoryLogs: invLogs });
  } catch (error) {
    console.error('GET /admin/activity-logs failed:', error);
    res.status(500).json({ error: 'Unable to load audit logs.' });
  }
});

export default router;
