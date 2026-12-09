import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  activityLogs,
  banners,
  categories,
  productImages,
  products,
  productVariants,
  reviews,
  shippingZones,
} from '../db/schema.ts';
import type {
  BannerDTO,
  CategoryDTO,
  ProductDTO,
  ProductSpecification,
  ShippingZoneDTO,
} from '../types/ecommerce.ts';
import { getEffectivePriceBdt } from '../lib/commerce.ts';

export async function logActivity(params: {
  actorUserId?: number | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: unknown;
}): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      actorUserId: params.actorUserId ?? null,
      actorName: params.actorName,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
      detailsJson: params.details ? JSON.stringify(params.details) : null,
    });
  } catch (error) {
    console.error('Failed to record activity log:', error);
  }
}

export async function listCategories(onlyVisible = true): Promise<CategoryDTO[]> {
  try {
    const catRows = await db
      .select()
      .from(categories)
      .where(onlyVisible ? eq(categories.isVisible, true) : undefined)
      .orderBy(asc(categories.sortOrder), asc(categories.id));

    const prodCounts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(onlyVisible ? eq(products.isPublished, true) : undefined)
      .groupBy(products.categoryId);

    const countMap = new Map(prodCounts.map((r) => [r.categoryId, r.count]));

    return catRows.map((c) => ({
      id: c.id,
      nameEn: c.nameEn,
      nameBn: c.nameBn,
      slug: c.slug,
      descriptionEn: c.descriptionEn,
      descriptionBn: c.descriptionBn,
      imageUrl: c.imageUrl,
      isVisible: c.isVisible,
      sortOrder: c.sortOrder,
      productCount: countMap.get(c.id) ?? 0,
    }));
  } catch (error) {
    console.error('listCategories query failed:', error);
    throw new Error('Unable to load categories right now.', { cause: error });
  }
}

export async function listBanners(onlyActive = true): Promise<BannerDTO[]> {
  try {
    const rows = await db
      .select()
      .from(banners)
      .where(onlyActive ? eq(banners.isActive, true) : undefined)
      .orderBy(asc(banners.sortOrder), asc(banners.id));

    return rows.map((b) => ({
      id: b.id,
      placement: b.placement === 'promo' ? 'promo' : 'hero',
      titleEn: b.titleEn,
      titleBn: b.titleBn,
      subtitleEn: b.subtitleEn,
      subtitleBn: b.subtitleBn,
      ctaLabelEn: b.ctaLabelEn,
      ctaLabelBn: b.ctaLabelBn,
      ctaLink: b.ctaLink,
      imageUrl: b.imageUrl,
      isActive: b.isActive,
      sortOrder: b.sortOrder,
    }));
  } catch (error) {
    console.error('listBanners query failed:', error);
    throw new Error('Unable to load banners right now.', { cause: error });
  }
}

export async function listShippingZones(onlyActive = true): Promise<ShippingZoneDTO[]> {
  try {
    const rows = await db
      .select()
      .from(shippingZones)
      .where(onlyActive ? eq(shippingZones.isActive, true) : undefined)
      .orderBy(asc(shippingZones.sortOrder), asc(shippingZones.id));

    return rows.map((z) => ({
      id: z.id,
      nameEn: z.nameEn,
      nameBn: z.nameBn,
      code: z.code,
      districts: safeParseJson<string[]>(z.districtsJson, []),
      chargeBdt: z.chargeBdt,
      freeShippingMinBdt: z.freeShippingMinBdt,
      estimatedDaysEn: z.estimatedDaysEn,
      estimatedDaysBn: z.estimatedDaysBn,
      isActive: z.isActive,
      sortOrder: z.sortOrder,
    }));
  } catch (error) {
    console.error('listShippingZones query failed:', error);
    throw new Error('Unable to load shipping zones right now.', { cause: error });
  }
}

export async function enrichProducts(
  productRows: (typeof products.$inferSelect)[]
): Promise<ProductDTO[]> {
  if (productRows.length === 0) return [];
  const productIds = productRows.map((p) => p.id);
  const categoryIds = Array.from(new Set(productRows.map((p) => p.categoryId)));

  const [catRows, variantRows, imageRows, reviewStats] = await Promise.all([
    db.select().from(categories).where(inArray(categories.id, categoryIds)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.weightGrams), asc(productVariants.id)),
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select({
        productId: reviews.productId,
        avg: sql<number>`COALESCE(AVG(${reviews.rating})::float, 0)`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(reviews)
      .where(and(inArray(reviews.productId, productIds), eq(reviews.isApproved, true)))
      .groupBy(reviews.productId),
  ]);

  const catMap = new Map(catRows.map((c) => [c.id, c]));
  const variantMap = new Map<number, (typeof productVariants.$inferSelect)[]>();
  for (const v of variantRows) {
    const arr = variantMap.get(v.productId) ?? [];
    arr.push(v);
    variantMap.set(v.productId, arr);
  }

  const imageMap = new Map<number, (typeof productImages.$inferSelect)[]>();
  for (const img of imageRows) {
    const arr = imageMap.get(img.productId) ?? [];
    arr.push(img);
    imageMap.set(img.productId, arr);
  }

  const ratingMap = new Map(reviewStats.map((r) => [r.productId, r]));

  return productRows.map((p) => {
    const cat = catMap.get(p.categoryId);
    const pVariants = variantMap.get(p.id) ?? [];
    const pImages = imageMap.get(p.id) ?? [];
    const rStat = ratingMap.get(p.id);
    const totalStock = pVariants
      .filter((v) => v.isActive)
      .reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);

    return {
      id: p.id,
      categoryId: p.categoryId,
      categoryNameEn: cat?.nameEn,
      categoryNameBn: cat?.nameBn,
      categorySlug: cat?.slug,
      nameEn: p.nameEn,
      nameBn: p.nameBn,
      slug: p.slug,
      shortDescEn: p.shortDescEn,
      shortDescBn: p.shortDescBn,
      descriptionEn: p.descriptionEn,
      descriptionBn: p.descriptionBn,
      basePriceBdt: p.basePriceBdt,
      discountPriceBdt: p.discountPriceBdt,
      originInfoEn: p.originInfoEn,
      originInfoBn: p.originInfoBn,
      storageInfoEn: p.storageInfoEn,
      storageInfoBn: p.storageInfoBn,
      specifications: safeParseJson<ProductSpecification[]>(p.specificationsJson, []),
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
      isSampleData: p.isSampleData,
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      variants: pVariants.map((v) => ({
        id: v.id,
        productId: v.productId,
        sku: v.sku,
        labelEn: v.labelEn,
        labelBn: v.labelBn,
        weightGrams: v.weightGrams,
        regularPriceBdt: v.regularPriceBdt,
        discountPriceBdt: v.discountPriceBdt,
        stockQuantity: v.stockQuantity,
        lowStockThreshold: v.lowStockThreshold,
        isDefault: v.isDefault,
        isActive: v.isActive,
      })),
      images: pImages.map((img) => ({
        id: img.id,
        productId: img.productId,
        url: img.url,
        altEn: img.altEn,
        altBn: img.altBn,
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
      })),
      averageRating: rStat ? Number(rStat.avg.toFixed(1)) : 0,
      reviewCount: rStat?.count ?? 0,
      totalStock,
    };
  });
}

export async function queryCatalogProducts(filters: {
  includeUnpublished?: boolean;
  categorySlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: ProductDTO[]; total: number; page: number; totalPages: number }> {
  try {
    const conditions = [];
    if (!filters.includeUnpublished) {
      conditions.push(eq(products.isPublished, true));
    }
    if (filters.categorySlug) {
      const cat = await db
        .select()
        .from(categories)
        .where(eq(categories.slug, filters.categorySlug))
        .limit(1);
      if (!cat.length) {
        return { items: [], total: 0, page: 1, totalPages: 1 };
      }
      conditions.push(eq(products.categoryId, cat[0].id));
    }
    if (filters.featured) conditions.push(eq(products.isFeatured, true));
    if (filters.bestSeller) conditions.push(eq(products.isBestSeller, true));
    if (filters.newArrival) conditions.push(eq(products.isNewArrival, true));

    const rows = await db
      .select()
      .from(products)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(products.isFeatured), desc(products.createdAt));

    let enriched = await enrichProducts(rows);

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      enriched = enriched.filter(
        (p) =>
          p.nameEn.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.shortDescEn.toLowerCase().includes(q) ||
          p.shortDescBn.toLowerCase().includes(q) ||
          (p.categoryNameEn?.toLowerCase().includes(q) ?? false) ||
          (p.categoryNameBn?.toLowerCase().includes(q) ?? false)
      );
    }

    if (typeof filters.minPrice === 'number' && Number.isFinite(filters.minPrice)) {
      enriched = enriched.filter((p) => {
        const eff = getEffectivePriceBdt(p.basePriceBdt, p.discountPriceBdt);
        return eff >= filters.minPrice!;
      });
    }

    if (typeof filters.maxPrice === 'number' && Number.isFinite(filters.maxPrice)) {
      enriched = enriched.filter((p) => {
        const eff = getEffectivePriceBdt(p.basePriceBdt, p.discountPriceBdt);
        return eff <= filters.maxPrice!;
      });
    }

    if (filters.inStockOnly) {
      enriched = enriched.filter((p) => p.totalStock > 0);
    }

    switch (filters.sort) {
      case 'price_asc':
        enriched.sort(
          (a, b) =>
            getEffectivePriceBdt(a.basePriceBdt, a.discountPriceBdt) -
            getEffectivePriceBdt(b.basePriceBdt, b.discountPriceBdt)
        );
        break;
      case 'price_desc':
        enriched.sort(
          (a, b) =>
            getEffectivePriceBdt(b.basePriceBdt, b.discountPriceBdt) -
            getEffectivePriceBdt(a.basePriceBdt, a.discountPriceBdt)
        );
        break;
      case 'best_selling':
        enriched.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
        break;
      case 'newest':
        enriched.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || b.id - a.id);
        break;
      default:
        enriched.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.id - b.id);
    }

    const total = enriched.length;
    const limit = Math.max(1, Math.min(50, filters.limit ?? 24));
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.max(1, Math.min(totalPages, filters.page ?? 1));
    const start = (page - 1) * limit;

    return {
      items: enriched.slice(start, start + limit),
      total,
      page,
      totalPages,
    };
  } catch (error) {
    console.error('queryCatalogProducts failed:', error);
    throw new Error('Unable to load products right now.', { cause: error });
  }
}

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
