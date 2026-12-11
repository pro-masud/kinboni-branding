import React, { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatBdt, getDiscountPercentage, getEffectivePriceBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, lang, addToCart, navigate } = useStore();
  const t = UI_TEXT[lang];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      const def =
        quickViewProduct.variants.find((v) => v.isDefault && v.isActive) ||
        quickViewProduct.variants[0];
      setSelectedVariantId(def?.id ?? 0);
      setQuantity(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const activeVariant =
    quickViewProduct.variants.find((v) => v.id === selectedVariantId) ||
    quickViewProduct.variants[0];
  const regular = activeVariant?.regularPriceBdt ?? quickViewProduct.basePriceBdt;
  const disc = activeVariant?.discountPriceBdt ?? quickViewProduct.discountPriceBdt;
  const eff = getEffectivePriceBdt(regular, disc);
  const pct = getDiscountPercentage(regular, disc);
  const name = pickLang(lang, quickViewProduct.nameEn, quickViewProduct.nameBn);
  const imgUrl = quickViewProduct.images[0]?.url || '';
  const inStock = (activeVariant?.stockQuantity ?? 0) > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#072516]/55 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${name}`}
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden border border-[#0F4228]/12 shadow-2xl grid grid-cols-1 md:grid-cols-2 relative">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#0F4228]/12 flex items-center justify-center text-[#072516] hover:border-[#C49642]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-[#EAF2E2] aspect-square md:aspect-auto">
          <img
            src={imgUrl}
            alt={name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#9A6F22]">
              {pickLang(lang, quickViewProduct.categoryNameEn, quickViewProduct.categoryNameBn)}
              {quickViewProduct.isSampleData && ` · ${t.samplePrice}`}
            </p>
            <h3 className="font-serif-display text-2xl font-bold text-[#072516] leading-snug">{name}</h3>
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="text-xl font-bold text-[#0F4228]">{formatBdt(eff, lang)}</span>
              {pct > 0 && (
                <>
                  <span className="text-sm text-[#6B8072] line-through">{formatBdt(regular, lang)}</span>
                  <span className="text-xs font-bold text-[#9A6F22]">
                    {t.save} {pct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-sm text-[#3E5647] leading-relaxed">
              {pickLang(lang, quickViewProduct.shortDescEn, quickViewProduct.shortDescBn)}
            </p>

            {quickViewProduct.variants.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-bold uppercase text-[#072516] mb-2">
                  {lang === 'bn' ? 'প্যাক / ওজন নির্বাচন করুন' : 'Select Weight / Pack'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.variants
                    .filter((v) => v.isActive)
                    .map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-3.5 py-1.5 text-xs rounded-full transition-all cursor-pointer ${
                          v.id === activeVariant?.id
                            ? 'btn-pill-active font-semibold'
                            : 'bg-[#F5F9F0] text-[#072516] border border-[#0F4228]/15 hover:border-[#C9A14A]'
                        }`}
                      >
                        {pickLang(lang, v.labelEn, v.labelBn)}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#0F4228]/10">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#0F4228]/15 rounded-full bg-[#F5F9F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 text-[#072516] hover:bg-[#EAF2E2] rounded-l-full"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-mono tabular-nums font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(activeVariant?.stockQuantity ?? 10, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-2 text-[#072516] hover:bg-[#EAF2E2] rounded-r-full"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock || !activeVariant}
                onClick={async () => {
                  if (!activeVariant) return;
                  await addToCart(quickViewProduct.id, activeVariant.id, quantity, true);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-2.5 px-4 btn-sage-secondary text-sm font-semibold rounded-full inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{inStock ? t.addToCart : t.outOfStock}</span>
              </button>
            </div>
            <button
              type="button"
              disabled={!inStock || !activeVariant}
              onClick={async () => {
                if (!activeVariant) return;
                await addToCart(quickViewProduct.id, activeVariant.id, quantity, false);
                setQuickViewProduct(null);
                navigate('/checkout');
              }}
              className="w-full py-2.5 px-5 btn-gold-primary text-sm font-bold rounded-full inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>{lang === 'bn' ? 'এখনই অর্ডার করুন' : 'Order Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const slug = quickViewProduct.slug;
                setQuickViewProduct(null);
                navigate(`/product/${slug}`);
              }}
              className="w-full text-center text-xs font-semibold text-[#0F4228] hover:text-[#9A6F22] hover:underline"
            >
              {lang === 'bn' ? 'বিস্তারিত পেজ দেখুন' : 'View Full Product Details →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
