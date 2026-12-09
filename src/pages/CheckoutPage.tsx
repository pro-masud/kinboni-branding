import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Lock, MapPin, Printer, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  BANGLADESH_DISTRICTS,
  calculateDeliveryChargeBdt,
  formatBdt,
  normalizeBangladeshPhone,
} from '../lib/commerce.ts';
import { pickLang, UI_TEXT } from '../lib/i18n.ts';
import type { AddressDTO, OrderDTO } from '../types/ecommerce.ts';

export const CheckoutPage: React.FC = () => {
  const { cart, shippingZones, settings, user, refreshCart, navigate, lang, notify } = useStore();
  const t = UI_TEXT[lang];

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [shippingZoneId, setShippingZoneId] = useState<number>(0);
  const [savedAddresses, setSavedAddresses] = useState<AddressDTO[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDTO | null>(null);

  useEffect(() => {
    if (!shippingZones.length) return;
    const match =
      shippingZones.find((z) => z.districts.includes(district)) ||
      shippingZones.find((z) => z.districts.includes('*')) ||
      shippingZones[0];
    if (match) setShippingZoneId(match.id);
  }, [district, shippingZones]);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.fullName || '');
    setCustomerPhone((prev) => prev || user.phone || '');
    setCustomerEmail((prev) => prev || user.email || '');
    apiRequest<{ addresses: AddressDTO[] }>('/api/account/addresses')
      .then((res) => {
        setSavedAddresses(res.addresses);
        const def = res.addresses.find((a) => a.isDefault) || res.addresses[0];
        if (def && !fullAddress) {
          setCustomerName(def.fullName);
          setCustomerPhone(def.phone);
          setDistrict(def.district);
          setArea(def.area);
          setFullAddress(def.fullAddress);
          setDeliveryInstructions(def.deliveryInstructions || '');
        }
      })
      .catch(() => {});
  }, [user]);

  const activeZone =
    shippingZones.find((z) => z.id === shippingZoneId) || shippingZones[0] || {
      id: 0,
      nameEn: 'Inside Dhaka City',
      nameBn: 'ঢাকা সিটি',
      chargeBdt: 60,
      freeShippingMinBdt: 2500,
      estimatedDaysEn: '1–2 Business Days',
      estimatedDaysBn: '১–২ কর্মদিবস',
    };

  const netSubtotal = Math.max(0, cart.subtotalBdt - cart.discountBdt);
  const deliveryCharge = calculateDeliveryChargeBdt(activeZone, netSubtotal);
  const totalPayable = netSubtotal + deliveryCharge;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!normalizeBangladeshPhone(customerPhone)) {
      setFormError(
        lang === 'bn'
          ? 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।'
          : 'Please enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: OrderDTO }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          district,
          area: area.trim(),
          fullAddress: fullAddress.trim(),
          deliveryInstructions: deliveryInstructions.trim() || undefined,
          shippingZoneId: activeZone.id,
          paymentMethod: 'cod',
          couponCode: cart.couponCode,
        }),
      });
      await refreshCart();
      setConfirmedOrder(res.order);
      notify(
        lang === 'bn'
          ? `অর্ডার ${res.order.orderNumber} সফলভাবে নিশ্চিত হয়েছে!`
          : `Order ${res.order.orderNumber} placed successfully!`,
        'success'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#0F4228]/12 rounded-3xl p-8 sm:p-10 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#0F4228]/10">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-8 h-8 text-[#0F4228] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase text-[#9A6F22]">{t.orderConfirmed}</p>
                <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#072516]">
                  {lang === 'bn' ? 'আপনার অর্ডারের জন্য ধন্যবাদ!' : 'Thank You for Ordering from KINBONI'}
                </h1>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs text-[#3E5647]">{lang === 'bn' ? 'অর্ডার আইডি' : 'Order ID'}</p>
              <p
                data-testid="confirmed-order-number"
                className="font-mono text-lg font-bold text-[#0F4228] tabular-nums whitespace-nowrap"
              >
                {confirmedOrder.orderNumber}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-[#3E5647]">
                {lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Delivery Details'}
              </p>
              <p className="font-bold text-[#072516]">{confirmedOrder.customerName}</p>
              <p className="tabular-nums text-[#3E5647]">{confirmedOrder.customerPhone}</p>
              <p className="text-[#3E5647]">
                {confirmedOrder.fullAddress}, {confirmedOrder.area}, {confirmedOrder.district}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-[#3E5647]">
                {lang === 'bn' ? 'পেমেন্ট ও ডেলিভারি' : 'Payment & Method'}
              </p>
              <p className="font-bold text-[#0F4228]">{t.codBadge}</p>
              <p className="text-[#3E5647]">{confirmedOrder.shippingZoneName}</p>
              <p className="text-xs text-[#3E5647]">
                {lang === 'bn'
                  ? 'পণ্য হাতে পাওয়ার পর রাইডারের কাছে নগদ পরিশোধ করুন।'
                  : 'Pay in cash to our delivery rider upon inspection.'}
              </p>
            </div>
          </div>

          <div className="border-t border-[#0F4228]/10 pt-5 space-y-3">
            <h2 className="text-sm font-bold uppercase text-[#072516]">
              {lang === 'bn' ? 'অর্ডারকৃত পণ্যসমূহ' : 'Ordered Items'}
            </h2>
            <div className="divide-y divide-[#0F4228]/8">
              {confirmedOrder.items.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-[#072516]">
                      {pickLang(lang, it.productNameSnapshotEn, it.productNameSnapshotBn)}
                    </p>
                    <p className="text-xs text-[#3E5647]">
                      {it.variantLabelSnapshot} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-[#072516]">
                    {formatBdt(it.lineTotalBdt, lang)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#F5F9F0] border border-[#0F4228]/10 rounded-2xl p-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#3E5647]">
              <span>{t.subtotal}</span>
              <span className="tabular-nums">{formatBdt(confirmedOrder.subtotalBdt, lang)}</span>
            </div>
            {confirmedOrder.discountBdt > 0 && (
              <div className="flex justify-between text-[#0F4228]">
                <span>
                  {t.discount} ({confirmedOrder.couponCode})
                </span>
                <span className="tabular-nums">−{formatBdt(confirmedOrder.discountBdt, lang)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#3E5647]">
              <span>{t.deliveryCharge}</span>
              <span className="tabular-nums">{formatBdt(confirmedOrder.deliveryChargeBdt, lang)}</span>
            </div>
            <div className="pt-2 border-t border-[#0F4228]/10 flex justify-between font-bold text-base text-[#0F4228]">
              <span>{t.totalPayable}</span>
              <span className="tabular-nums">{formatBdt(confirmedOrder.totalBdt, lang)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={() => navigate(`/track-order?order=${encodeURIComponent(confirmedOrder.orderNumber)}`)}
              className="px-6 py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full"
            >
              {t.trackYourOrder}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 border border-[#0F4228]/20 text-[#072516] text-sm font-semibold rounded-full hover:bg-[#EAF2E2] inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'bn' ? 'রসিদ প্রিন্ট করুন' : 'Print Receipt'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 text-sm font-semibold text-[#3E5647] hover:text-[#0F4228]"
            >
              {t.continueShopping}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-display text-3xl text-[#072516]">
          {lang === 'bn' ? 'আপনার ব্যাগ খালি' : 'Your bag is empty'}
        </h1>
        <p className="text-sm text-[#3E5647]">
          {lang === 'bn'
            ? 'চেকআউট করতে প্রথমে পছন্দের পণ্য ব্যাগে যোগ করুন।'
            : 'Add dates, Khejurer Gur, or combo packs to your bag before checking out.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#0F4228] text-[#F5F9F0] text-sm font-semibold rounded-full"
        >
          {t.continueShopping}
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="mb-8">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
          {lang === 'bn' ? 'চেকআউট — ক্যাশ অন ডেলিভারি' : 'Checkout — Cash on Delivery'}
        </h1>
        <p className="text-sm text-[#3E5647] mt-1">
          {lang === 'bn'
            ? 'সারা বাংলাদেশে দ্রুত হোম ডেলিভারি। কোনো অগ্রিম কার্ড পেমেন্ট প্রয়োজন নেই।'
            : 'Fast doorstep delivery across Bangladesh. Pay in cash upon receiving your order.'}
        </p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {formError && (
            <div
              role="alert"
              className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-2xl text-sm"
            >
              {formError}
            </div>
          )}

          {savedAddresses.length > 0 && (
            <div className="bg-white border border-[#0F4228]/10 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold text-[#072516]">
                {lang === 'bn' ? 'সংরক্ষিত ঠিকানা ব্যবহার করুন' : 'Use a Saved Address'}
              </p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(a.fullName);
                      setCustomerPhone(a.phone);
                      setDistrict(a.district);
                      setArea(a.area);
                      setFullAddress(a.fullAddress);
                      setDeliveryInstructions(a.deliveryInstructions || '');
                    }}
                    className="px-3 py-1.5 text-xs bg-[#F5F9F0] border border-[#0F4228]/15 hover:border-[#C49642] rounded-full"
                  >
                    {a.label}: {a.area}, {a.district}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1 */}
          <section className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#072516]">
              1. {lang === 'bn' ? 'গ্রাহকের তথ্য' : 'Customer Information'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="block text-xs font-semibold text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tariqul Islam"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-semibold text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'মোবাইল নম্বর (বাংলাদেশ) *' : 'Mobile Number (Bangladesh) *'}
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl tabular-nums focus:outline-none focus:border-[#C49642]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="co-email" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email Address (Optional)'}
              </label>
              <input
                id="co-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
          </section>

          {/* Step 2 */}
          <section className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#072516] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#9A6F22]" />
              <span>2. {lang === 'bn' ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-district" className="block text-xs font-semibold text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'জেলা *' : 'District *'}
                </label>
                <select
                  id="co-district"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="co-area" className="block text-xs font-semibold text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'এলাকা / থানা *' : 'Area / Thana *'}
                </label>
                <input
                  id="co-area"
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Dhanmondi, Uttara Sector 7, Agrabad"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="co-address" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'বিস্তারিত ঠিকানা (বাসা, রোড, ফ্ল্যাট) *' : 'Full Street Address (House, Road, Flat) *'}
              </label>
              <textarea
                id="co-address"
                required
                rows={2}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="House 12, Road 5, Block C, Flat 4B"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <div>
              <label htmlFor="co-notes" className="block text-xs font-semibold text-[#3E5647] mb-1">
                {lang === 'bn' ? 'অতিরিক্ত নির্দেশনা (ঐচ্ছিক)' : 'Delivery Instructions (Optional)'}
              </label>
              <input
                id="co-notes"
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: বিকাল ৫টার পর কল করুন' : 'e.g. Please call upon arrival at gate'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl"
              />
            </div>
          </section>

          {/* Step 3 */}
          <section className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#072516] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#9A6F22]" />
              <span>3. {lang === 'bn' ? 'ডেলিভারি পদ্ধতি' : 'Delivery Zone & Rate'}</span>
            </h2>
            <div className="space-y-2.5">
              {shippingZones.map((zone) => {
                const charge = calculateDeliveryChargeBdt(zone, netSubtotal);
                const selected = zone.id === activeZone.id;
                return (
                  <label
                    key={zone.id}
                    className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-colors ${
                      selected ? 'border-[#0F4228] bg-[#EAF2E2]/70' : 'border-[#0F4228]/10 hover:bg-[#F5F9F0]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingZone"
                        checked={selected}
                        onChange={() => setShippingZoneId(zone.id)}
                        className="accent-[#0F4228]"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#072516]">
                          {pickLang(lang, zone.nameEn, zone.nameBn)}
                        </p>
                        <p className="text-xs text-[#3E5647]">
                          {pickLang(lang, zone.estimatedDaysEn, zone.estimatedDaysBn)}
                          {zone.freeShippingMinBdt &&
                            ` · ${lang === 'bn' ? 'ফ্রি ডেলিভারি' : 'Free over'} ${formatBdt(
                              zone.freeShippingMinBdt,
                              lang
                            )}`}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#0F4228] tabular-nums">
                      {charge === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(charge, lang)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 4 */}
          <section className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4">
            <h2 className="font-serif-display text-xl font-bold text-[#072516] flex items-center gap-2">
              <Banknote className="w-5 h-5 text-[#9A6F22]" />
              <span>4. {lang === 'bn' ? 'পেমেন্ট পদ্ধতি' : 'Payment Method'}</span>
            </h2>

            <div className="space-y-2.5">
              <label className="flex items-start gap-3 p-4 rounded-2xl border-2 border-[#0F4228] bg-[#EAF2E2]/55 cursor-pointer">
                <input type="radio" name="paymentMethod" checked readOnly className="mt-1 accent-[#0F4228]" />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#072516]">{t.codBadge}</span>
                    <span className="text-xs font-bold text-[#0F4228]">
                      {lang === 'bn' ? 'সক্রিয়' : 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3E5647] mt-1">
                    {lang === 'bn'
                      ? 'কোনো অগ্রিম পেমেন্ট ছাড়াই পণ্য হাতে পেয়ে নগদ টাকা পরিশোধ করুন।'
                      : 'Pay in cash directly to the delivery rider when your parcel arrives.'}
                  </p>
                </div>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {[
                  settings?.paymentGateways.bkash.label || 'bKash (Coming Soon)',
                  settings?.paymentGateways.nagad.label || 'Nagad (Coming Soon)',
                  settings?.paymentGateways.sslcommerz.label || 'SSLCommerz (Coming Soon)',
                  settings?.paymentGateways.card.label || 'Card (Coming Soon)',
                ].map((gw) => (
                  <div
                    key={gw}
                    aria-disabled="true"
                    className="p-2.5 rounded-xl border border-dashed border-[#0F4228]/15 bg-[#F5F9F0] text-center text-[11px] text-[#3E5647]/70"
                  >
                    <Lock className="w-3 h-3 mx-auto mb-1 opacity-50" />
                    {gw}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-5 shadow-[0_8px_28px_rgba(7,37,22,0.04)]">
          <h2 className="font-serif-display text-xl font-bold text-[#072516]">
            {lang === 'bn' ? 'অর্ডার বিবরণী' : 'Order Summary'}
          </h2>

          <div className="divide-y divide-[#0F4228]/8 max-h-72 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center gap-3 text-sm">
                <img
                  src={item.imageUrl}
                  alt={item.nameEn}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover bg-[#EAF2E2] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#072516] truncate">
                    {pickLang(lang, item.nameEn, item.nameBn)}
                  </p>
                  <p className="text-xs text-[#3E5647]">
                    {pickLang(lang, item.variantLabelEn, item.variantLabelBn)} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-bold text-[#072516]">
                  {formatBdt(item.lineTotalBdt, lang)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm pt-3 border-t border-[#0F4228]/10">
            <div className="flex justify-between text-[#3E5647]">
              <span>{t.subtotal}</span>
              <span className="tabular-nums font-medium text-[#072516]">
                {formatBdt(cart.subtotalBdt, lang)}
              </span>
            </div>
            {cart.discountBdt > 0 && (
              <div className="flex justify-between text-[#0F4228]">
                <span>
                  {t.discount} ({cart.couponCode})
                </span>
                <span className="tabular-nums font-semibold">−{formatBdt(cart.discountBdt, lang)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#3E5647]">
              <span>{t.deliveryCharge}</span>
              <span className="tabular-nums font-medium text-[#072516]">
                {deliveryCharge === 0 ? (lang === 'bn' ? 'ফ্রি' : 'Free') : formatBdt(deliveryCharge, lang)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#0F4228]/10 flex justify-between text-lg font-bold text-[#0F4228]">
              <span>{t.totalPayable}</span>
              <span className="tabular-nums">{formatBdt(totalPayable, lang)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold rounded-full transition-colors disabled:opacity-60"
          >
            {submitting
              ? lang === 'bn'
                ? 'অর্ডার প্রক্রিয়াকরণ চলছে...'
                : 'Placing Order...'
              : `${t.placeOrder} · ${formatBdt(totalPayable, lang)}`}
          </button>

          <p className="text-xs text-[#3E5647] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F4228]" />
            <span>
              {lang === 'bn'
                ? 'সার্ভার-যাচাইকৃত মূল্য ও নিরাপদ স্টক সংরক্ষণ'
                : 'Server-validated pricing & real-time inventory reservation'}
            </span>
          </p>
        </aside>
      </form>
    </main>
  );
};
