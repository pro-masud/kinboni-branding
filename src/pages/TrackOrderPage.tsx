import React, { useEffect, useState } from 'react';
import { CheckCircle2, Package, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatBdt } from '../lib/commerce.ts';
import { ORDER_STATUS_LABELS, pickLang } from '../lib/i18n.ts';
import type { OrderDTO, OrderStatus } from '../types/ecommerce.ts';

const TIMELINE_STEPS: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export const TrackOrderPage: React.FC = () => {
  const { searchParams, lang } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLookup = async (idToTrack: string, phoneToVerify?: string) => {
    if (!idToTrack.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ orderNumber: idToTrack.trim() });
      if (phoneToVerify?.trim()) qs.set('phone', phoneToVerify.trim());
      const res = await apiRequest<{ order: OrderDTO }>(`/api/orders/track?${qs.toString()}`);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to find order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('order');
    if (initial) {
      setOrderNumber(initial);
      performLookup(initial);
    }
  }, [searchParams]);

  const currentStepIdx = order ? TIMELINE_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
          {lang === 'bn' ? 'আপনার অর্ডার ট্র্যাক করুন' : 'Track Your KINBONI Order'}
        </h1>
        <p className="text-sm text-[#3E5647]">
          {lang === 'bn'
            ? 'অর্ডার আইডি (যেমন KB-20261208-1003) দিয়ে লাইভ ডেলিভারি অবস্থা জানুন।'
            : 'Enter your Order ID (e.g., KB-20261208-1003) to view real-time fulfillment status.'}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          performLookup(orderNumber, phone);
        }}
        className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 shadow-[0_6px_22px_rgba(7,37,22,0.04)]"
      >
        <div className="sm:col-span-5">
          <label htmlFor="track-id" className="block text-xs font-semibold text-[#3E5647] mb-1">
            {lang === 'bn' ? 'অর্ডার আইডি *' : 'Order ID *'}
          </label>
          <input
            id="track-id"
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="KB-20261208-1003"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="track-phone" className="block text-xs font-semibold text-[#3E5647] mb-1">
            {lang === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Phone Number (Optional)'}
          </label>
          <input
            id="track-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="017XXXXXXXX"
            className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold rounded-full inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? '...' : lang === 'bn' ? 'ট্র্যাক করুন' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-2xl text-sm">
          {error}
        </div>
      )}

      {order && (
        <section className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_8px_28px_rgba(7,37,22,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#0F4228]/10">
            <div>
              <p className="text-xs text-[#3E5647]">{lang === 'bn' ? 'অর্ডার আইডি' : 'Order Number'}</p>
              <h2 className="font-mono text-xl font-bold text-[#0F4228]">{order.orderNumber}</h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                ORDER_STATUS_LABELS[order.orderStatus].tone
              }`}
            >
              {pickLang(
                lang,
                ORDER_STATUS_LABELS[order.orderStatus].en,
                ORDER_STATUS_LABELS[order.orderStatus].bn
              )}
            </span>
          </div>

          {currentStepIdx >= 0 && (
            <div className="grid grid-cols-5 gap-2">
              {TIMELINE_STEPS.map((st, idx) => {
                const reached = idx <= currentStepIdx;
                return (
                  <div key={st} className="text-center space-y-2">
                    <div
                      className={`h-2 rounded-full ${reached ? 'bg-[#0F4228]' : 'bg-[#EAF2E2]'}`}
                    />
                    <div className="flex items-center justify-center gap-1 text-[11px] font-medium">
                      {reached && <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4228] shrink-0" />}
                      <span className={reached ? 'text-[#072516]' : 'text-[#3E5647]/70'}>
                        {pickLang(lang, ORDER_STATUS_LABELS[st].en, ORDER_STATUS_LABELS[st].bn)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F5F9F0] p-4 rounded-2xl border border-[#0F4228]/8">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#3E5647] inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#9A6F22]" /> Delivery Destination
              </p>
              <p className="font-bold text-[#072516]">{order.customerName}</p>
              <p className="text-[#3E5647]">{order.fullAddress}</p>
              <p className="text-xs text-[#3E5647]">{order.shippingZoneName}</p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-xs font-semibold text-[#3E5647] inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#9A6F22]" /> Payment Summary
              </p>
              <p className="font-mono text-lg font-bold text-[#0F4228] tabular-nums">
                {formatBdt(order.totalBdt, lang)}
              </p>
              <p className="text-xs text-[#3E5647]">
                Cash on Delivery · {order.paymentStatus.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#0F4228]/8 text-sm">
            {order.items.map((it) => (
              <div key={it.id} className="py-2.5 flex justify-between">
                <span>
                  {pickLang(lang, it.productNameSnapshotEn, it.productNameSnapshotBn)} (
                  {it.variantLabelSnapshot}) × {it.quantity}
                </span>
                <span className="font-mono tabular-nums font-semibold">
                  {formatBdt(it.lineTotalBdt, lang)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
