import React from 'react';
import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { pickLang } from '../lib/i18n.ts';

export const StoreFooter: React.FC = () => {
  const { navigate, lang, settings } = useStore();

  const linkClick = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="relative bg-[#0B3520] text-[#EEF7E4] overflow-hidden no-print">
      {/* Top Atmospheric Heritage Overlay + Call-to-Action Band (Matching Video 00:52 - 00:53) */}
      <div className="relative border-b border-white/10">
        <img
          src="/src/assets/images/hero_kinboni_heritage_1796808134807.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-[0.14] mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B3520]/95 via-[#0B3520]/75 to-[#0B3520]/92"
        />

        <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#E3C57F]">
              {lang === 'bn' ? 'খাঁটি ও প্রাকৃতিক ঐতিহ্য' : 'PURE & NATURAL HERITAGE'}
            </p>
            <h2 className="font-serif-display font-normal text-[32px] sm:text-[42px] text-[#F6FAF0] leading-[1.12]">
              {lang === 'bn' ? (
                <>
                  মান, ঐতিহ্য ও <em className="not-italic text-[#E3C57F]">আস্থার</em> মেলবন্ধন।
                </>
              ) : (
                <>
                  Quality, Tradition &amp; <em className="italic font-normal text-[#E3C57F]">Trust</em>{' '}
                  Together.
                </>
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="group self-start md:self-auto inline-flex items-center gap-3 pl-7 pr-2.5 py-2.5 rounded-full bg-[#C9A14A] hover:bg-[#E3C57F] text-[#072516] text-[15px] font-semibold transition-all duration-300 shadow-[0_14px_30px_rgba(0,0,0,0.28)] whitespace-nowrap"
          >
            <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Order now'}</span>
            <span className="w-9 h-9 rounded-full bg-[#072516]/12 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-[#072516] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>
      </div>

      {/* Main 4-Column Footer Body (Matching Video 00:53 - 00:54) */}
      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Badge Card + Statement */}
        <div className="md:col-span-4 space-y-5">
          <a
            href="/"
            onClick={linkClick('/')}
            className="inline-flex flex-col items-center justify-center bg-white rounded-2xl p-4 shadow-[0_14px_32px_rgba(0,0,0,0.22)] border border-[#E3C57F]/30 group"
          >
            <img
              src={settings?.logoUrl || '/assets/aistudio/logo_2b84a276.jpg'}
              alt="KINBONI"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-[#C9A14A]/50"
            />
            <span className="mt-2 font-serif-display text-[17px] font-bold tracking-tight text-[#072516]">
              KINBONI
            </span>
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#355442]">
              PURE &amp; NATURAL
            </span>
          </a>

          <p className="text-[14px] text-[#DCEAD2]/85 leading-relaxed max-w-sm">
            {lang === 'bn'
              ? 'সরাসরি মদিনার বাছাইকৃত খেজুর, যশোরের খাঁটি শীতকালীন খেজুরের গুড় এবং প্রিমিয়াম ফ্যামিলি কম্বো — সারা বাংলাদেশে ক্যাশ অন ডেলিভারিতে।'
              : 'Authentic Madinah Dates, traditional Jashore Khejurer Gur, and curated heritage gift combos delivered nationwide with Cash on Delivery.'}
          </p>

          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/8 border border-white/12 text-[12px] text-[#E3C57F]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'কিনবনি™ · শতভাগ খাঁটি ও প্রাকৃতিক গ্যারান্টি'
                : 'KINBONI™ · 100% Pure & Natural Guarantee'}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#E3C57F]">
            {lang === 'bn' ? 'নেভিগেশন' : 'NAVIGATION'}
          </h3>
          <ul className="space-y-2.5 text-[14px] text-[#DCEAD2]/85">
            {[
              { label: lang === 'bn' ? 'হোম' : 'Home', href: '/' },
              { label: lang === 'bn' ? 'সকল পণ্য' : 'All Products', href: '/shop' },
              { label: lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About Us', href: '/about' },
              { label: lang === 'bn' ? 'ট্র্যাক অর্ডার' : 'Track Order', href: '/track-order' },
              { label: lang === 'bn' ? 'প্রশ্নোত্তর' : 'FAQ', href: '/faq' },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={linkClick(item.href)}
                  className="hover:text-[#E3C57F] transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Product Categories */}
        <div className="md:col-span-3 space-y-4">
          <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#E3C57F]">
            {lang === 'bn' ? 'পণ্য ও নীতিমালা' : 'PRODUCTS & POLICIES'}
          </h3>
          <ul className="space-y-2.5 text-[14px] text-[#DCEAD2]/85">
            {[
              { label: lang === 'bn' ? 'প্রিমিয়াম খেজুর' : 'Premium Dates', href: '/category/premium-dates' },
              {
                label: lang === 'bn' ? 'ঐতিহ্যবাহী খেজুরের গুড়' : 'Traditional Khejurer Gur',
                href: '/category/traditional-date-molasses',
              },
              {
                label: lang === 'bn' ? 'হেরিটেজ কম্বো প্যাক' : 'Heritage Combo Packages',
                href: '/category/premium-combo-packages',
              },
              { label: lang === 'bn' ? 'শিপিং পলিসি' : 'Shipping Policy', href: '/shipping-policy' },
              { label: lang === 'bn' ? 'রিটার্ন ও রিফান্ড' : 'Return & Refund', href: '/return-policy' },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={linkClick(item.href)}
                  className="hover:text-[#E3C57F] transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Info */}
        <div className="md:col-span-3 space-y-4">
          <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#E3C57F]">
            {lang === 'bn' ? 'যোগাযোগ' : 'CONTACT'}
          </h3>
          <ul className="space-y-3 text-[14px] text-[#DCEAD2]/90">
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#E3C57F] shrink-0 mt-0.5" />
              <span>{settings?.phone || '+880 1711-000000'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#E3C57F] shrink-0 mt-0.5" />
              <span>{settings?.email || 'kinboni.bd@gmail.com'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#E3C57F] shrink-0 mt-0.5" />
              <span className="leading-snug">
                {pickLang(
                  lang,
                  settings?.addressEn && !settings.addressEn.includes('Configure exact')
                    ? settings.addressEn
                    : 'House 14, Road 7, Dhanmondi, Dhaka 1209, Bangladesh',
                  settings?.addressBn && !settings.addressBn.includes('হালনাগাদ করুন')
                    ? settings.addressBn
                    : 'বাড়ি ১৪, রোড ৭, ধানমন্ডি, ঢাকা ১২০৯, বাংলাদেশ'
                )}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Giant Subtle Brand Watermark (Matching Video 00:54 - 00:57) */}
      <div aria-hidden="true" className="select-none pointer-events-none text-center overflow-hidden -mb-4 sm:-mb-6">
        <p className="font-serif-display font-normal text-[72px] sm:text-[138px] lg:text-[184px] leading-[0.88] tracking-[0.06em] text-white/[0.06] whitespace-nowrap">
          {lang === 'bn' ? 'কিনবনি' : 'KINBONI'}
        </p>
      </div>

      {/* Payment & COD Trust Strip (Matching Video 00:54 - 00:56) */}
      <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pb-5">
        <div className="rounded-xl bg-[#072516]/65 border border-white/10 px-4 py-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-[#DCEAD2]/85">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#E3C57F]">
            <Truck className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'ক্যাশ অন ডেলিভারি (COD)' : 'Cash on Delivery (COD)'}
          </span>
          <span className="text-white/25 hidden sm:inline">|</span>
          <span>{lang === 'bn' ? 'পণ্য হাতে পেয়ে যাচাই করে পেমেন্ট' : 'Inspect Parcel Before Paying'}</span>
          <span className="text-white/25 hidden sm:inline">|</span>
          <span>{lang === 'bn' ? 'সারা বাংলাদেশের ৬৪ জেলায় হোম ডেলিভারি' : 'Nationwide Delivery Across 64 Districts'}</span>
          <span className="text-white/25 hidden sm:inline">|</span>
          <span>{lang === 'bn' ? 'তাৎক্ষণিক অর্ডার ট্র্যাকিং' : 'Instant Order ID Tracking'}</span>
        </div>
      </div>

      {/* Bottom Legal & Back-to-Top Bar */}
      <div className="relative z-10 border-t border-white/10 bg-[#072516]/55">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-[#DCEAD2]/75">
          <p>
            © {new Date().getFullYear()} KINBONI (কিনবনি).{' '}
            {lang === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/privacy-policy" onClick={linkClick('/privacy-policy')} className="hover:text-[#E3C57F]">
              {lang === 'bn' ? 'গোপনীয়তা' : 'Privacy'}
            </a>
            <a href="/terms" onClick={linkClick('/terms')} className="hover:text-[#E3C57F]">
              {lang === 'bn' ? 'শর্তাবলী' : 'Terms'}
            </a>
            <a href="/contact" onClick={linkClick('/contact')} className="hover:text-[#E3C57F]">
              {lang === 'bn' ? 'যোগাযোগ' : 'Contact'}
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 text-[#E3C57F] hover:text-white transition-colors"
            >
              <span>{lang === 'bn' ? 'উপরে ফিরুন' : 'Back to top'}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
