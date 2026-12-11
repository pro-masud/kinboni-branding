import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';
import { FreeDeliveryBar } from './FreeDeliveryBar.tsx';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartItem,
    removeCartItem,
    applyCoupon,
    removeCoupon,
    shippingZones,
    navigate,
    lang,
  } = useStore();
  const t = UI_TEXT[lang];
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  if (!cartDrawerOpen) return null;

  const dhakaZone = shippingZones.find((z) => z.code === 'inside_dhaka') || shippingZones[0];
  const netSubtotal = Math.max(0, cart.subtotalBdt - cart.discountBdt);
  const estShipping =
    netSubtotal === 0
      ? 0
      : dhakaZone?.freeShippingMinBdt && netSubtotal >= dhakaZone.freeShippingMinBdt
      ? 0
      : dhakaZone?.chargeBdt ?? 60;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    const ok = await applyCoupon(couponInput.trim());
    if (ok) setCouponInput('');
    setApplying(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#072516]/45 backdrop-blur-[3px] no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <button
        type="button"
        aria-label="Close shopping bag backdrop"
        className="flex-1 cursor-default"
        onClick={() => setCartDrawerOpen(false)}
      />
      <div className="w-full max-w-[430px] bg-[#F5F9F0] h-full flex flex-col border-l border-[#0F4228]/12 shadow-2xl">
        {/* Warm Botanical-Ivory Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#FCFDF9] to-[#F3F8EC] border-b border-[#0F4228]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FBF6E8] border border-[#C9A14A]/40 flex items-center justify-center text-[#7A5915] shrink-0">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-display text-[18px] font-bold text-[#072516] leading-tight truncate">
                {lang === 'bn' ? 'আপনার শপিং ব্যাগ' : 'Your Shopping Bag'}
              </h2>
              <p className="text-[11.5px] text-[#526C5C] tabular-nums mt-0.5">
                {lang === 'bn'
                  ? `${cart.itemCount}টি পণ্য · ক্যাশ অন ডেলিভারি`
                  : `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'} · Cash on Delivery`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-full bg-white/85 border border-[#0F4228]/10 text-[#3E5647] hover:text-[#072516] hover:bg-[#EAF2E2] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Live Free Delivery Progress Bar */}
        {cart.items.length > 0 && (
          <div className="px-5 pt-3.5 pb-1 bg-[#F5F9F0]">
            <FreeDeliveryBar
              netSubtotalBdt={netSubtotal}
              freeShippingMinBdt={dhakaZone?.freeShippingMinBdt ?? 2500}
              zoneLabel={
                dhakaZone
                  ? pickLang(lang, dhakaZone.nameEn, dhakaZone.nameBn)
                  : lang === 'bn'
                  ? 'ঢাকা সিটি'
                  : 'Inside Dhaka'
              }
              lang={lang}
              compact
            />
          </div>
        )}

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cart.items.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FCFDF9] border border-[#C9A14A]/35 shadow-xs mx-auto flex items-center justify-center text-[#8A6318]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="font-serif-display text-lg font-bold text-[#072516]">
                  {lang === 'bn' ? 'আপনার ব্যাগ এখনো খালি' : 'Your bag is empty'}
                </p>
                <p className="text-xs text-[#526C5C] max-w-[240px] mx-auto">{t.emptyCart}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-2.5 btn-gold-primary text-sm font-bold rounded-full whitespace-nowrap"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : (
            cart.items.map((item) => {
              const title = pickLang(lang, item.nameEn, item.nameBn);
              const variantLabel = pickLang(lang, item.variantLabelEn, item.variantLabelBn);
              const hasItemDiscount = item.regularPriceBdt > item.unitPriceBdt;
              const regularLineTotal = item.regularPriceBdt * item.quantity;
              return (
                <div
                  key={item.id}
                  className="flex gap-3.5 bg-[#FCFDF9] p-3.5 rounded-[20px] border border-[#0F4228]/9 shadow-[0_6px_18px_-6px_rgba(7,37,22,0.06)] hover:border-[#C9A14A]/35 transition-colors"
                >
                  <a
                    href={`/product/${item.productSlug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setCartDrawerOpen(false);
                      navigate(`/product/${item.productSlug}`);
                    }}
                    className="w-20 h-20 rounded-2xl overflow-hidden bg-[#EEF4E6] ring-1 ring-inset ring-[#0F4228]/8 shrink-0 block"
                  >
                    <img
                      src={item.imageUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </a>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={`/product/${item.productSlug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          setCartDrawerOpen(false);
                          navigate(`/product/${item.productSlug}`);
                        }}
                        className="font-serif-display text-[14.5px] font-bold text-[#072516] hover:text-[#7A5915] leading-snug line-clamp-2 transition-colors"
                      >
                        {title}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remove ${title}`}
                        className="text-[#6B8072] hover:text-[#B91C1C] p-1 rounded-full hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11.5px] text-[#526C5C] mt-0.5 tabular-nums truncate">
                      {variantLabel} · {formatBdt(item.unitPriceBdt, lang)}
                    </p>
                    <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#0F4228]/14 rounded-full bg-[#F3F8EC]">
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { quantity: item.quantity - 1 })}
                          aria-label={`Decrease quantity for ${title}`}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#072516] hover:bg-[#E2EED6] rounded-l-full transition-colors cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-mono tabular-nums font-bold text-[#072516]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stockQuantity}
                          onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                          aria-label={`Increase quantity for ${title}`}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#072516] hover:bg-[#E2EED6] rounded-r-full disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-right tabular-nums">
                        {hasItemDiscount && (
                          <span className="block text-[10.5px] text-[#7D9184] line-through leading-none mb-0.5">
                            {formatBdt(regularLineTotal, lang)}
                          </span>
                        )}
                        <span className="text-[14.5px] font-bold text-[#0F4228]">
                          {formatBdt(item.lineTotalBdt, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {cart.items.length > 0 && (
          <div className="p-5 bg-[#FCFDF9] border-t border-[#0F4228]/10 space-y-3.5 shadow-[0_-10px_28px_-14px_rgba(7,37,22,0.1)]">
            {cart.couponCode ? (
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#FBF6E8] border border-[#C9A14A]/35 rounded-full text-xs">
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
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <label htmlFor="drawer-coupon" className="sr-only">
                  Coupon code
                </label>
                <input
                  id="drawer-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={t.couponPlaceholder}
                  className="flex-1 px-3.5 py-2 text-xs border border-[#0F4228]/14 rounded-full bg-[#F5F9F0] text-[#072516] placeholder:text-[#6B8072] focus:outline-none focus:border-[#C9A14A] focus:bg-white transition-colors"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="px-4 py-2 text-xs font-semibold btn-sage-secondary rounded-full whitespace-nowrap"
                >
                  {t.applyCoupon}
                </button>
              </form>
            )}

            {/* Sunlit Totals Breakdown Card */}
            <div className="rounded-2xl bg-[#F5F9EE] border border-[#0F4228]/8 px-4 py-3 space-y-1.5 text-[13px]">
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
                <span>
                  {lang === 'bn' ? 'আনুমানিক ডেলিভারি (ঢাকা)' : 'Est. Delivery (Inside Dhaka)'}
                </span>
                <span
                  className={`tabular-nums font-semibold ${
                    estShipping === 0 ? 'text-[#15623B]' : 'text-[#072516]'
                  }`}
                >
                  {estShipping === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(estShipping, lang)}
                </span>
              </div>
              <div className="pt-2 mt-1 border-t border-[#0F4228]/10 flex justify-between items-baseline text-[15px] font-bold text-[#072516]">
                <span>{t.totalPayable}</span>
                <span className="tabular-nums text-[17px] text-[#0F4228]">
                  {formatBdt(netSubtotal + estShipping, lang)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-2.5 px-4 rounded-full btn-sage-secondary text-sm font-semibold whitespace-nowrap"
              >
                {lang === 'bn' ? 'কার্ট দেখুন' : 'Full Bag'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-2.5 px-4 rounded-full btn-gold-primary text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5A7464]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A47922] shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'পণ্য হাতে পেয়ে দেখে টাকা পরিশোধের সুবিধা'
                  : 'Inspect parcel at doorstep · Cash on Delivery'}
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
