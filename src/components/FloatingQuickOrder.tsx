import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, PhoneCall, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { pickLang } from '../lib/i18n.ts';
import { buildTelHref, buildWhatsAppOrderUrl } from '../lib/storefrontHelpers.ts';

export const FloatingQuickOrder: React.FC = () => {
  const { settings, pathname, products, lang, cartDrawerOpen, quickViewProduct } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close popover cleanly on route navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on Escape or outside click
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const activeProductName = useMemo(() => {
    if (!pathname.startsWith('/product/')) return null;
    const slug = decodeURIComponent(pathname.replace('/product/', ''));
    const match = products.find((p) => p.slug === slug);
    return match ? pickLang(lang, match.nameEn, match.nameBn) : null;
  }, [pathname, products, lang]);

  // Keep overlays collision-free when Cart Drawer or Quick View Modal is open
  if (cartDrawerOpen || quickViewProduct) return null;

  const displayPhone = settings?.phone || '+880 1700-000000';
  const whatsappUrl = buildWhatsAppOrderUrl(
    settings?.whatsapp || settings?.phone,
    lang,
    activeProductName
  );
  const telHref = buildTelHref(settings?.phone);

  return (
    <div
      ref={containerRef}
      data-testid="floating-quick-order"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5 no-print"
    >
      {open && (
        <div
          role="dialog"
          aria-label={lang === 'bn' ? 'দ্রুত অর্ডার ও সহায়তা' : 'Quick Order & Support'}
          className="w-[272px] sm:w-[290px] rounded-2xl bg-[#FCFDF9]/96 backdrop-blur-md border border-[#C9A14A]/35 shadow-[0_22px_48px_-18px_rgba(7,37,22,0.32)] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#765A17]">
                {lang === 'bn' ? 'সরাসরি অর্ডার সহায়তা' : 'DIRECT ORDER HELP'}
              </p>
              <p className="font-serif-display text-[17px] font-semibold text-[#072516] leading-snug mt-0.5">
                {lang === 'bn' ? 'হোয়াটসঅ্যাপ বা ফোনে অর্ডার করুন' : 'Order via WhatsApp or Call'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close quick order menu'}
              className="w-7 h-7 rounded-full btn-sage-secondary flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeProductName && (
            <p className="text-[11.5px] text-[#355442] bg-[#EEF7E4] rounded-xl px-3 py-1.5 truncate">
              {lang === 'bn' ? 'পণ্য: ' : 'Item: '}
              <span className="font-semibold text-[#072516]">{activeProductName}</span>
            </p>
          )}

          <div className="space-y-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="floating-whatsapp-link"
              className="w-full py-2.5 px-4 rounded-full btn-gold-primary text-[13px] font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপে অর্ডার করুন' : 'Order on WhatsApp'}</span>
            </a>

            <a
              href={telHref}
              data-testid="floating-phone-link"
              className="w-full py-2.5 px-4 rounded-full btn-sage-secondary text-[13px] font-semibold inline-flex items-center justify-center gap-2 tabular-nums whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>{displayPhone}</span>
            </a>
          </div>

          <p className="text-[11px] text-center text-[#3E5647]">
            {lang === 'bn'
              ? 'প্রতিদিন সকাল ৯টা – রাত ১০টা · ক্যাশ অন ডেলিভারি'
              : 'Daily 9 AM – 10 PM · Nationwide Cash on Delivery'}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={lang === 'bn' ? 'হোয়াটসঅ্যাপ ও ফোন অর্ডার মেনু' : 'Open WhatsApp and phone quick order'}
        data-testid="floating-quick-order-trigger"
        className="h-12 pl-3.5 pr-4 rounded-full btn-gold-primary inline-flex items-center gap-2 text-[13px] font-bold shadow-[0_16px_34px_-12px_rgba(118,90,23,0.65)] ring-2 ring-white/85 whitespace-nowrap"
      >
        <span className="w-7 h-7 rounded-full bg-[#072516]/12 flex items-center justify-center shrink-0">
          {open ? <X className="w-4 h-4 text-[#072516]" /> : <MessageCircle className="w-4 h-4 text-[#072516]" />}
        </span>
        <span className="hidden sm:inline">
          {lang === 'bn' ? 'হোয়াটসঅ্যাপ / কল' : 'WhatsApp / Call'}
        </span>
      </button>
    </div>
  );
};
