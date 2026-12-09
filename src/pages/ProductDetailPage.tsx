import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatBdt, getDiscountPercentage, getEffectivePriceBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';
import type { ProductDTO, ProductReviewDTO } from '../types/ecommerce.ts';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const { navigate, lang, addToCart, shippingZones, wishlistIds, toggleWishlist, user, notify } =
    useStore();
  const t = UI_TEXT[lang];

  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [reviews, setReviews] = useState<ProductReviewDTO[]>([]);
  const [related, setRelated] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<number>(0);
  const [quantity, setQuantity] = useState(1);

  const [revName, setRevName] = useState(user?.fullName || '');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<{
          product: ProductDTO;
          reviews: ProductReviewDTO[];
          related: ProductDTO[];
        }>(`/api/products/${encodeURIComponent(slug)}`);

        if (active) {
          setProduct(res.product);
          setReviews(res.reviews);
          setRelated(res.related);
          setActiveImageIdx(0);
          const defVar =
            res.product.variants.find((v) => v.isDefault && v.isActive) || res.product.variants[0];
          setSelectedVariantId(defVar?.id ?? 0);
          setQuantity(1);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Product not found.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    document.title = product.metaTitle || `${product.nameEn} | KINBONI (কিনবনি)`;
    const defVar = product.variants.find((v) => v.isDefault) || product.variants[0];
    const price = defVar
      ? getEffectivePriceBdt(defVar.regularPriceBdt, defVar.discountPriceBdt)
      : product.basePriceBdt;

    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.nameEn,
      description: product.shortDescEn,
      image: product.images.map((i) => window.location.origin + i.url),
      brand: { '@type': 'Brand', name: 'KINBONI' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BDT',
        price: String(price),
        availability:
          product.totalStock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'kinboni-product-jsonld';
    script.textContent = JSON.stringify(ld);
    document.getElementById('kinboni-product-jsonld')?.remove();
    document.head.appendChild(script);
    return () => {
      document.getElementById('kinboni-product-jsonld')?.remove();
    };
  }, [product]);

  if (loading) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-square bg-[#EAF2E2] rounded-3xl animate-pulse" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-2/3 bg-[#EAF2E2] rounded animate-pulse" />
            <div className="h-6 w-1/3 bg-[#EAF2E2] rounded animate-pulse" />
            <div className="h-32 bg-[#EAF2E2] rounded animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-3xl text-[#072516]">Product not found</h1>
        <p className="text-sm text-[#3E5647]">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-2.5 bg-[#0F4228] text-[#F5F9F0] text-sm font-semibold rounded-full"
        >
          Return to Shop
        </button>
      </main>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const regular = activeVariant?.regularPriceBdt ?? product.basePriceBdt;
  const discount = activeVariant?.discountPriceBdt ?? product.discountPriceBdt;
  const effective = getEffectivePriceBdt(regular, discount);
  const pct = getDiscountPercentage(regular, discount);
  const inStock = (activeVariant?.stockQuantity ?? 0) > 0;
  const activeImg = product.images[activeImageIdx] || product.images[0];
  const name = pickLang(lang, product.nameEn, product.nameBn);
  const isWishlisted = wishlistIds.includes(product.id);

  const handleBuyNow = async () => {
    if (!activeVariant || !inStock) return;
    await addToCart(product.id, activeVariant.id, quantity, false);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setSubmittingRev(true);
    try {
      const res = await apiRequest<{ review: ProductReviewDTO }>(
        `/api/products/${product.id}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            authorName: revName.trim(),
            authorLocation: revLocation.trim() || undefined,
            rating: revRating,
            comment: revComment.trim(),
          }),
        }
      );
      setReviews((prev) => [res.review, ...prev]);
      setRevComment('');
      notify(lang === 'bn' ? 'আপনার রিভিউ জমা হয়েছে।' : 'Thank you for your review!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingRev(false);
    }
  };

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 space-y-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-[13px] text-[#3E5647] flex flex-wrap items-center gap-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-[#9A6F22]"
        >
          {lang === 'bn' ? 'হোম' : 'Home'}
        </a>
        <span aria-hidden="true">/</span>
        {product.categorySlug && (
          <>
            <a
              href={`/category/${product.categorySlug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/category/${product.categorySlug}`);
              }}
              className="hover:text-[#9A6F22]"
            >
              {pickLang(lang, product.categoryNameEn, product.categoryNameBn)}
            </a>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-[#072516] font-semibold">{name}</span>
      </nav>

      {/* Main PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
          <div className="relative aspect-square bg-[#EAF2E2] rounded-3xl overflow-hidden border border-[#0F4228]/10 shadow-sm">
            {activeImg && (
              <img
                src={activeImg.url}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            {pct > 0 && inStock && (
              <span className="absolute top-4 left-4 bg-[#C49642] text-[#072516] text-xs font-bold px-3 py-1 rounded-full">
                {lang === 'bn' ? `${pct}% ছাড়` : `Save ${pct}%`}
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 px-3.5 py-2 bg-white/92 backdrop-blur-xs border border-[#0F4228]/12 rounded-full text-xs font-semibold text-[#072516] inline-flex items-center gap-1.5 hover:border-[#C49642]"
            >
              <ZoomIn className="w-4 h-4" />
              <span>{lang === 'bn' ? 'বড় করে দেখুন' : 'Zoom'}</span>
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View product image ${idx + 1}`}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-colors ${
                    idx === activeImageIdx ? 'border-[#C49642]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={`${name} thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase Card */}
        <div className="lg:col-span-6 bg-white border border-[#0F4228]/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_8px_28px_rgba(7,37,22,0.04)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#3E5647]">
              <span className="font-semibold text-[#9A6F22]">
                {pickLang(lang, product.categoryNameEn, product.categoryNameBn)}
                {product.isSampleData && ` · ${t.samplePrice}`}
              </span>
              {reviews.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[#072516] font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#C49642] text-[#C49642]" />
                  {product.averageRating.toFixed(1)} ({reviews.length})
                </span>
              )}
            </div>

            <h1 className="font-serif-display text-[28px] sm:text-[36px] font-bold text-[#072516] leading-tight">
              {name}
            </h1>
            <p className="text-[14.5px] text-[#3E5647] leading-relaxed">
              {pickLang(lang, product.shortDescEn, product.shortDescBn)}
            </p>
          </div>

          <div className="py-4 border-y border-[#0F4228]/10 flex flex-wrap items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-[30px] font-bold text-[#0F4228]">
                {formatBdt(effective, lang)}
              </span>
              {pct > 0 && (
                <>
                  <span className="text-base text-[#6B8072] line-through">
                    {formatBdt(regular, lang)}
                  </span>
                  <span className="text-xs font-bold text-[#9A6F22]">
                    {t.save} {pct}%
                  </span>
                </>
              )}
            </div>
            <div className="text-xs font-semibold">
              {inStock ? (
                <span className="text-[#0F4228] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#1E7A46]" />
                  {t.inStock} ({activeVariant?.stockQuantity}{' '}
                  {lang === 'bn' ? 'টি উপলব্ধ' : 'available'})
                </span>
              ) : (
                <span className="text-[#B91C1C]">{t.outOfStock}</span>
              )}
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#072516]">
              {lang === 'bn' ? 'ওজন / প্যাক নির্বাচন করুন' : 'Select Weight / Package'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.variants
                .filter((v) => v.isActive)
                .map((v) => {
                  const vPrice = getEffectivePriceBdt(v.regularPriceBdt, v.discountPriceBdt);
                  const selected = v.id === activeVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-colors ${
                        selected
                          ? 'border-[#0F4228] bg-[#0F4228] text-[#F5F9F0]'
                          : 'border-[#0F4228]/15 bg-[#F5F9F0] text-[#072516] hover:border-[#C49642]'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        {pickLang(lang, v.labelEn, v.labelBn)}
                      </div>
                      <div
                        className={`text-xs font-mono tabular-nums mt-0.5 ${
                          selected ? 'text-[#D4AC5A]' : 'text-[#3E5647]'
                        }`}
                      >
                        {formatBdt(vPrice, lang)}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#0F4228]/15 rounded-full bg-[#F5F9F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#072516] hover:bg-[#EAF2E2] rounded-l-full"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-mono tabular-nums font-bold">{quantity}</span>
                <button
                  type="button"
                  disabled={!activeVariant || quantity >= activeVariant.stockQuantity}
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariant?.stockQuantity ?? 10, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-3 text-[#072516] hover:bg-[#EAF2E2] rounded-r-full disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock || !activeVariant}
                onClick={() => activeVariant && addToCart(product.id, activeVariant.id, quantity, true)}
                className="flex-1 py-3 px-5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t.addToCart}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`p-3 rounded-full border transition-colors ${
                  isWishlisted
                    ? 'border-[#C49642] text-[#C49642] bg-[#FAF4E6]'
                    : 'border-[#0F4228]/15 text-[#072516] hover:border-[#C49642]'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock || !activeVariant}
              onClick={handleBuyNow}
              className="w-full py-3 px-5 bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold rounded-full transition-colors disabled:opacity-50"
            >
              {t.buyNow} — {t.codBadge}
            </button>
          </div>

          {/* Delivery Summary */}
          <div className="bg-[#F5F9F0] border border-[#0F4228]/10 rounded-2xl p-4 space-y-2 text-xs text-[#3E5647]">
            <div className="flex items-center gap-2 text-[#072516] font-bold">
              <Truck className="w-4 h-4 text-[#0F4228]" />
              <span>{lang === 'bn' ? 'ডেলিভারি তথ্য (বাংলাদেশ)' : 'Bangladesh Delivery Estimates'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {shippingZones.map((z) => (
                <div key={z.id} className="bg-white border border-[#0F4228]/10 rounded-xl p-2.5">
                  <div className="font-semibold text-[#072516]">{pickLang(lang, z.nameEn, z.nameBn)}</div>
                  <div className="tabular-nums text-[#0F4228] font-bold mt-0.5">
                    {formatBdt(z.chargeBdt, lang)} · {pickLang(lang, z.estimatedDaysEn, z.estimatedDaysBn)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Product Details & Specifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-7 bg-white border border-[#0F4228]/10 rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="font-serif-display text-2xl font-bold text-[#072516]">
            {lang === 'bn' ? 'পণ্যের বিবরণ' : 'About This Product'}
          </h2>
          <p className="text-sm sm:text-base text-[#3E5647] leading-relaxed whitespace-pre-line">
            {pickLang(lang, product.descriptionEn, product.descriptionBn)}
          </p>

          {(product.storageInfoEn || product.storageInfoBn) && (
            <div className="pt-4 border-t border-[#0F4228]/10 space-y-1">
              <h3 className="text-sm font-bold text-[#072516]">
                {lang === 'bn' ? 'সংরক্ষণ নির্দেশিকা' : 'Storage Instructions'}
              </h3>
              <p className="text-sm text-[#3E5647]">
                {pickLang(lang, product.storageInfoEn, product.storageInfoBn)}
              </p>
            </div>
          )}

          {(product.originInfoEn || product.originInfoBn) && (
            <div className="pt-4 border-t border-[#0F4228]/10 space-y-1">
              <h3 className="text-sm font-bold text-[#072516]">
                {lang === 'bn' ? 'উৎস ও ব্যাচ নোট' : 'Sourcing & Catalog Note'}
              </h3>
              <p className="text-xs text-[#3E5647]">
                {pickLang(lang, product.originInfoEn, product.originInfoBn)}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#0F4228]/10 rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold text-[#072516]">
            {lang === 'bn' ? 'বৈশিষ্ট্যসমূহ' : 'Specifications'}
          </h2>
          <dl className="divide-y divide-[#0F4228]/10 text-sm">
            {product.specifications.map((spec, idx) => (
              <div key={idx} className="py-3 flex justify-between gap-4">
                <dt className="text-[#3E5647]">{pickLang(lang, spec.labelEn, spec.labelBn)}</dt>
                <dd className="text-[#072516] font-semibold text-right">
                  {pickLang(lang, spec.valueEn, spec.valueBn)}
                </dd>
              </div>
            ))}
            {activeVariant && (
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#3E5647]">SKU</dt>
                <dd className="font-mono text-xs text-[#072516]">{activeVariant.sku}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {/* Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif-display text-2xl font-bold text-[#072516]">
            {lang === 'bn' ? `গ্রাহকদের রিভিউ (${reviews.length})` : `Customer Reviews (${reviews.length})`}
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#3E5647] bg-white border border-[#0F4228]/10 rounded-2xl p-6">
              {lang === 'bn'
                ? 'এই পণ্যে এখনো কোনো রিভিউ নেই। প্রথম রিভিউ লিখুন।'
                : 'No reviews yet for this item. Be the first to share your experience.'}
            </p>
          ) : (
            <div className="space-y-3.5">
              {reviews.map((rev) => (
                <article key={rev.id} className="bg-white border border-[#0F4228]/10 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-[#072516]">{rev.authorName}</span>
                      {rev.authorLocation && (
                        <span className="text-xs text-[#3E5647]"> · {rev.authorLocation}</span>
                      )}
                      {rev.isVerifiedPurchase && (
                        <span className="text-xs text-[#0F4228] font-semibold"> · Verified Order</span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 text-[#C49642]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'text-[#DCE5D7]'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#3E5647] leading-relaxed">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4"
          >
            <h3 className="font-serif-display text-xl font-bold text-[#072516]">
              {lang === 'bn' ? 'আপনার মতামত লিখুন' : 'Write a Review'}
            </h3>
            <div>
              <label htmlFor="rev-name" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
              </label>
              <input
                id="rev-name"
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <div>
              <label htmlFor="rev-loc" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'শহর / এলাকা' : 'City / Area'}
              </label>
              <input
                id="rev-loc"
                type="text"
                value={revLocation}
                onChange={(e) => setRevLocation(e.target.value)}
                placeholder="Dhaka, Chattogram..."
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <div>
              <span className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'রেটিং' : 'Rating'}
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 text-[#C49642]"
                  >
                    <Star className={`w-5 h-5 ${star <= revRating ? 'fill-current' : 'text-[#DCE5D7]'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="rev-comment" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'মন্তব্য *' : 'Comment *'}
              </label>
              <textarea
                id="rev-comment"
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingRev}
              className="w-full py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full"
            >
              {submittingRev ? '...' : lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#072516]">
            {lang === 'bn' ? 'আরও দেখতে পারেন' : 'Related Products'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Image Zoom */}
      {zoomOpen && activeImg && (
        <div
          className="fixed inset-0 z-50 bg-[#072516]/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product image"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoomed image"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white text-[#072516] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImg.url}
            alt={name}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain"
          />
        </div>
      )}
    </main>
  );
};
