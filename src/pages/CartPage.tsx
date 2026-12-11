import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { calculateDeliveryChargeBdt, formatBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';
import { FreeDeliveryBar } from '../components/FreeDeliveryBar.tsx';

export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    shippingZones,
    updateCartItem,
    removeCartItem,
    applyCoupon,
    removeCoupon,
    navigate,
    lang,
  } = useStore();
  const t = UI_TEXT[lang];

  const [couponInput, setCouponInput] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState<number>(shippingZones[0]?.id ?? 0);

  const activeZone =
    shippingZones.find((z) => z.id === selectedZoneId) || shippingZones[0] || {
      id: 0,
      nameEn: 'Inside Dhaka City',
      nameBn: 'ঢাকা সিটি',
      chargeBdt: 60,
      freeShippingMinBdt: 2500,
    };

  const netSubtotal = Math.max(0, cart.subtotalBdt - cart.discountBdt);
  const deliveryCharge = calculateDeliveryChargeBdt(activeZone, netSubtotal);
  const grandTotal = netSubtotal + deliveryCharge;

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#0F4228]/10">
        <div>
          <p className="text-[11.5px] font-semibold tracking-[0.16em] uppercase text-[#7A5915] mb-1.5">
            {lang === 'bn' ? 'কিনবনি শপিং ব্যাগ' : 'KINBONI SHOPPING BAG'}
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
            {lang === 'bn' ? 'আপনার শপিং ব্যাগ' : 'Shopping Bag'}
          </h1>
        </div>
        {cart.items.length > 0 && (
          <p className="text-sm text-[#4A6454] tabular-nums">
            {lang === 'bn'
              ? `মোট ${cart.itemCount}টি পণ্য নির্বাচিত`
              : `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'} selected`}
          </p>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="bg-[#FCFDF9] border border-[#0F4228]/10 rounded-[28px] p-14 text-center space-y-4 shadow-[0_12px_32px_-12px_rgba(7,37,22,0.06)]">
          <div className="w-16 h-16 rounded-full bg-[#FBF6E8] border border-[#C9A14A]/35 mx-auto flex items-center justify-center text-[#8A6318]">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <p className="text-base text-[#3E5647]">{t.emptyCart}</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-6 py-3 btn-gold-primary text-sm font-bold rounded-full"
          >
            {t.continueShopping}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-8 space-y-4">
            <FreeDeliveryBar
              netSubtotalBdt={netSubtotal}
              freeShippingMinBdt={activeZone.freeShippingMinBdt}
              zoneLabel={pickLang(lang, activeZone.nameEn, activeZone.nameBn)}
              lang={lang}
            />
            {cart.items.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              const title = pickLang(lang, item.nameEn, item.nameBn);
              const hasItemDiscount = item.regularPriceBdt > item.unitPriceBdt;
              const regularLineTotal = item.regularPriceBdt * item.quantity;
              return (
                <div
                  key={item.id}
                  className="bg-[#FCFDF9] border border-[#0F4228]/10 rounded-[22px] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 shadow-[0_8px_24px_-8px_rgba(7,37,22,0.06)] hover:border-[#C9A14A]/35 transition-colors"
                >
                  <a
                    href={`/product/${item.productSlug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/product/${item.productSlug}`);
                    }}
                    className="w-24 h-24 rounded-2xl overflow-hidden bg-[#EEF4E6] ring-1 ring-inset ring-[#0F4228]/8 shrink-0 block"
                  >
                    <img
                      src={item.imageUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </a>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <a
                          href={`/product/${item.productSlug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/product/${item.productSlug}`);
                          }}
                          className="font-serif-display text-lg font-bold text-[#072516] hover:text-[#7A5915] transition-colors"
                        >
                          {title}
                        </a>
                        <p className="text-xs text-[#526C5C] tabular-nums mt-0.5">
                          {formatBdt(item.unitPriceBdt, lang)} / {lang === 'bn' ? 'প্যাক' : 'pack'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remove ${title}`}
                        className="text-[#6B8072] hover:text-[#B91C1C] p-1.5 rounded-full hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2.5 border-t border-[#0F4228]/8">
                      <div className="flex flex-wrap items-center gap-3">
                        {prod && prod.variants.length > 1 ? (
                          <select
                            aria-label={`Variant for ${title}`}
                            value={item.variantId}
                            onChange={(e) =>
                              updateCartItem(item.id, { variantId: Number(e.target.value) })
                            }
                            className="px-3.5 py-1.5 text-xs font-medium bg-[#F3F8EC] text-[#072516] border border-[#0F4228]/14 rounded-full focus:outline-none focus:border-[#C9A14A]"
                          >
                            {prod.variants
                              .filter((v) => v.isActive)
                              .map((v) => (
                                <option key={v.id} value={v.id}>
                                  {pickLang(lang, v.labelEn, v.labelBn)}
                                </option>
                              ))}
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-[#526C5C]">
                            {pickLang(lang, item.variantLabelEn, item.variantLabelBn)}
                          </span>
                        )}

                        <div className="inline-flex items-center border border-[#0F4228]/14 rounded-full bg-[#F3F8EC]">
                          <button
                            type="button"
                            onClick={() => updateCartItem(item.id, { quantity: item.quantity - 1 })}
                            aria-label={`Decrease quantity for ${title}`}
                            className="p-2 hover:bg-[#E2EED6] rounded-l-full transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3.5 text-xs font-mono tabular-nums font-bold text-[#072516]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.stockQuantity}
                            onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                            aria-label={`Increase quantity for ${title}`}
                            className="p-2 hover:bg-[#E2EED6] rounded-r-full disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        {hasItemDiscount && (
                          <span className="block text-xs text-[#7D9184] line-through leading-none mb-0.5">
                            {formatBdt(regularLineTotal, lang)}
                          </span>
                        )}
                        <span className="text-[17px] font-bold text-[#0F4228]">
                          {formatBdt(item.lineTotalBdt, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-[#FCFDF9] border border-[#0F4228]/10 rounded-[26px] p-6 space-y-5 shadow-[0_14px_36px_-12px_rgba(7,37,22,0.08)] lg:sticky lg:top-24">
            <h2 className="font-serif-display text-xl font-bold text-[#072516]">
              {lang === 'bn' ? 'অর্ডার সারসংক্ষেপ' : 'Order Summary'}
            </h2>

            <div>
              <label htmlFor="cart-zone" className="block text-xs font-semibold text-[#4A6454] mb-1.5">
                {lang === 'bn' ? 'ডেলিভারি জোন অনুমান' : 'Estimate Delivery Zone'}
              </label>
              <select
                id="cart-zone"
                value={activeZone.id}
                onChange={(e) => setSelectedZoneId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] text-[#072516] border border-[#0F4228]/14 rounded-2xl focus:outline-none focus:border-[#C9A14A]"
              >
                {shippingZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {pickLang(lang, z.nameEn, z.nameBn)} ({formatBdt(z.chargeBdt, lang)})
                  </option>
                ))}
              </select>
            </div>

            {cart.couponCode ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#FBF6E8] border border-[#C9A14A]/35 rounded-full text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#6B4D10] font-semibold">
                  <Tag className="w-3.5 h-3.5 text-[#A47922]" />
                  {cart.couponCode} (−{formatBdt(cart.discountBdt, lang)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#526C5C] hover:text-[#B91C1C] font-semibold cursor-pointer"
                >
                  {lang === 'bn' ? 'সরান' : 'Remove'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!couponInput.trim()) return;
                  const ok = await applyCoupon(couponInput.trim());
                  if (ok) setCouponInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  aria-label="Coupon code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={t.couponPlaceholder}
                  className="flex-1 px-3.5 py-2 text-xs bg-[#F5F9F0] text-[#072516] placeholder:text-[#6B8072] border border-[#0F4228]/14 rounded-full focus:outline-none focus:border-[#C9A14A] focus:bg-white transition-colors"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold btn-sage-secondary rounded-full whitespace-nowrap"
                >
                  {t.applyCoupon}
                </button>
              </form>
            )}

            <div className="rounded-2xl bg-[#F5F9EE] border border-[#0F4228]/8 p-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#4A6454]">
                <span>{t.subtotal}</span>
                <span className="tabular-nums font-semibold text-[#072516]">
                  {formatBdt(cart.subtotalBdt, lang)}
                </span>
              </div>
              {cart.discountBdt > 0 && (
                <div className="flex justify-between text-[#8A6318]">
                  <span>{t.discount}</span>
                  <span className="tabular-nums font-semibold">−{formatBdt(cart.discountBdt, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A6454]">
                <span>{t.deliveryCharge}</span>
                <span
                  className={`tabular-nums font-semibold ${
                    deliveryCharge === 0 ? 'text-[#15623B]' : 'text-[#072516]'
                  }`}
                >
                  {deliveryCharge === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(deliveryCharge, lang)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#0F4228]/10 flex justify-between items-baseline text-base font-bold text-[#072516]">
                <span>{t.totalPayable}</span>
                <span className="tabular-nums text-[18px] text-[#0F4228]">{formatBdt(grandTotal, lang)}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3 px-5 btn-gold-primary text-sm font-bold rounded-full inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>{t.checkout}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="w-full py-2.5 text-xs font-semibold btn-sage-secondary rounded-full"
              >
                {t.continueShopping}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-[#5A7464]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A47922] shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'সারাদেশে ক্যাশ অন ডেলিভারি · দেখে নেওয়ার সুযোগ'
                  : 'Nationwide Cash on Delivery · Inspect before paying'}
              </span>
            </p>
          </aside>
        </div>
      )}
    </main>
  );
};
