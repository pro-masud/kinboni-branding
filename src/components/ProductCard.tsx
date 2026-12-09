import React, { useState } from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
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
  const [adding, setAdding] = useState(false);

  const defaultVariant =
    product.variants.find((v) => v.isDefault && v.isActive) ||
    product.variants.find((v) => v.isActive) ||
    product.variants[0];

  const regularPrice = defaultVariant?.regularPriceBdt ?? product.basePriceBdt;
  const discountPrice = defaultVariant?.discountPriceBdt ?? product.discountPriceBdt;
  const effectivePrice = getEffectivePriceBdt(regularPrice, discountPrice);
  const discountPct = getDiscountPercentage(regularPrice, discountPrice);
  const inStock = (defaultVariant?.stockQuantity ?? product.totalStock) > 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImage = product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';
  const name = pickLang(lang, product.nameEn, product.nameBn);
  const variantLabel = defaultVariant
    ? pickLang(lang, defaultVariant.labelEn, defaultVariant.labelBn)
    : '';

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!defaultVariant || !inStock || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, defaultVariant.id, 1, true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group bg-white border border-[#0F4228]/10 rounded-2xl overflow-hidden flex flex-col shadow-[0_6px_22px_rgba(7,37,22,0.04)] hover:shadow-[0_14px_34px_rgba(7,37,22,0.09)] hover:-translate-y-0.5 transition-all duration-200">
      {/* Square 1:1 Product Image Frame */}
      <div className="relative aspect-square bg-[#EAF2E2] overflow-hidden">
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
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EAF2E2] text-[#3E5647]">
              <span className="font-serif-display text-sm font-semibold text-[#072516]">{name}</span>
            </div>
          )}
        </a>

        {/* Top-Left Refined Sale / Stock Indicator */}
        <div className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none">
          {!inStock ? (
            <span className="inline-block bg-[#072516] text-[#F5F9F0] text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
              {t.outOfStock}
            </span>
          ) : discountPct > 0 ? (
            <span className="inline-block bg-[#C49642] text-[#072516] text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
              {lang === 'bn' ? `${discountPct}% ছাড়` : `Save ${discountPct}%`}
            </span>
          ) : null}
        </div>

        {/* Top-Right Compact Wishlist & Quick View Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
            className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/92 backdrop-blur-xs shadow-xs border border-[#0F4228]/10 transition-colors ${
              isWishlisted ? 'text-[#C49642]' : 'text-[#072516] hover:text-[#9A6F22]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`${t.quickView} ${name}`}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-white/92 backdrop-blur-xs shadow-xs border border-[#0F4228]/10 text-[#072516] hover:text-[#9A6F22] transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Harmonized Card Details & Full-Width Forest-Green Quick Add Pill */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col items-center text-center">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="font-serif-display text-[15px] sm:text-[16.5px] font-semibold text-[#072516] hover:text-[#9A6F22] leading-snug line-clamp-2 min-h-[2.6rem] transition-colors"
        >
          {name}
        </a>

        {variantLabel && (
          <p className="text-[12px] text-[#3E5647] mt-0.5 truncate max-w-full">{variantLabel}</p>
        )}

        {/* Centered Price Row */}
        <div className="mt-2 mb-3.5 flex items-baseline justify-center gap-2 tabular-nums flex-wrap">
          <span className="text-[16px] sm:text-[17px] font-bold text-[#0F4228]">
            {formatBdt(effectivePrice, lang)}
          </span>
          {discountPct > 0 && (
            <span className="text-[12px] sm:text-[13px] text-[#6B8072] line-through">
              {formatBdt(regularPrice, lang)}
            </span>
          )}
        </div>

        {/* Full-Width Harmonized Quick Add CTA */}
        <button
          type="button"
          disabled={!inStock || adding}
          onClick={handleQuickAdd}
          className="mt-auto w-full py-2.5 px-3 rounded-full text-[13px] sm:text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors bg-[#0F4228] hover:bg-[#C49642] text-[#F5F9F0] hover:text-[#072516] disabled:bg-[#E1EADF] disabled:text-[#6B8072] disabled:cursor-not-allowed"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>
            {!inStock
              ? t.outOfStock
              : adding
              ? '...'
              : lang === 'bn'
              ? 'কুইক অ্যাড'
              : 'Quick Add'}
          </span>
        </button>
      </div>
    </article>
  );
};
