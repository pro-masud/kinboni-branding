import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { calculateDeliveryChargeBdt, formatBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';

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
      <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516] mb-8">
        {lang === 'bn' ? 'আপনার শপিং ব্যাগ' : 'Shopping Bag'}
      </h1>

      {cart.items.length === 0 ? (
        <div className="bg-white border border-[#0F4228]/10 rounded-3xl p-14 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 mx-auto text-[#3E5647]/50" />
          <p className="text-base text-[#3E5647]">{t.emptyCart}</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-6 py-3 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full"
          >
            {t.continueShopping}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              const title = pickLang(lang, item.nameEn, item.nameBn);
              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#0F4228]/10 rounded-2xl p-5 flex flex-col sm:flex-row gap-5 shadow-[0_6px_20px_rgba(7,37,22,0.03)]"
                >
                  <img
                    src={item.imageUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-xl object-cover bg-[#EAF2E2] shrink-0"
                  />
                  <div className="flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <a
                          href={`/product/${item.productSlug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/product/${item.productSlug}`);
                          }}
                          className="font-serif-display text-lg font-bold text-[#072516] hover:text-[#9A6F22]"
                        >
                          {title}
                        </a>
                        <p className="text-xs text-[#3E5647] tabular-nums mt-0.5">
                          {formatBdt(item.unitPriceBdt, lang)} / {lang === 'bn' ? 'প্যাক' : 'unit'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remove ${title}`}
                        className="text-[#3E5647] hover:text-[#B91C1C] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#0F4228]/8">
                      <div className="flex flex-wrap items-center gap-3">
                        {prod && prod.variants.length > 1 ? (
                          <select
                            aria-label={`Variant for ${title}`}
                            value={item.variantId}
                            onChange={(e) =>
                              updateCartItem(item.id, { variantId: Number(e.target.value) })
                            }
                            className="px-3 py-1.5 text-xs bg-[#F5F9F0] border border-[#0F4228]/15 rounded-full"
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
                          <span className="text-xs text-[#3E5647]">
                            {pickLang(lang, item.variantLabelEn, item.variantLabelBn)}
                          </span>
                        )}

                        <div className="inline-flex items-center border border-[#0F4228]/15 rounded-full bg-[#F5F9F0]">
                          <button
                            type="button"
                            onClick={() => updateCartItem(item.id, { quantity: item.quantity - 1 })}
                            aria-label={`Decrease quantity for ${title}`}
                            className="p-2 hover:bg-[#EAF2E2] rounded-l-full"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3.5 text-xs font-mono tabular-nums font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.stockQuantity}
                            onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                            aria-label={`Increase quantity for ${title}`}
                            className="p-2 hover:bg-[#EAF2E2] rounded-r-full disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <span className="text-base font-bold text-[#0F4228] tabular-nums">
                        {formatBdt(item.lineTotalBdt, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-5 shadow-[0_8px_28px_rgba(7,37,22,0.04)]">
            <h2 className="font-serif-display text-xl font-bold text-[#072516]">
              {lang === 'bn' ? 'অর্ডার সারসংক্ষেপ' : 'Order Summary'}
            </h2>

            <div>
              <label htmlFor="cart-zone" className="block text-xs font-semibold text-[#3E5647] mb-1.5">
                {lang === 'bn' ? 'ডেলিভারি জোন অনুমান' : 'Estimate Delivery Zone'}
              </label>
              <select
                id="cart-zone"
                value={activeZone.id}
                onChange={(e) => setSelectedZoneId(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl"
              >
                {shippingZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {pickLang(lang, z.nameEn, z.nameBn)} ({formatBdt(z.chargeBdt, lang)})
                  </option>
                ))}
              </select>
            </div>

            {cart.couponCode ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#EAF2E2] rounded-xl text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#0F4228] font-semibold">
                  <Tag className="w-3.5 h-3.5 text-[#9A6F22]" />
                  {cart.couponCode} (−{formatBdt(cart.discountBdt, lang)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#3E5647] hover:text-[#B91C1C] font-semibold"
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
                  className="flex-1 px-3.5 py-2 text-xs bg-[#F5F9F0] border border-[#0F4228]/15 rounded-full"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-[#EAF2E2] hover:bg-[#DCE9D1] text-[#072516] rounded-full"
                >
                  {t.applyCoupon}
                </button>
              </form>
            )}

            <div className="space-y-2.5 text-sm pt-2 border-t border-[#0F4228]/10">
              <div className="flex justify-between text-[#3E5647]">
                <span>{t.subtotal}</span>
                <span className="tabular-nums font-medium text-[#072516]">
                  {formatBdt(cart.subtotalBdt, lang)}
                </span>
              </div>
              {cart.discountBdt > 0 && (
                <div className="flex justify-between text-[#0F4228]">
                  <span>{t.discount}</span>
                  <span className="tabular-nums font-semibold">−{formatBdt(cart.discountBdt, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#3E5647]">
                <span>{t.deliveryCharge}</span>
                <span className="tabular-nums font-medium text-[#072516]">
                  {deliveryCharge === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(deliveryCharge, lang)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#0F4228]/10 flex justify-between text-base font-bold text-[#072516]">
                <span>{t.totalPayable}</span>
                <span className="tabular-nums text-[#0F4228]">{formatBdt(grandTotal, lang)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3 px-5 bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold rounded-full inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{t.checkout}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="w-full py-2 text-xs font-semibold text-[#3E5647] hover:text-[#0F4228]"
            >
              {t.continueShopping}
            </button>
          </aside>
        </div>
      )}
    </main>
  );
};
