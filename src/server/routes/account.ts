import crypto from 'crypto';
import { Router } from 'express';
import { and, desc, eq, inArray, ne, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  addresses,
  orderItems,
  orders,
  products,
  refreshTokens,
  roles,
  users,
  wishlists,
} from '../../db/schema.ts';
import { ensureSeeded } from '../../db/seed.ts';
import { normalizeBangladeshPhone } from '../../lib/commerce.ts';
import {
  hashPassword,
  hashToken,
  issueRefreshToken,
  mapDbUser,
  rateLimit,
  requireAuth,
  signAccessToken,
  verifyPassword,
  type AuthRequest,
} from '../auth.ts';
import { enrichProducts } from '../catalogService.ts';
import { isPgErrorCode, parsePositiveIntId } from '../validation.ts';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(10, 'Valid Bangladesh phone number required').max(20),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

router.post('/auth/register', rateLimit(15, 60000), async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const phone = normalizeBangladeshPhone(parsed.data.phone);
    if (!phone) {
      res.status(400).json({ error: 'Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).' });
      return;
    }

    const email = parsed.data.email ? parsed.data.email.toLowerCase().trim() : null;

    const existing = await db
      .select()
      .from(users)
      .where(email ? or(eq(users.phone, phone), eq(users.email, email)) : eq(users.phone, phone))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this phone number or email already exists.' });
      return;
    }

    const customerRole = await db
      .select()
      .from(roles)
      .where(eq(roles.name, 'customer'))
      .limit(1);

    const passwordHash = await hashPassword(parsed.data.password);
    const uid = `local_${crypto.randomUUID()}`;

    const [created] = await db
      .insert(users)
      .values({
        uid,
        roleId: customerRole[0]?.id ?? null,
        role: 'customer',
        fullName: parsed.data.fullName,
        phone,
        email,
        passwordHash,
        preferredLang: 'en',
        isActive: true,
      })
      .returning();

    const authUser = mapDbUser(created);
    const accessToken = signAccessToken(authUser);
    const refreshToken = await issueRefreshToken(authUser.id);

    res.status(201).json({
      user: authUser,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'An account with this phone number or email already exists.' });
      return;
    }
    console.error('POST /auth/register failed:', error);
    res.status(500).json({ error: 'Unable to register account right now.' });
  }
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Phone number or email is required').max(120),
  password: z.string().min(1, 'Password is required').max(100),
});

router.post('/auth/login', rateLimit(20, 60000), async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter your phone/email and password.' });
      return;
    }

    const rawId = parsed.data.identifier.trim();
    const normalizedPhone = normalizeBangladeshPhone(rawId);
    const emailCandidate = rawId.toLowerCase();

    const found = await db
      .select()
      .from(users)
      .where(
        normalizedPhone
          ? or(eq(users.phone, normalizedPhone), eq(users.email, emailCandidate))
          : eq(users.email, emailCandidate)
      )
      .limit(1);

    if (!found.length || !found[0].passwordHash || !found[0].isActive) {
      res.status(401).json({ error: 'Invalid credentials. Please check your phone/email and password.' });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, found[0].passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials. Please check your phone/email and password.' });
      return;
    }

    const authUser = mapDbUser(found[0]);
    const accessToken = signAccessToken(authUser);
    const refreshToken = await issueRefreshToken(authUser.id);

    res.json({
      user: authUser,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('POST /auth/login failed:', error);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.post('/auth/refresh', async (req, res) => {
  try {
    const rawToken = String(req.body?.refreshToken || '').trim();
    if (!rawToken) {
      res.status(401).json({ error: 'Refresh token missing.' });
      return;
    }
    const tokenHash = hashToken(rawToken);
    const rows = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    if (!rows.length || rows[0].revokedAt || new Date(rows[0].expiresAt) < new Date()) {
      res.status(401).json({ error: 'Refresh token expired or revoked.' });
      return;
    }

    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.id, rows[0].userId))
      .limit(1);

    if (!userRows.length || !userRows[0].isActive) {
      res.status(401).json({ error: 'Account unavailable.' });
      return;
    }

    // Rotate refresh token
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, rows[0].id));

    const authUser = mapDbUser(userRows[0]);
    const accessToken = signAccessToken(authUser);
    const newRefreshToken = await issueRefreshToken(authUser.id);

    res.json({ user: authUser, accessToken, refreshToken: newRefreshToken });
  } catch (error) {
    console.error('POST /auth/refresh failed:', error);
    res.status(500).json({ error: 'Unable to refresh session.' });
  }
});

router.post('/auth/logout', async (req, res) => {
  try {
    const rawToken = String(req.body?.refreshToken || '').trim();
    if (rawToken) {
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.tokenHash, hashToken(rawToken)));
    }
    res.json({ loggedOut: true });
  } catch (error) {
    console.error('POST /auth/logout failed:', error);
    res.status(500).json({ error: 'Logout failed.' });
  }
});

// OTP-ready endpoint: clearly reports when external Bangladesh SMS gateway credentials are not configured
router.post('/auth/otp/request', rateLimit(5, 60000), async (req, res) => {
  const phone = normalizeBangladeshPhone(String(req.body?.phone || ''));
  if (!phone) {
    res.status(400).json({ error: 'Enter a valid Bangladesh mobile number (01XXXXXXXXX).' });
    return;
  }
  const configured = Boolean(process.env.SMS_GATEWAY_PROVIDER && process.env.SMS_GATEWAY_API_KEY);
  if (!configured) {
    res.status(501).json({
      configured: false,
      error:
        'SMS OTP gateway is ready in the database schema but not configured with SMS provider credentials yet. Please sign in with password or Google.',
    });
    return;
  }
  res.json({ configured: true, message: 'OTP dispatch requested.' });
});

router.get('/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).optional().nullable(),
  preferredLang: z.enum(['en', 'bn']).optional(),
});

router.patch('/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile details.' });
      return;
    }

    let normalizedPhone = req.user!.phone;
    if (parsed.data.phone && parsed.data.phone.trim()) {
      const p = normalizeBangladeshPhone(parsed.data.phone);
      if (!p) {
        res.status(400).json({ error: 'Invalid Bangladesh phone number.' });
        return;
      }
      normalizedPhone = p;
    }

    if (normalizedPhone && normalizedPhone !== req.user!.phone) {
      const conflict = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.phone, normalizedPhone), ne(users.id, req.user!.id)))
        .limit(1);
      if (conflict.length > 0) {
        res.status(409).json({ error: 'This phone number is already linked to another account.' });
        return;
      }
    }

    const [updated] = await db
      .update(users)
      .set({
        fullName: parsed.data.fullName,
        phone: normalizedPhone,
        preferredLang: parsed.data.preferredLang ?? req.user!.preferredLang,
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.user!.id))
      .returning();

    res.json({ user: mapDbUser(updated) });
  } catch (error) {
    if (isPgErrorCode(error, '23505')) {
      res.status(409).json({ error: 'This phone number is already linked to another account.' });
      return;
    }
    console.error('PATCH /auth/profile failed:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

router.post('/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' });
      return;
    }
    const [u] = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (u.passwordHash) {
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: 'Current password is required.' });
        return;
      }
      const ok = await verifyPassword(parsed.data.currentPassword, u.passwordHash);
      if (!ok) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await db
      .update(users)
      .set({ passwordHash: newHash, updatedAt: new Date() })
      .where(eq(users.id, u.id));

    res.json({ updated: true });
  } catch (error) {
    console.error('POST /auth/change-password failed:', error);
    res.status(500).json({ error: 'Unable to update password.' });
  }
});

// Addresses CRUD
const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(10).max(20),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  fullAddress: z.string().trim().min(5).max(400),
  deliveryInstructions: z.string().trim().max(300).optional().nullable(),
  isDefault: z.boolean().optional(),
});

router.get('/account/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, req.user!.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
    res.json({ addresses: rows });
  } catch (error) {
    console.error('GET /account/addresses failed:', error);
    res.status(500).json({ error: 'Unable to load addresses.' });
  }
});

router.post('/account/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address.' });
      return;
    }
    const phone = normalizeBangladeshPhone(parsed.data.phone);
    if (!phone) {
      res.status(400).json({ error: 'Invalid Bangladesh phone number.' });
      return;
    }

    if (parsed.data.isDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, req.user!.id));
    }

    const [created] = await db
      .insert(addresses)
      .values({
        userId: req.user!.id,
        label: parsed.data.label,
        fullName: parsed.data.fullName,
        phone,
        district: parsed.data.district,
        area: parsed.data.area,
        fullAddress: parsed.data.fullAddress,
        deliveryInstructions: parsed.data.deliveryInstructions || null,
        isDefault: Boolean(parsed.data.isDefault),
      })
      .returning();

    res.status(201).json({ address: created });
  } catch (error) {
    console.error('POST /account/addresses failed:', error);
    res.status(500).json({ error: 'Unable to save address.' });
  }
});

router.delete('/account/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid address ID.' });
      return;
    }
    const deleted = await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, req.user!.id)))
      .returning({ id: addresses.id });
    if (!deleted.length) {
      res.status(404).json({ error: 'Address not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /account/addresses failed:', error);
    res.status(500).json({ error: 'Unable to delete address.' });
  }
});

// Wishlist CRUD
router.get('/account/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const wRows = await db
      .select()
      .from(wishlists)
      .where(eq(wishlists.userId, req.user!.id))
      .orderBy(desc(wishlists.createdAt));

    if (!wRows.length) {
      res.json({ productIds: [], products: [] });
      return;
    }

    const prodIds = wRows.map((w) => w.productId);
    const prodRows = await db
      .select()
      .from(products)
      .where(inArray(products.id, prodIds));

    const enriched = await enrichProducts(prodRows);
    res.json({ productIds: prodIds, products: enriched });
  } catch (error) {
    console.error('GET /account/wishlist failed:', error);
    res.status(500).json({ error: 'Unable to load wishlist.' });
  }
});

router.post('/account/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const productId = parsePositiveIntId(req.body?.productId);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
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
    await db
      .insert(wishlists)
      .values({ userId: req.user!.id, productId })
      .onConflictDoNothing();
    res.status(201).json({ saved: true });
  } catch (error) {
    console.error('POST /account/wishlist failed:', error);
    res.status(500).json({ error: 'Unable to update wishlist.' });
  }
});

router.delete('/account/wishlist/:productId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const productId = parsePositiveIntId(req.params.productId);
    if (!productId) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    await db
      .delete(wishlists)
      .where(and(eq(wishlists.userId, req.user!.id), eq(wishlists.productId, productId)));
    res.json({ removed: true });
  } catch (error) {
    console.error('DELETE /account/wishlist failed:', error);
    res.status(500).json({ error: 'Unable to remove wishlist item.' });
  }
});

// Customer Order History
router.get('/account/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const matchCondition = req.user!.phone
      ? or(eq(orders.userId, req.user!.id), eq(orders.customerPhone, req.user!.phone))
      : eq(orders.userId, req.user!.id);

    const orderRows = await db
      .select()
      .from(orders)
      .where(matchCondition)
      .orderBy(desc(orders.createdAt));

    if (!orderRows.length) {
      res.json({ orders: [] });
      return;
    }

    const orderIds = orderRows.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrder = new Map<number, (typeof orderItems.$inferSelect)[]>();
    for (const it of items) {
      const list = itemsByOrder.get(it.orderId) ?? [];
      list.push(it);
      itemsByOrder.set(it.orderId, list);
    }

    res.json({
      orders: orderRows.map((o) => ({
        ...o,
        adminNotes: null,
        items: itemsByOrder.get(o.id) ?? [],
      })),
    });
  } catch (error) {
    console.error('GET /account/orders failed:', error);
    res.status(500).json({ error: 'Unable to load order history.' });
  }
});

export default router;
