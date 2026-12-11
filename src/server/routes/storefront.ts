import crypto from 'crypto';
import { Router, type Response } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  cartItems,
  carts,
  contactMessages,
  coupons,
  inventoryLogs,
  newsletterSubscribers,
  notifications,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariants,
  reviews,
  shippingZones,
} from '../../db/schema.ts';
import { ensureSeeded, getSiteSettings } from '../../db/seed.ts';
import {
  calculateDeliveryChargeBdt,
  evaluateCouponDiscount,
  generateOrderNumber,
  getEffectivePriceBdt,
  normalizeBangladeshPhone,
} from '../../lib/commerce.ts';
import { optionalAuth, rateLimit, type AuthRequest } from '../auth.ts';
import {
  enrichProducts,
  listBanners,
  listCategories,
  listShippingZones,
  queryCatalogProducts,
} from '../catalogService.ts';
import { aggregateOrderLineItems, parsePositiveIntId } from '../validation.ts';
import type { CartDTO, CartItemDTO, OrderDTO } from '../../types/ecommerce.ts';

const router = Router();

function getOrGenerateSessionId(req: AuthRequest): string {
  const headerSid = req.headers['x-cart-session'];
  if (typeof headerSid === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(headerSid)) {
    return headerSid;
  }
  const cookieSid = req.cookies?.kinboni_cart_sid;
  if (typeof cookieSid === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(cookieSid)) {
    return cookieSid;
  }
  return `kb_${crypto.randomBytes(16).toString('hex')}`;
}

async function getOrCreateCartRow(sessionId: string, userId?: number | null) {
  let existing = await db
    .select()
    .from(carts)
    .where(eq(carts.sessionId, sessionId))
    .limit(1);

  if (existing.length > 0) {
    const cart = existing[0];
    if (userId && !cart.userId) {
      const [updated] = await db
        .update(carts)
        .set({ userId, updatedAt: new Date() })
        .where(eq(carts.id, cart.id))
        .returning();
      return updated;
    }
    return cart;
  }

  if (userId) {
    const byUser = await db
      .select()
      .from(carts)
      .where(eq(carts.userId, userId))
      .orderBy(desc(carts.updatedAt))
      .limit(1);
    if (byUser.length > 0) return byUser[0];
  }

  const [created] = await db
    .insert(carts)
    .values({
      sessionId,
      userId: userId ?? null,
    })
    .returning();
  return created;
}

async function buildCartDTO(cartId: number, sessionId: string, couponCode: string | null): Promise<CartDTO> {
  const rows = await db
    .select({
      itemId: cartItems.id,
      productId: cartItems.productId,
      variantId: cartItems.variantId,
      quantity: cartItems.quantity,
      slug: products.slug,
      nameEn: products.nameEn,
      nameBn: products.nameBn,
      variantLabelEn: productVariants.labelEn,
      variantLabelBn: productVariants.labelBn,
      regularPriceBdt: productVariants.regularPriceBdt,
      discountPriceBdt: productVariants.discountPriceBdt,
      stockQuantity: productVariants.stockQuantity,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId));

  const productIds = Array.from(new Set(rows.map((r) => r.productId)));
  const imgs =
    productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, productIds))
      : [];

  const primaryImgByProduct = new Map<number, string>();
  for (const img of imgs) {
    if (img.isPrimary || !primaryImgByProduct.has(img.productId)) {
      primaryImgByProduct.set(img.productId, img.url);
    }
  }

  const items: CartItemDTO[] = rows.map((r) => {
    const unitPriceBdt = getEffectivePriceBdt(r.regularPriceBdt, r.discountPriceBdt);
    return {
      id: r.itemId,
      productId: r.productId,
      variantId: r.variantId,
      productSlug: r.slug,
      nameEn: r.nameEn,
      nameBn: r.nameBn,
      variantLabelEn: r.variantLabelEn,
      variantLabelBn: r.variantLabelBn,
      imageUrl: primaryImgByProduct.get(r.productId) || '',
      regularPriceBdt: r.regularPriceBdt,
      unitPriceBdt,
      quantity: r.quantity,
      stockQuantity: r.stockQuantity,
      lineTotalBdt: unitPriceBdt * r.quantity,
    };
  });

  const subtotalBdt = items.reduce((s, it) => s + it.lineTotalBdt, 0);
  const itemCount = items.reduce((s, it) => s + it.quantity, 0);

  let discountBdt = 0;
  let couponError: string | null = null;
  let activeCouponCode = couponCode;

  if (couponCode) {
    const found = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, couponCode.toUpperCase()))
      .limit(1);
    const evalRes = evaluateCouponDiscount(
      found[0]
        ? {
            code: found[0].code,
            discountType: found[0].discountType as 'percentage' | 'fixed',
            discountValue: found[0].discountValue,
            maxDiscountBdt: found[0].maxDiscountBdt,
            minOrderBdt: found[0].minOrderBdt,
            usageLimit: found[0].usageLimit,
            usedCount: found[0].usedCount,
            startsAt: found[0].startsAt,
            expiresAt: found[0].expiresAt,
            isActive: found[0].isActive,
          }
        : null,
      subtotalBdt
    );
    if (evalRes.valid) {
      discountBdt = evalRes.discountBdt;
    } else {
      couponError = evalRes.error || 'Coupon not applicable.';
      if (items.length === 0) {
        activeCouponCode = null;
      }
    }
  }

  return {
    sessionId,
    items,
    itemCount,
    subtotalBdt,
    couponCode: activeCouponCode,
    discountBdt,
    couponError,
  };
}

// 1. Storefront Bootstrap (Homepage data from PostgreSQL)
router.get('/storefront/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [settings, cats, activeBanners, zones, catalog, approvedReviews] = await Promise.all([
      getSiteSettings(),
      listCategories(true),
      listBanners(true),
      listShippingZones(true),
      queryCatalogProducts({ limit: 40 }),
      db
        .select({
          id: reviews.id,
          productId: reviews.productId,
          authorName: reviews.authorName,
          authorLocation: reviews.authorLocation,
          rating: reviews.rating,
          comment: reviews.comment,
          isVerifiedPurchase: reviews.isVerifiedPurchase,
          createdAt: reviews.createdAt,
          productNameEn: products.nameEn,
          productNameBn: products.nameBn,
          productSlug: products.slug,
        })
        .from(reviews)
        .innerJoin(products, eq(reviews.productId, products.id))
        .where(eq(reviews.isApproved, true))
        .orderBy(desc(reviews.createdAt))
        .limit(8),
    ]);

    res.json({
      settings,
      categories: cats,
      banners: activeBanners,
      shippingZones: zones,
      products: catalog.items,
      reviews: approvedReviews,
    });
  } catch (error: unknown) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load storefront data.' });
  }
});

// 2. Categories
router.get('/categories', async (_req, res) => {
  try {
    await ensureSeeded();
    const cats = await listCategories(true);
    res.json({ categories: cats });
  } catch (error) {
    console.error('GET /categories failed:', error);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

// 3. Products listing with real filtering, search, sorting, pagination
router.get('/products', async (req, res) => {
  try {
    await ensureSeeded();
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const inStockOnly = req.query.inStock === 'true';
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 12;

    const result = await queryCatalogProducts({
      categorySlug,
      search,
      minPrice,
      maxPrice,
      inStockOnly,
      sort,
      page,
      limit,
    });
    res.json(result);
  } catch (error) {
    console.error('GET /products failed:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// 4. Single Product Detail + Reviews + Related Products
router.get('/products/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '').trim();
    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.isPublished, true)))
      .limit(1);

    if (!rows.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const [product] = await enrichProducts(rows);
    const [prodReviews, relatedRows] = await Promise.all([
      db
        .select()
        .from(reviews)
        .where(and(eq(reviews.productId, product.id), eq(reviews.isApproved, true)))
        .orderBy(desc(reviews.createdAt)),
      db
        .select()
        .from(products)
        .where(and(eq(products.categoryId, product.categoryId), eq(products.isPublished, true)))
        .limit(5),
    ]);

    const related = (await enrichProducts(relatedRows))
      .filter((r) => r.id !== product.id)
      .slice(0, 4);

    res.json({
      product,
      reviews: prodReviews,
      related,
    });
  } catch (error) {
    console.error('GET /products/:slug failed:', error);
    res.status(500).json({ error: 'Failed to load product details.' });
  }
});

// 5. Submit Product Review
const reviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Name is required').max(80),
  authorLocation: z.string().trim().max(80).optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Please write a short review').max(1000),
});

router.post('/products/:id/reviews', optionalAuth, rateLimit(10, 60000), async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const productId = parsePositiveIntId(req.params.id);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review input.' });
      return;
    }

    const existingProduct = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.isPublished, true)))
      .limit(1);
    if (!existingProduct.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    let isVerified = false;
    if (req.user) {
      const priorOrders = await db
        .select({ id: orderItems.id })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(and(eq(orders.userId, req.user.id), eq(orderItems.productId, productId)))
        .limit(1);
      isVerified = priorOrders.length > 0;
    }

    const [inserted] = await db
      .insert(reviews)
      .values({
        productId,
        userId: req.user?.id ?? null,
        authorName: parsed.data.authorName,
        authorLocation: parsed.data.authorLocation || null,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        isVerifiedPurchase: isVerified,
        isApproved: true,
      })
      .returning();

    res.status(201).json({ review: inserted });
  } catch (error) {
    console.error('POST review failed:', error);
    res.status(500).json({ error: 'Unable to submit review.' });
  }
});

// 6. Cart Endpoints (DB-persisted guest + authenticated cart)
router.get('/cart', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);
    const dto = await buildCartDTO(cart.id, cart.sessionId, cart.couponCode);
    res.json(dto);
  } catch (error) {
    console.error('GET /cart failed:', error);
    res.status(500).json({ error: 'Unable to load shopping cart.' });
  }
});

const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50).default(1),
});

router.post('/cart/items', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const parsed = addCartItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cart item payload.' });
      return;
    }
    const { productId, variantId, quantity } = parsed.data;
    const variantRows = await db
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        stockQuantity: productVariants.stockQuantity,
        isActive: productVariants.isActive,
        isPublished: products.isPublished,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId)))
      .limit(1);

    if (!variantRows.length || !variantRows[0].isActive || !variantRows[0].isPublished) {
      res.status(404).json({ error: 'Selected variant is not available.' });
      return;
    }

    const variant = variantRows[0];
    if (variant.stockQuantity <= 0) {
      res.status(400).json({ error: 'This item is currently out of stock.' });
      return;
    }

    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);

    const existingItem = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId)))
      .limit(1);

    const targetQty = Math.min(
      50,
      variant.stockQuantity,
      (existingItem[0]?.quantity ?? 0) + quantity
    );

    if (existingItem.length > 0) {
      await db
        .update(cartItems)
        .set({ quantity: targetQty, updatedAt: new Date() })
        .where(eq(cartItems.id, existingItem[0].id));
    } else {
      await db.insert(cartItems).values({
        cartId: cart.id,
        productId,
        variantId,
        quantity: targetQty,
      });
    }

    await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
    const dto = await buildCartDTO(cart.id, cart.sessionId, cart.couponCode);
    res.json(dto);
  } catch (error) {
    console.error('POST /cart/items failed:', error);
    res.status(500).json({ error: 'Unable to add item to cart.' });
  }
});

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(50).optional(),
  variantId: z.number().int().positive().optional(),
});

router.patch('/cart/items/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const itemId = parsePositiveIntId(req.params.id);
    const parsed = updateCartItemSchema.safeParse(req.body);
    if (!itemId || !parsed.success) {
      res.status(400).json({ error: 'Invalid cart update request.' });
      return;
    }

    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);

    const existing = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
      .limit(1);

    if (!existing.length) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    const currentItem = existing[0];

    if (parsed.data.quantity === 0) {
      await db.delete(cartItems).where(eq(cartItems.id, itemId));
    } else {
      const targetVariantId = parsed.data.variantId ?? currentItem.variantId;
      const [variant] = await db
        .select()
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, targetVariantId),
            eq(productVariants.productId, currentItem.productId),
            eq(productVariants.isActive, true)
          )
        )
        .limit(1);

      if (!variant) {
        res.status(400).json({ error: 'Selected variant is not valid for this product.' });
        return;
      }

      if (variant.stockQuantity <= 0) {
        res.status(400).json({ error: 'Requested variant is out of stock.' });
        return;
      }

      const nextQty = Math.min(50, variant.stockQuantity, parsed.data.quantity ?? currentItem.quantity);

      if (targetVariantId !== currentItem.variantId) {
        // Merge if target variant already exists in cart
        const dup = await db
          .select()
          .from(cartItems)
          .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, targetVariantId)))
          .limit(1);

        if (dup.length > 0) {
          await db
            .update(cartItems)
            .set({ quantity: Math.min(50, variant.stockQuantity, dup[0].quantity + nextQty), updatedAt: new Date() })
            .where(eq(cartItems.id, dup[0].id));
          await db.delete(cartItems).where(eq(cartItems.id, itemId));
        } else {
          await db
            .update(cartItems)
            .set({ variantId: targetVariantId, quantity: nextQty, updatedAt: new Date() })
            .where(eq(cartItems.id, itemId));
        }
      } else {
        await db
          .update(cartItems)
          .set({ quantity: nextQty, updatedAt: new Date() })
          .where(eq(cartItems.id, itemId));
      }
    }

    const dto = await buildCartDTO(cart.id, cart.sessionId, cart.couponCode);
    res.json(dto);
  } catch (error) {
    console.error('PATCH /cart/items/:id failed:', error);
    res.status(500).json({ error: 'Unable to update cart item.' });
  }
});

router.delete('/cart/items/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const itemId = parsePositiveIntId(req.params.id);
    if (!itemId) {
      res.status(400).json({ error: 'Invalid cart item ID.' });
      return;
    }
    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);
    await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    const dto = await buildCartDTO(cart.id, cart.sessionId, cart.couponCode);
    res.json(dto);
  } catch (error) {
    console.error('DELETE /cart/items/:id failed:', error);
    res.status(500).json({ error: 'Unable to remove cart item.' });
  }
});

router.post('/cart/coupon', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Please enter a coupon code.' });
      return;
    }

    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);
    const current = await buildCartDTO(cart.id, cart.sessionId, null);

    const found = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, code))
      .limit(1);

    const evalRes = evaluateCouponDiscount(
      found[0]
        ? {
            code: found[0].code,
            discountType: found[0].discountType as 'percentage' | 'fixed',
            discountValue: found[0].discountValue,
            maxDiscountBdt: found[0].maxDiscountBdt,
            minOrderBdt: found[0].minOrderBdt,
            usageLimit: found[0].usageLimit,
            usedCount: found[0].usedCount,
            startsAt: found[0].startsAt,
            expiresAt: found[0].expiresAt,
            isActive: found[0].isActive,
          }
        : null,
      current.subtotalBdt
    );

    if (!evalRes.valid) {
      res.status(400).json({ error: evalRes.error });
      return;
    }

    await db
      .update(carts)
      .set({ couponCode: code, updatedAt: new Date() })
      .where(eq(carts.id, cart.id));

    const updatedDto = await buildCartDTO(cart.id, cart.sessionId, code);
    res.json(updatedDto);
  } catch (error) {
    console.error('POST /cart/coupon failed:', error);
    res.status(500).json({ error: 'Unable to apply coupon.' });
  }
});

router.delete('/cart/coupon', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);
    await db
      .update(carts)
      .set({ couponCode: null, updatedAt: new Date() })
      .where(eq(carts.id, cart.id));
    const dto = await buildCartDTO(cart.id, cart.sessionId, null);
    res.json(dto);
  } catch (error) {
    console.error('DELETE /cart/coupon failed:', error);
    res.status(500).json({ error: 'Unable to remove coupon.' });
  }
});

// 7. Transactional COD Order Placement (Server-validated pricing & atomic stock deduction)
const placeOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerPhone: z.string().trim().min(10, 'Valid Bangladesh mobile number is required').max(20),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  district: z.string().trim().min(2, 'District is required').max(80),
  area: z.string().trim().min(2, 'Area / Thana is required').max(120),
  fullAddress: z.string().trim().min(5, 'Full delivery address is required').max(400),
  deliveryInstructions: z.string().trim().max(400).optional(),
  shippingZoneId: z.number().int().positive(),
  paymentMethod: z.enum(['cod', 'bkash', 'nagad', 'sslcommerz', 'card']).default('cod'),
  couponCode: z.string().trim().max(40).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .optional(),
});

router.post('/orders', optionalAuth, rateLimit(20, 60000), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const parsed = placeOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout information.' });
      return;
    }

    const data = parsed.data;
    const normalizedPhone = normalizeBangladeshPhone(data.customerPhone);
    if (!normalizedPhone) {
      res.status(400).json({
        error: 'Please enter a valid 11-digit Bangladesh mobile number (e.g., 017XXXXXXXX).',
      });
      return;
    }

    if (data.paymentMethod !== 'cod') {
      res.status(400).json({
        error: `${data.paymentMethod.toUpperCase()} payment gateway is not activated yet. Please select Cash on Delivery (COD).`,
      });
      return;
    }

    const sid = getOrGenerateSessionId(req);
    const cart = await getOrCreateCartRow(sid, req.user?.id);

    // Resolve requested items (prefer DB cart items if body items omitted)
    let lineInputs = data.items;
    if (!lineInputs || lineInputs.length === 0) {
      const dbCartRows = await db
        .select()
        .from(cartItems)
        .where(eq(cartItems.cartId, cart.id));
      lineInputs = dbCartRows.map((c) => ({
        productId: c.productId,
        variantId: c.variantId,
        quantity: c.quantity,
      }));
    }

    if (!lineInputs || lineInputs.length === 0) {
      res.status(400).json({ error: 'Your cart is empty. Please add items before checking out.' });
      return;
    }

    const aggregated = aggregateOrderLineItems(lineInputs);
    if (aggregated.error || aggregated.items.length === 0) {
      res.status(400).json({ error: aggregated.error || 'Invalid cart items.' });
      return;
    }
    const normalizedLineInputs = aggregated.items;

    const zoneRows = await db
      .select()
      .from(shippingZones)
      .where(and(eq(shippingZones.id, data.shippingZoneId), eq(shippingZones.isActive, true)))
      .limit(1);

    if (!zoneRows.length) {
      res.status(400).json({ error: 'Selected delivery zone is not available.' });
      return;
    }
    const zone = zoneRows[0];

    const couponCodeToUse = (data.couponCode ?? cart.couponCode)?.trim().toUpperCase() || null;

    // Execute entire order + stock deduction atomically in PostgreSQL transaction
    const createdOrder = await db.transaction(async (tx) => {
      const resolvedItems: {
        productId: number;
        variantId: number;
        nameEn: string;
        nameBn: string;
        variantLabel: string;
        image: string | null;
        regularPriceBdt: number;
        unitPriceBdt: number;
        quantity: number;
        lineTotalBdt: number;
        prevStock: number;
        lowStockThreshold: number;
      }[] = [];

      for (const li of normalizedLineInputs) {
        const vRows = await tx
          .select({
            variantId: productVariants.id,
            productId: products.id,
            nameEn: products.nameEn,
            nameBn: products.nameBn,
            labelEn: productVariants.labelEn,
            regularPriceBdt: productVariants.regularPriceBdt,
            discountPriceBdt: productVariants.discountPriceBdt,
            stockQuantity: productVariants.stockQuantity,
            lowStockThreshold: productVariants.lowStockThreshold,
            isActive: productVariants.isActive,
            isPublished: products.isPublished,
          })
          .from(productVariants)
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(and(eq(productVariants.id, li.variantId), eq(productVariants.productId, li.productId)))
          .limit(1);

        if (!vRows.length || !vRows[0].isActive || !vRows[0].isPublished) {
          throw new Error('One or more products in your cart are no longer available.');
        }

        const v = vRows[0];
        if (v.stockQuantity < li.quantity) {
          throw new Error(
            `Insufficient stock for ${v.nameEn} (${v.labelEn}). Only ${v.stockQuantity} left.`
          );
        }

        // Atomic conditional stock deduction to prevent race-condition overselling
        const updatedVariants = await tx
          .update(productVariants)
          .set({ stockQuantity: sql`${productVariants.stockQuantity} - ${li.quantity}` })
          .where(
            and(
              eq(productVariants.id, v.variantId),
              sql`${productVariants.stockQuantity} >= ${li.quantity}`
            )
          )
          .returning();

        if (!updatedVariants.length) {
          throw new Error(`Stock changed while placing your order for ${v.nameEn}. Please retry.`);
        }

        const imgs = await tx
          .select()
          .from(productImages)
          .where(eq(productImages.productId, v.productId))
          .orderBy(desc(productImages.isPrimary))
          .limit(1);

        const unitPriceBdt = getEffectivePriceBdt(v.regularPriceBdt, v.discountPriceBdt);
        resolvedItems.push({
          productId: v.productId,
          variantId: v.variantId,
          nameEn: v.nameEn,
          nameBn: v.nameBn,
          variantLabel: v.labelEn,
          image: imgs[0]?.url ?? null,
          regularPriceBdt: v.regularPriceBdt,
          unitPriceBdt,
          quantity: li.quantity,
          lineTotalBdt: unitPriceBdt * li.quantity,
          prevStock: v.stockQuantity,
          lowStockThreshold: v.lowStockThreshold,
        });
      }

      const subtotalBdt = resolvedItems.reduce((sum, it) => sum + it.lineTotalBdt, 0);

      let discountBdt = 0;
      let appliedCouponId: number | null = null;
      let appliedCouponCode: string | null = null;

      if (couponCodeToUse) {
        const cRows = await tx
          .select()
          .from(coupons)
          .where(eq(coupons.code, couponCodeToUse))
          .limit(1);
        const evalRes = evaluateCouponDiscount(
          cRows[0]
            ? {
                code: cRows[0].code,
                discountType: cRows[0].discountType as 'percentage' | 'fixed',
                discountValue: cRows[0].discountValue,
                maxDiscountBdt: cRows[0].maxDiscountBdt,
                minOrderBdt: cRows[0].minOrderBdt,
                usageLimit: cRows[0].usageLimit,
                usedCount: cRows[0].usedCount,
                startsAt: cRows[0].startsAt,
                expiresAt: cRows[0].expiresAt,
                isActive: cRows[0].isActive,
              }
            : null,
          subtotalBdt
        );
        if (evalRes.valid && cRows[0]) {
          discountBdt = evalRes.discountBdt;
          appliedCouponId = cRows[0].id;
          appliedCouponCode = cRows[0].code;
        }
      }

      const netSubtotal = Math.max(0, subtotalBdt - discountBdt);
      const deliveryChargeBdt = calculateDeliveryChargeBdt(
        { chargeBdt: zone.chargeBdt, freeShippingMinBdt: zone.freeShippingMinBdt },
        netSubtotal
      );
      const totalBdt = netSubtotal + deliveryChargeBdt;

      const orderNumber = generateOrderNumber();

      const [orderRow] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.user?.id ?? null,
          customerName: data.customerName,
          customerPhone: normalizedPhone,
          customerEmail: data.customerEmail || req.user?.email || null,
          district: data.district,
          area: data.area,
          fullAddress: data.fullAddress,
          deliveryInstructions: data.deliveryInstructions || null,
          shippingZoneId: zone.id,
          shippingZoneName: zone.nameEn,
          subtotalBdt,
          deliveryChargeBdt,
          discountBdt,
          couponCode: appliedCouponCode,
          totalBdt,
          paymentMethod: 'cod',
          paymentStatus: 'unpaid',
          orderStatus: 'pending',
        })
        .returning();

      const insertedItems = [];
      for (const item of resolvedItems) {
        const [oi] = await tx
          .insert(orderItems)
          .values({
            orderId: orderRow.id,
            productId: item.productId,
            variantId: item.variantId,
            productNameSnapshotEn: item.nameEn,
            productNameSnapshotBn: item.nameBn,
            variantLabelSnapshot: item.variantLabel,
            imageSnapshot: item.image,
            unitPriceBdt: item.unitPriceBdt,
            regularPriceBdt: item.regularPriceBdt,
            quantity: item.quantity,
            lineTotalBdt: item.lineTotalBdt,
          })
          .returning();
        insertedItems.push(oi);

        const newStock = item.prevStock - item.quantity;
        await tx.insert(inventoryLogs).values({
          variantId: item.variantId,
          productId: item.productId,
          changeAmount: -item.quantity,
          previousStock: item.prevStock,
          newStock,
          reason: 'order_placed',
          referenceId: orderNumber,
          actorUserId: req.user?.id ?? null,
        });

        if (newStock <= item.lowStockThreshold) {
          await tx.insert(notifications).values({
            type: 'low_stock',
            title: `Low stock alert: ${item.nameEn}`,
            message: `${item.nameEn} (${item.variantLabel}) has ${newStock} unit(s) remaining.`,
            link: '/admin?tab=products',
          });
        }
      }

      await tx.insert(payments).values({
        orderId: orderRow.id,
        provider: 'cod',
        amountBdt: totalBdt,
        status: 'pending',
      });

      if (appliedCouponId) {
        const updatedCoupon = await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(
            and(
              eq(coupons.id, appliedCouponId),
              sql`(${coupons.usageLimit} IS NULL OR ${coupons.usedCount} < ${coupons.usageLimit})`
            )
          )
          .returning({ id: coupons.id });
        if (!updatedCoupon.length) {
          throw new Error('Coupon usage limit has been reached. Please remove the coupon and try again.');
        }
      }

      await tx.insert(notifications).values({
        type: 'new_order',
        title: `New COD Order ${orderNumber}`,
        message: `${data.customerName} (${normalizedPhone}) placed a ৳${totalBdt.toLocaleString('en-IN')} order for ${data.area}, ${data.district}.`,
        link: `/admin?tab=orders&order=${orderNumber}`,
      });

      // Clear DB cart
      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await tx
        .update(carts)
        .set({ couponCode: null, updatedAt: new Date() })
        .where(eq(carts.id, cart.id));

      return { ...orderRow, items: insertedItems };
    });

    res.status(201).json({ order: createdOrder as unknown as OrderDTO });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to place order.';
    const isClientErr =
      msg.includes('Insufficient stock') ||
      msg.includes('no longer available') ||
      msg.includes('Stock changed') ||
      msg.includes('Coupon usage limit');
    console.error('POST /orders failed:', error);
    res.status(isClientErr ? 400 : 500).json({ error: isClientErr ? msg : 'Unable to complete order right now.' });
  }
});

// 8. Public Order Tracking (Order Number + optional phone match)
router.get('/orders/track', rateLimit(30, 60000), async (req, res) => {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const rawPhone = String(req.query.phone || '').trim();
    if (!orderNumber) {
      res.status(400).json({ error: 'Please enter your Order ID (e.g., KB-20261208-1003).' });
      return;
    }

    const found = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (!found.length) {
      res.status(404).json({ error: 'No order found with that Order ID.' });
      return;
    }

    const order = found[0];
    if (rawPhone) {
      const normalized = normalizeBangladeshPhone(rawPhone);
      if (!normalized || normalized !== order.customerPhone) {
        res.status(403).json({ error: 'Phone number does not match this Order ID.' });
        return;
      }
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    // Redact sensitive full street address if phone wasn't verified
    res.json({
      order: {
        ...order,
        fullAddress: rawPhone ? order.fullAddress : `${order.area}, ${order.district}`,
        customerPhone: rawPhone
          ? order.customerPhone
          : `${order.customerPhone.slice(0, 4)}****${order.customerPhone.slice(-3)}`,
        adminNotes: null,
        items,
      },
    });
  } catch (error) {
    console.error('GET /orders/track failed:', error);
    res.status(500).json({ error: 'Unable to track order.' });
  }
});

// 9. Contact Form & Newsletter
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  phone: z.string().trim().max(25).optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  subject: z.string().trim().min(2, 'Subject is required').max(140),
  message: z.string().trim().min(5, 'Message is required').max(2000),
});

router.post('/contact', rateLimit(10, 60000), async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid form submission.' });
      return;
    }
    const [saved] = await db
      .insert(contactMessages)
      .values({
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .returning();

    await db.insert(notifications).values({
      type: 'contact_message',
      title: `New inquiry from ${parsed.data.name}`,
      message: parsed.data.subject,
      link: '/admin?tab=messages',
    });

    res.status(201).json({ id: saved.id, message: 'Message received. Our team will respond shortly.' });
  } catch (error) {
    console.error('POST /contact failed:', error);
    res.status(500).json({ error: 'Unable to send message right now.' });
  }
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z.string().trim().max(20).optional(),
});

router.post('/newsletter', rateLimit(15, 60000), async (req, res) => {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
      return;
    }
    await db
      .insert(newsletterSubscribers)
      .values({
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone || null,
      })
      .onConflictDoNothing({ target: newsletterSubscribers.email });

    res.status(201).json({ subscribed: true });
  } catch (error) {
    console.error('POST /newsletter failed:', error);
    res.status(500).json({ error: 'Unable to subscribe right now.' });
  }
});

export default router;
