import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { refreshTokens, roles, users, websiteSettings } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

// Runtime signing secret: prefers env var, otherwise loads/persists a CSPRNG secret in PostgreSQL
const JWT_SECRET_DB_KEY = 'jwt_signing_secret';
let activeJwtSecret =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16
    ? process.env.JWT_SECRET
    : crypto.randomBytes(32).toString('hex');

export async function initAuthSecret(): Promise<void> {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    activeJwtSecret = process.env.JWT_SECRET;
    return;
  }
  try {
    const existing = await db
      .select()
      .from(websiteSettings)
      .where(eq(websiteSettings.key, JWT_SECRET_DB_KEY))
      .limit(1);

    if (existing.length > 0) {
      const parsed = JSON.parse(existing[0].valueJson) as { secret?: string };
      if (parsed.secret && parsed.secret.length >= 32) {
        activeJwtSecret = parsed.secret;
        return;
      }
    }

    const generated = crypto.randomBytes(32).toString('hex');
    await db
      .insert(websiteSettings)
      .values({
        key: JWT_SECRET_DB_KEY,
        valueJson: JSON.stringify({ secret: generated, createdAt: new Date().toISOString() }),
      })
      .onConflictDoNothing({ target: websiteSettings.key });

    const confirmed = await db
      .select()
      .from(websiteSettings)
      .where(eq(websiteSettings.key, JWT_SECRET_DB_KEY))
      .limit(1);
    if (confirmed.length > 0) {
      const parsed = JSON.parse(confirmed[0].valueJson) as { secret?: string };
      if (parsed.secret && parsed.secret.length >= 32) {
        activeJwtSecret = parsed.secret;
        return;
      }
    }
    activeJwtSecret = generated;
  } catch (error) {
    console.error('Unable to load persisted JWT secret, keeping runtime secret:', error);
  }
}

const OWNER_ADMIN_EMAIL = (process.env.STORE_OWNER_EMAIL || 'kinboni.bd@gmail.com').toLowerCase().trim();
const ACCESS_TOKEN_TTL = '2h';
const REFRESH_TOKEN_DAYS = 14;

export interface AuthenticatedUser {
  id: number;
  uid: string;
  role: 'customer' | 'admin' | 'manager';
  fullName: string;
  phone: string | null;
  email: string | null;
  preferredLang: 'en' | 'bn';
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

interface JwtPayload {
  sub: number;
  uid: string;
  role: 'customer' | 'admin' | 'manager';
}

export function signAccessToken(user: AuthenticatedUser): string {
  const payload: JwtPayload = {
    sub: user.id,
    uid: user.uid,
    role: user.role,
  };
  return jwt.sign(payload, activeJwtSecret, { expiresIn: ACCESS_TOKEN_TTL });
}

export async function issueRefreshToken(userId: number): Promise<string> {
  const raw = crypto.randomBytes(36).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(raw).digest('hex');
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 86400000);
  await db.insert(refreshTokens).values({
    userId,
    tokenHash,
    expiresAt,
  });
  return raw;
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function getOrCreateFirebaseUser(params: {
  uid: string;
  email?: string | null;
  name?: string | null;
}): Promise<AuthenticatedUser> {
  const normalizedEmail = params.email ? params.email.toLowerCase().trim() : null;
  const isOwner = normalizedEmail === OWNER_ADMIN_EMAIL;
  const targetRole: 'admin' | 'customer' = isOwner ? 'admin' : 'customer';

  const roleRow = await db
    .select()
    .from(roles)
    .where(eq(roles.name, targetRole))
    .limit(1);

  const existingByUid = await db
    .select()
    .from(users)
    .where(eq(users.uid, params.uid))
    .limit(1);

  if (existingByUid.length > 0) {
    const existing = existingByUid[0];
    const resolvedRole = isOwner ? 'admin' : (existing.role as 'customer' | 'admin' | 'manager');
    const [updated] = await db
      .update(users)
      .set({
        email: normalizedEmail ?? existing.email,
        fullName: existing.fullName || params.name || 'KINBONI Customer',
        role: resolvedRole,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))
      .returning();

    return mapDbUser(updated);
  }

  // Upsert by uid to safely handle concurrent requests
  const [created] = await db
    .insert(users)
    .values({
      uid: params.uid,
      roleId: roleRow[0]?.id ?? null,
      role: targetRole,
      fullName: params.name || 'KINBONI Customer',
      email: normalizedEmail,
      preferredLang: 'en',
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        updatedAt: new Date(),
      },
    })
    .returning();

  return mapDbUser(created);
}

export function mapDbUser(u: typeof users.$inferSelect): AuthenticatedUser {
  return {
    id: u.id,
    uid: u.uid,
    role: (u.role as 'customer' | 'admin' | 'manager') || 'customer',
    fullName: u.fullName,
    phone: u.phone,
    email: u.email,
    preferredLang: u.preferredLang === 'bn' ? 'bn' : 'en',
  };
}

async function resolveBearerToken(token: string): Promise<AuthenticatedUser | null> {
  // 1. Try local JWT first
  try {
    const decoded = jwt.verify(token, activeJwtSecret) as unknown as JwtPayload;
    if (decoded && typeof decoded.sub === 'number') {
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, decoded.sub))
        .limit(1);
      if (rows.length > 0 && rows[0].isActive) {
        return mapDbUser(rows[0]);
      }
    }
  } catch {
    // Not a local JWT; try Firebase ID token below
  }

  // 2. Try Firebase Admin ID token verification
  try {
    const decodedFb = await adminAuth.verifyIdToken(token);
    return await getOrCreateFirebaseUser({
      uid: decodedFb.uid,
      email: decodedFb.email,
      name: decodedFb.name,
    });
  } catch {
    return null;
  }
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const user = await resolveBearerToken(token);
      if (user) {
        req.user = user;
      }
    }
  }
  next();
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const user = await resolveBearerToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
    return;
  }
  req.user = user;
  next();
}

export async function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'manager')) {
      res.status(403).json({ error: 'Administrator privileges are required.' });
      return;
    }
    next();
  });
}

// First-run Admin Setup / Claim & Passcode check (per securecoder-persona)
const ADMIN_HASH_KEY = 'admin_credential_hash';

export async function getAdminAuthStatus(): Promise<{
  envPasscodeConfigured: boolean;
  adminClaimed: boolean;
  needsFirstRunSetup: boolean;
}> {
  const envPasscodeConfigured = Boolean(
    process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0
  );
  const rows = await db
    .select()
    .from(websiteSettings)
    .where(eq(websiteSettings.key, ADMIN_HASH_KEY))
    .limit(1);
  const adminClaimed = rows.length > 0;
  return {
    envPasscodeConfigured,
    adminClaimed,
    needsFirstRunSetup: !envPasscodeConfigured && !adminClaimed,
  };
}

export async function getOrCreatePrimaryAdminUser(email = OWNER_ADMIN_EMAIL): Promise<AuthenticatedUser> {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, 'kinboni_primary_admin'))
    .limit(1);

  if (existing.length > 0) {
    return mapDbUser(existing[0]);
  }

  const adminRole = await db
    .select()
    .from(roles)
    .where(eq(roles.name, 'admin'))
    .limit(1);

  const [created] = await db
    .insert(users)
    .values({
      uid: 'kinboni_primary_admin',
      roleId: adminRole[0]?.id ?? null,
      role: 'admin',
      fullName: 'KINBONI Administrator',
      email,
      preferredLang: 'en',
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { role: 'admin', updatedAt: new Date() },
    })
    .returning();

  return mapDbUser(created);
}

export async function claimFirstRunAdminPassword(password: string, adminName?: string): Promise<AuthenticatedUser> {
  const status = await getAdminAuthStatus();
  if (!status.needsFirstRunSetup) {
    throw new Error('Admin account has already been configured.');
  }
  const hash = await hashPassword(password);
  await db
    .insert(websiteSettings)
    .values({
      key: ADMIN_HASH_KEY,
      valueJson: JSON.stringify({ hash, claimedAt: new Date().toISOString() }),
    })
    .onConflictDoNothing({ target: websiteSettings.key });

  const adminUser = await getOrCreatePrimaryAdminUser();
  if (adminName && adminName.trim()) {
    await db
      .update(users)
      .set({ fullName: adminName.trim(), updatedAt: new Date() })
      .where(eq(users.id, adminUser.id));
    adminUser.fullName = adminName.trim();
  }
  return adminUser;
}

export async function verifyAdminPasscode(password: string): Promise<boolean> {
  // Configured process.env.ADMIN_PASSWORD always overrides any claimed fallback hash
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPass);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const rows = await db
    .select()
    .from(websiteSettings)
    .where(eq(websiteSettings.key, ADMIN_HASH_KEY))
    .limit(1);
  if (!rows.length) return false;
  const parsed = JSON.parse(rows[0].valueJson) as { hash: string };
  return verifyPassword(password, parsed.hash);
}

// Simple in-memory sliding-window rate limiter with bounded memory pruning
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredRateBuckets(now: number): void {
  for (const [k, v] of rateBuckets) {
    if (v.resetAt <= now) {
      rateBuckets.delete(k);
    }
  }
}

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    if (rateBuckets.size > 500) {
      pruneExpiredRateBuckets(now);
    }
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}
