import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatBdt, getDiscountPercentage, getEffectivePriceBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';
import type { ProductDTO } from '../types/ecommerce.ts';

interface ProductCardProps {
  product: ProductDTO;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, lang, addToCart, wishlistIds, toggleWishlist, setQuickViewProduct } = useStore();
  const t = UI_TEXT[lang];
  const [imgError, setImgError] = useState(false);
  const [busyAction, setBusyAction] = useState<'add' | 'order' | null>(null);

  const activeVariants = useMemo(
    () => product.variants.filter((v) => v.isActive),
    [product.variants],
  );

  const defaultVariant =
    activeVariants.find((v) => v.isDefault) || activeVariants[0] || product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    defaultVariant?.id ?? null,
  );

  const activeVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || defaultVariant;

  const regularPrice = activeVariant?.regularPriceBdt ?? product.basePriceBdt;
  const discountPrice = activeVariant?.discountPriceBdt ?? product.discountPriceBdt;
  const effectivePrice = getEffectivePriceBdt(regularPrice, discountPrice);
  const discountPct = getDiscountPercentage(regularPrice, discountPrice);
  const savingsBdt = Math.max(0, regularPrice - effectivePrice);
  const inStock = (activeVariant?.stockQuantity ?? product.totalStock) > 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImage = product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';
  const name = pickLang(lang, product.nameEn, product.nameBn);
  const categoryLabel =
    product.categoryNameEn || product.categoryNameBn
      ? pickLang(lang, product.categoryNameEn || '', product.categoryNameBn || '')
      : lang === 'bn'
      ? '১০০% খাঁটি'
      : '100% Pure';
  const variantLabel = activeVariant
    ? pickLang(lang, activeVariant.labelEn, activeVariant.labelBn)
    : '';
  const visibleVariants = activeVariants.slice(0, 3);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeVariant || !inStock || busyAction) return;
    setBusyAction('add');
    try {
      await addToCart(product.id, activeVariant.id, 1, true);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDirectOrder = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeVariant || !inStock || busyAction) return;
    setBusyAction('order');
    try {
      await addToCart(product.id, activeVariant.id, 1, false);
      navigate('/checkout');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article className="group h-full bg-[#FCFDF9] border border-[#0F4228]/10 rounded-[24px] overflow-hidden flex flex-col shadow-[0_8px_28px_-8px_rgba(7,37,22,0.06)] hover:shadow-[0_20px_44px_-12px_rgba(7,37,22,0.14)] hover:border-[#C9A14A]/45 hover:-translate-y-1 transition-all duration-200">
      {/* Inset Framed Product Photography Stage */}
      <div className="p-2.5 pb-0">
        <div className="relative aspect-square rounded-[18px] bg-[#EEF4E6] overflow-hidden ring-1 ring-inset ring-[#0F4228]/6">
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/product/${product.slug}`);
            }}
            className="block w-full h-full"
          >
            {primaryImage && !imgError ? (
              <img
                src={primaryImage}
                alt={name}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EEF4E6] text-[#3E5647]">
                <span className="font-serif-display text-sm font-semibold text-[#072516]">{name}</span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#072516]/22 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            />
          </a>

          {/* Top-Left Frosted Ivory Savings / Stock Indicator */}
          <div className="absolute top-2.5 left-2.5 pointer-events-none">
            {!inStock ? (
              <span className="inline-block bg-white/92 backdrop-blur-md border border-[#0B3520]/14 text-[#455F50] text-[10.5px] sm:text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                {t.outOfStock}
              </span>
            ) : discountPct > 0 ? (
              <span className="inline-block bg-white/94 backdrop-blur-md border border-[#C9A14A]/45 text-[#7A5915] text-[10.5px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-[0_2px_10px_rgba(7,37,22,0.08)]">
                {lang === 'bn' ? `${discountPct}% ছাড়` : `Save ${discountPct}%`}
              </span>
            ) : null}
          </div>

          {/* Top-Right Compact Wishlist & Quick View Controls */}
          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
              className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/92 backdrop-blur-md shadow-xs border border-[#0F4228]/10 transition-colors cursor-pointer ${
                isWishlisted ? 'text-[#C9A14A]' : 'text-[#072516] hover:text-[#765A17]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              aria-label={`${t.quickView} ${name}`}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-white/92 backdrop-blur-md shadow-xs border border-[#0F4228]/10 text-[#072516] hover:text-[#765A17] transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Editorial Left-Aligned Card Body */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col text-left">
        {/* Quiet Unboxed Metadata Line: Category + Star Rating */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-[#5A7464] truncate">{categoryLabel}</span>
          {product.averageRating > 0 && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-[#7A5915] tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-[#C9A14A] text-[#C9A14A]" />
              <span>{product.averageRating.toFixed(1)}</span>
            </span>
          )}
        </div>

        {/* Serif Product Title */}
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="mt-1.5 font-serif-display text-[14.5px] sm:text-[17px] font-bold text-[#072516] hover:text-[#765A17] leading-[1.3] line-clamp-2 min-h-[2.45rem] sm:min-h-[2.75rem] transition-colors"
        >
          {name}
        </a>

        {/* Single-Row Interactive Pack Size Selector (keeps every card in a row uniform height) */}
        <div className="mt-2 min-h-[26px] flex items-center">
          {visibleVariants.length > 1 ? (
            <div
              className="w-full flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-0.5"
              role="group"
              aria-label={lang === 'bn' ? 'প্যাক সাইজ নির্বাচন' : 'Select pack size'}
            >
              {visibleVariants.map((variant) => {
                const isSelected = activeVariant?.id === variant.id;
                const label = pickLang(lang, variant.labelEn, variant.labelBn);
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedVariantId(variant.id);
                    }}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] sm:text-[11px] leading-none border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#FBF6E8] text-[#6B4D10] border-[#C9A14A]/70 font-semibold shadow-[0_1px_4px_rgba(182,138,48,0.14)]'
                        : 'bg-[#F1F6EA] text-[#455F50] border-transparent hover:border-[#0F4228]/18 hover:text-[#072516]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : (
            variantLabel && (
              <p className="text-[11.5px] sm:text-[12px] text-[#5A7464] truncate">{variantLabel}</p>
            )
          )}
        </div>

        {/* Hairline Divider + Price & Action Footer */}
        <div className="mt-auto pt-3">
          <div className="pt-2.5 border-t border-[#0F4228]/8 flex items-baseline justify-between gap-2 mb-2.5 sm:mb-3">
            <div className="flex items-baseline gap-1.5 sm:gap-2 tabular-nums flex-wrap">
              <span className="text-[16px] sm:text-[19px] font-bold text-[#0F4228]">
                {formatBdt(effectivePrice, lang)}
              </span>
              {discountPct > 0 && (
                <span className="text-[11.5px] sm:text-[13px] text-[#7D9184] line-through">
                  {formatBdt(regularPrice, lang)}
                </span>
              )}
            </div>
            {savingsBdt > 0 && (
              <span className="hidden sm:inline-block text-[11px] font-semibold text-[#8A6318] tabular-nums shrink-0">
                {lang === 'bn'
                  ? `সাশ্রয় ${formatBdt(savingsBdt, lang)}`
                  : `-${formatBdt(savingsBdt, lang)}`}
              </span>
            )}
          </div>

          {/* Dual Action Footer: Soft Sage-Mint Bag + Warm Harvest Gold 1-Click Order */}
          <div className="w-full flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={!inStock || busyAction !== null}
              onClick={handleQuickAdd}
              data-testid={`product-card-add-${product.slug}`}
              aria-label={lang === 'bn' ? `${name} ব্যাগে যোগ করুন` : `Add ${name} to bag`}
              title={lang === 'bn' ? 'ব্যাগে যোগ করুন' : 'Add to bag'}
              className="h-9 w-9 sm:h-10 sm:w-11 shrink-0 rounded-full btn-sage-secondary inline-flex items-center justify-center"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!inStock || busyAction !== null}
              onClick={handleDirectOrder}
              data-testid={`product-card-order-${product.slug}`}
              className="group/btn flex-1 min-w-0 h-9 sm:h-10 px-2.5 sm:px-3 rounded-full btn-gold-primary text-[12px] sm:text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span className="truncate">
                {!inStock
                  ? t.outOfStock
                  : busyAction === 'order'
                  ? '...'
                  : lang === 'bn'
                  ? 'অর্ডার করুন'
                  : 'Order Now'}
              </span>
              {inStock && busyAction !== 'order' && (
                <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden sm:inline transition-transform duration-150 group-hover/btn:translate-x-0.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
