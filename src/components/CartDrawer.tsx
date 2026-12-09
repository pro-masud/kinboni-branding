import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatBdt } from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';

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
      className="fixed inset-0 z-50 flex justify-end bg-[#072516]/45 backdrop-blur-[2px] no-print"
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
      <div className="w-full max-w-md bg-[#F5F9F0] h-full flex flex-col border-l border-[#0F4228]/12 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-white border-b border-[#0F4228]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0F4228]" />
            <h2 className="font-serif-display text-lg font-bold text-[#072516]">
              {lang === 'bn' ? 'আপনার ব্যাগ' : 'Your Shopping Bag'}{' '}
              <span className="font-mono tabular-nums text-sm text-[#3E5647]">({cart.itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#3E5647] hover:text-[#072516] rounded-full hover:bg-[#EAF2E2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 mx-auto text-[#3E5647]/50" />
              <p className="text-sm text-[#3E5647]">{t.emptyCart}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : (
            cart.items.map((item) => {
              const title = pickLang(lang, item.nameEn, item.nameBn);
              const variantLabel = pickLang(lang, item.variantLabelEn, item.variantLabelBn);
              return (
                <div
                  key={item.id}
                  className="flex gap-3.5 bg-white p-3.5 rounded-2xl border border-[#0F4228]/10"
                >
                  <img
                    src={item.imageUrl}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover bg-[#EAF2E2] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={`/product/${item.productSlug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          setCartDrawerOpen(false);
                          navigate(`/product/${item.productSlug}`);
                        }}
                        className="font-serif-display text-sm font-bold text-[#072516] hover:text-[#9A6F22] truncate"
                      >
                        {title}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remove ${title}`}
                        className="text-[#3E5647] hover:text-[#B91C1C] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#3E5647] mt-0.5">{variantLabel}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#0F4228]/15 rounded-full bg-[#F5F9F0]">
                        <button
                          type="button"
                          onClick={() => updateCartItem(item.id, { quantity: item.quantity - 1 })}
                          aria-label={`Decrease quantity for ${title}`}
                          className="p-1.5 text-[#072516] hover:bg-[#EAF2E2] rounded-l-full"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-mono tabular-nums font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stockQuantity}
                          onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })}
                          aria-label={`Increase quantity for ${title}`}
                          className="p-1.5 text-[#072516] hover:bg-[#EAF2E2] rounded-r-full disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#0F4228] tabular-nums">
                        {formatBdt(item.lineTotalBdt, lang)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {cart.items.length > 0 && (
          <div className="p-5 bg-white border-t border-[#0F4228]/10 space-y-4">
            {cart.couponCode ? (
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#EAF2E2] rounded-xl text-xs">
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
                  className="flex-1 px-3.5 py-2 text-xs border border-[#0F4228]/15 rounded-full bg-[#F5F9F0] focus:outline-none focus:border-[#C49642]"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="px-4 py-2 text-xs font-semibold bg-[#EAF2E2] text-[#072516] rounded-full hover:bg-[#DCE9D1] whitespace-nowrap"
                >
                  {t.applyCoupon}
                </button>
              </form>
            )}

            <div className="space-y-1.5 text-sm">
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
                <span>
                  {lang === 'bn' ? 'আনুমানিক ডেলিভারি (ঢাকা)' : 'Est. Delivery (Inside Dhaka)'}
                </span>
                <span className="tabular-nums font-medium text-[#072516]">
                  {estShipping === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(estShipping, lang)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#0F4228]/10 flex justify-between text-base font-bold text-[#072516]">
                <span>{t.totalPayable}</span>
                <span className="tabular-nums text-[#0F4228]">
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
                className="py-2.5 px-4 rounded-full border border-[#0F4228]/20 text-sm font-semibold text-[#072516] hover:bg-[#EAF2E2]"
              >
                {lang === 'bn' ? 'কার্ট দেখুন' : 'Full Bag'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-2.5 px-4 rounded-full bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold inline-flex items-center justify-center gap-1.5"
              >
                <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
