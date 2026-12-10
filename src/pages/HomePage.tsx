import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Mail,
  MapPin,
  Package,
  Phone,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { HeroShowcaseSlider } from '../components/HeroShowcaseSlider.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatBdt, getEffectivePriceBdt } from '../lib/commerce.ts';
import { pickLang } from '../lib/i18n.ts';

const REVEAL_VIEWPORT = { once: true, amount: 0.16 } as const;

export const HomePage: React.FC = () => {
  const {
    navigate,
    lang,
    settings,
    banners,
    products,
    reviews,
    notify,
    setQuickViewProduct,
  } = useStore();

  const [orderType, setOrderType] = useState<'retail' | 'gift'>('retail');
  const [activeTab, setActiveTab] = useState<'all' | 'dates' | 'gur' | 'combos' | 'best'>('all');
  const [qualitySlideIdx, setQualitySlideIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    phone: '',
    email: '',
    productInterest: '',
    message: '',
  });
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  const sections = settings?.homepageSections;

  const allProducts = products;
  const bestSellers = products.filter((p) => p.isBestSeller);
  const datesProducts = products.filter((p) => p.categorySlug === 'premium-dates');
  const gurProducts = products.filter((p) => p.categorySlug === 'traditional-date-molasses');
  const comboProducts = products.filter((p) => p.categorySlug === 'premium-combo-packages');

  const tabProducts =
    activeTab === 'all'
      ? allProducts
      : activeTab === 'best'
      ? bestSellers
      : activeTab === 'dates'
      ? datesProducts
      : activeTab === 'gur'
      ? gurProducts
      : comboProducts;

  // 5 circular close-up medallions matching video 00:29 - 00:30 ("কাছ থেকে দেখুন পার্থক্য")
  const closeUpMedallions = (
    products.length > 0
      ? products.slice(0, 5).map((p) => {
          const defVar = p.variants.find((v) => v.isDefault && v.isActive) || p.variants[0];
          return {
            id: String(p.id),
            product: p,
            slug: p.slug,
            shortLabel: pickLang(
              lang,
              p.slug.includes('ajwa')
                ? 'Ajwa'
                : p.slug.includes('medjool')
                ? 'Medjool'
                : p.slug.includes('jhola')
                ? 'Jhola Gur'
                : p.slug.includes('patali')
                ? 'Patali Gur'
                : p.slug.includes('combo')
                ? 'Combo'
                : p.nameEn.split(' ')[0],
              p.slug.includes('ajwa')
                ? 'আজওয়া'
                : p.slug.includes('medjool')
                ? 'মেডজুল'
                : p.slug.includes('jhola')
                ? 'ঝোলা গুড়'
                : p.slug.includes('patali')
                ? 'পাটালি গুড়'
                : p.slug.includes('combo')
                ? 'কম্বো'
                : p.nameBn.split(' ')[0]
            ),
            fullName: pickLang(lang, p.nameEn, p.nameBn),
            price: getEffectivePriceBdt(
              defVar?.regularPriceBdt ?? p.basePriceBdt,
              defVar?.discountPriceBdt ?? p.discountPriceBdt
            ),
            imageUrl:
              p.images.find((i) => i.isPrimary)?.url ||
              p.images[0]?.url ||
              '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
          };
        })
      : [
          {
            id: 'm1',
            product: null,
            slug: 'select-ajwa-dates',
            shortLabel: lang === 'bn' ? 'আজওয়া' : 'Ajwa',
            fullName: lang === 'bn' ? 'আজওয়া খেজুর' : 'Select Ajwa Dates',
            price: 790,
            imageUrl: '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
          },
          {
            id: 'm2',
            product: null,
            slug: 'jumbo-medjool-dates',
            shortLabel: lang === 'bn' ? 'মেডজুল' : 'Medjool',
            fullName: lang === 'bn' ? 'মেডজুল খেজুর' : 'Jumbo Medjool Dates',
            price: 920,
            imageUrl: '/src/assets/images/product_medjool_dates_1796808134355.jpg',
          },
          {
            id: 'm3',
            product: null,
            slug: 'traditional-jhola-gur',
            shortLabel: lang === 'bn' ? 'ঝোলা গুড়' : 'Jhola Gur',
            fullName: lang === 'bn' ? 'ঐতিহ্যবাহী ঝোলা গুড়' : 'Traditional Jhola Gur',
            price: 540,
            imageUrl: '/src/assets/images/product_jhola_gur_1796808141788.jpg',
          },
          {
            id: 'm4',
            product: null,
            slug: 'nolen-patali-gur',
            shortLabel: lang === 'bn' ? 'পাটালি গুড়' : 'Patali Gur',
            fullName: lang === 'bn' ? 'নলেন পাটালি গুড়' : 'Nolen Patali Gur',
            price: 580,
            imageUrl: '/src/assets/images/product_patali_gur_1796808134229.jpg',
          },
          {
            id: 'm5',
            product: null,
            slug: 'kinboni-heritage-combo',
            shortLabel: lang === 'bn' ? 'কম্বো' : 'Combo',
            fullName: lang === 'bn' ? 'হেরিটেজ কম্বো' : 'Heritage Combo',
            price: 1850,
            imageUrl: '/src/assets/images/product_heritage_combo_1796808134764.jpg',
          },
        ]
  );

  // Auto-advance the circular Quality Promise showcase (matching video 00:38 - 00:41)
  const qualityGallery = [
    {
      src: '/src/assets/images/product_heritage_combo_1796808134764.jpg',
      alt: lang === 'bn' ? 'কিনবনি হেরিটেজ কম্বো' : 'KINBONI Heritage Combo',
    },
    {
      src: '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
      alt: lang === 'bn' ? 'বাছাইকৃত আজওয়া খেজুর' : 'Select Ajwa Dates',
    },
    {
      src: '/src/assets/images/product_jhola_gur_1796808141788.jpg',
      alt: lang === 'bn' ? 'খাঁটি যশোরের ঝোলা গুড়' : 'Pure Jashore Jhola Gur',
    },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQualitySlideIdx((prev) => (prev + 1) % qualityGallery.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [qualityGallery.length]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryForm.name.trim() || !inquiryForm.phone.trim()) {
      notify(
        lang === 'bn' ? 'অনুগ্রহ করে আপনার নাম ও ফোন নম্বর দিন।' : 'Please enter your name and phone number.',
        'error'
      );
      return;
    }
    setSubmittingInquiry(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: inquiryForm.name.trim(),
          email: inquiryForm.email.trim() || 'customer@kinboni.com',
          phone: inquiryForm.phone.trim(),
          subject: inquiryForm.productInterest || 'Bulk / Custom Order Inquiry',
          message:
            inquiryForm.message.trim() ||
            `Product inquiry: ${inquiryForm.productInterest || 'KINBONI Heritage Products'}`,
        }),
      });
      setInquiryForm({ name: '', phone: '', email: '', productInterest: '', message: '' });
      notify(
        lang === 'bn'
          ? 'আপনার অনুরোধ সফলভাবে পাঠানো হয়েছে। আমাদের প্রতিনিধি শীঘ্রই যোগাযোগ করবেন।'
          : 'Your inquiry has been sent. Our KINBONI team will call you shortly.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send inquiry.', 'error');
    } finally {
      setSubmittingInquiry(false);
    }
  };

  return (
    <main className="bg-[#F6FAF0] text-[#072516]">
      {/* 1. FULL-VIEWPORT INTERACTIVE HERO SHOWCASE SLIDER (Video 00:00 - 00:22) */}
      {sections?.showHero !== false && (
        <HeroShowcaseSlider
          products={products}
          banners={banners}
          settings={settings}
          lang={lang}
          navigate={navigate}
        />
      )}

      {/* 2. ORDER DIRECTLY SECTION WITH RETAIL / GIFT BULK TOGGLE + 3 STEPS (Video 00:22 - 00:24) */}
      <section
        className="py-14 sm:py-20 border-b border-[#0B3520]/8"
        style={{ background: 'linear-gradient(180deg, #F6FAF0 0%, #EAF4DF 100%)' }}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
          >
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
                <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
                <span>{lang === 'bn' ? 'অর্ডার করুন' : 'DIRECT ORDER'}</span>
              </div>
              <h2 className="font-serif-display font-normal text-[34px] sm:text-[44px] leading-[1.12] text-[#072516]">
                {lang === 'bn' ? (
                  <>
                    সরাসরি কিনবনি থেকে <em className="not-italic text-[#765A17]">অর্ডার</em> করুন
                  </>
                ) : (
                  <>
                    Order <em className="italic font-normal text-[#765A17]">directly</em> to your door
                  </>
                )}
              </h2>
              <p className="text-[15px] text-[#355442] leading-relaxed">
                {lang === 'bn'
                  ? 'পরিবারের দৈনন্দিন ব্যবহার কিংবা উৎসবের গিফট বক্স — পছন্দের প্যাক বেছে নিন, আমরা সারা বাংলাদেশে পৌঁছে দেব।'
                  : 'For your family table or festive corporate gifting — select your packs and enjoy nationwide Cash on Delivery.'}
              </p>
            </div>

            {/* Segmented Retail / Gift Bulk Selector matching video 00:23 */}
            <div
              role="group"
              aria-label={lang === 'bn' ? 'অর্ডারের ধরন' : 'Order type'}
              className="inline-flex flex-col sm:flex-row gap-2.5 p-2 rounded-[1.5rem] bg-white/80 border border-[#0B3520]/10 shadow-xs"
            >
              <button
                type="button"
                onClick={() => {
                  setOrderType('retail');
                  setActiveTab('all');
                }}
                className={`px-5 py-3 rounded-2xl text-left transition-all ${
                  orderType === 'retail'
                    ? 'bg-[#0B3520] text-[#F6FAF0] shadow-sm'
                    : 'text-[#072516] hover:bg-[#EEF7E4]'
                }`}
              >
                <span className="block text-[14px] font-semibold">
                  {lang === 'bn' ? 'ফ্যামিলি ও খুচরা অর্ডার' : 'Family & Retail Order'}
                </span>
                <span
                  className={`block text-[11.5px] mt-0.5 ${
                    orderType === 'retail' ? 'text-[#E3C57F]' : 'text-[#355442]'
                  }`}
                >
                  {lang === 'bn' ? '৫০০ গ্রাম থেকে ৫ কেজি প্যাক' : '500g to 5kg sealed packs'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderType('gift');
                  setActiveTab('combos');
                }}
                className={`px-5 py-3 rounded-2xl text-left transition-all ${
                  orderType === 'gift'
                    ? 'bg-[#0B3520] text-[#F6FAF0] shadow-sm'
                    : 'text-[#072516] hover:bg-[#EEF7E4]'
                }`}
              >
                <span className="block text-[14px] font-semibold">
                  {lang === 'bn' ? 'কম্বো ও গিফট বক্স' : 'Combos & Gift Boxes'}
                </span>
                <span
                  className={`block text-[11.5px] mt-0.5 ${
                    orderType === 'gift' ? 'text-[#E3C57F]' : 'text-[#355442]'
                  }`}
                >
                  {lang === 'bn' ? 'রমজান, শীত ও কর্পোরেট গিফট' : 'Seasonal & corporate bundles'}
                </span>
              </button>
            </div>
          </motion.div>

          {/* 3-Step Floating White Strip */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border border-[#0B3520]/10 rounded-[1.75rem] shadow-[0_14px_36px_-18px_rgba(7,37,22,0.12)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#0B3520]/10"
          >
            {[
              {
                step: lang === 'bn' ? '১' : '1',
                icon: ShoppingBag,
                title: lang === 'bn' ? 'পণ্য ও পরিমাণ বাছাই' : 'Choose Product & Pack',
                desc:
                  lang === 'bn'
                    ? 'বাছাইকৃত খেজুর, শীতকালীন খেজুরের গুড় বা কম্বো প্যাক বেছে নিন'
                    : 'Pick authentic dates, winter Khejurer Gur, or heritage gift combos',
              },
              {
                step: lang === 'bn' ? '২' : '2',
                icon: MapPin,
                title: lang === 'bn' ? 'ঠিকানা দিন' : 'Enter Delivery Address',
                desc:
                  lang === 'bn'
                    ? 'নাম, বাংলাদেশি মোবাইল নম্বর ও ৬৪ জেলার যেকোনো ঠিকানা'
                    : 'Add your name, mobile number, and doorstep address anywhere in Bangladesh',
              },
              {
                step: lang === 'bn' ? '৩' : '3',
                icon: Receipt,
                title: lang === 'bn' ? 'দেখে ক্যাশ পেমেন্ট' : 'Inspect & Pay on Delivery',
                desc:
                  lang === 'bn'
                    ? 'তাৎক্ষণিক অর্ডার আইডি পান — পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন'
                    : 'Get instant Order ID tracking and pay cash after inspecting your parcel',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="flex items-start gap-4 p-6 sm:p-7">
                  <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-full bg-[#0B3520] text-[#F6FAF0] flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#E3C57F]" />
                    </div>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#C9A14A] text-[#072516] text-[11px] font-bold flex items-center justify-center">
                      {item.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-serif-display text-[19px] font-normal text-[#072516]">
                      {item.title}
                    </h3>
                    <p className="text-[13.5px] text-[#355442] leading-relaxed mt-1">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </motion.div>

          {/* 3 Subtle Glass Benefit Pills below the 3 steps (matching video 00:24) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: lang === 'bn' ? 'শতভাগ ক্যাশ অন ডেলিভারি' : '100% Cash on Delivery',
                desc:
                  lang === 'bn'
                    ? 'কোনো অগ্রিম ঝামেলা ছাড়াই পণ্য হাতে পেয়ে পরিশোধ'
                    : 'Inspect your sealed parcel at your doorstep before paying',
              },
              {
                title: lang === 'bn' ? 'প্রতিনিধি নিশ্চিত করবেন' : 'Personal Phone Confirmation',
                desc:
                  lang === 'bn'
                    ? 'ঠিকানা ও ডেলিভারি সময় আমাদের টিম ফোনে নিশ্চিত করে'
                    : 'Our support team confirms delivery timing before dispatch',
              },
              {
                title: lang === 'bn' ? 'তাৎক্ষণিক ইনভয়েস ও ট্র্যাকিং' : 'Instant Receipt & Tracking',
                desc:
                  lang === 'bn'
                    ? 'যেকোনো সময় অর্ডার আইডি দিয়ে লাইভ স্ট্যাটাস দেখুন'
                    : 'Track your shipment live anytime with your KINBONI Order ID',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 px-5 py-4 rounded-2xl bg-white/65 border border-[#0B3520]/8"
              >
                <span className="mt-1 w-2 h-2 rounded-full bg-[#C9A14A] shrink-0" />
                <div>
                  <p className="text-[13.5px] font-semibold text-[#072516]">{item.title}</p>
                  <p className="text-[12.5px] text-[#355442] mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. TRADEMARK / BRAND SEAL SPOTLIGHT CARD (Video 00:25 - 00:27) */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={REVEAL_VIEWPORT}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[2.25rem] border border-[#0B3520]/10 shadow-[0_28px_70px_-30px_rgba(7,37,22,0.16)] p-7 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 items-center"
        >
          {/* Left: KINBONI Circular Emblem Seal */}
          <div className="md:col-span-5 flex items-center justify-center">
            <div className="relative w-52 h-52 sm:w-64 sm:h-64 rounded-full p-3 bg-gradient-to-br from-[#F6FAF0] via-[#E6F2D9] to-[#CFE4BA] border border-[#C9A14A]/35 shadow-[0_24px_50px_-20px_rgba(11,53,32,0.28)] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-2.5 rounded-full border border-dashed border-[#C9A14A]/45"
              />
              <img
                src={settings?.logoUrl || '/assets/aistudio/logo_2b84a276.jpg'}
                alt="KINBONI Pure & Natural Official Seal"
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover shadow-inner"
              />
            </div>
          </div>

          {/* Right: Heritage Identity Copy & Trust Chips */}
          <div className="md:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
              <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
              <span>{lang === 'bn' ? 'আমাদের পরিচয়' : 'OUR PURE SEAL'}</span>
            </div>

            <h2 className="font-serif-display font-normal text-[32px] sm:text-[42px] leading-[1.12] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  <em className="not-italic text-[#765A17]">কিনবনি</em> — খাঁটি ও প্রাকৃতিক খাবারের আস্থা
                </>
              ) : (
                <>
                  <em className="italic font-normal text-[#765A17]">KINBONI</em> — The Mark of Pure Harvest
                </>
              )}
            </h2>

            <p className="text-[15.5px] text-[#355442] leading-relaxed">
              {lang === 'bn'
                ? 'কিনবনি™ বাংলাদেশের খাঁটি ও ভেজালমুক্ত ঐতিহ্যবাহী খাবারের প্রতিশ্রুতি। সরাসরি মদিনার বাগান থেকে বাছাইকৃত খেজুর এবং যশোরের গাছিদের শীতকালীন খাঁটি খেজুরের গুড় আমাদের নিজস্ব মান যাচাইয়ের মাধ্যমে প্যাকেটজাত হয়ে আপনার ঘরে পৌঁছায়।'
                : 'KINBONI™ is our promise of pure, unrefined heritage food across Bangladesh. From hand-graded Madinah dates to small-batch winter Jashore Khejurer Gur, every jar and box is sealed under strict hygiene standards.'}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {[
                lang === 'bn' ? 'সরাসরি উৎস থেকে সংগ্রহ' : 'Direct Origin Sourcing',
                lang === 'bn' ? 'লিকেজ-প্রুফ ফুড-গ্রেড প্যাক' : 'Food-Grade Sealed Jars',
                lang === 'bn' ? 'শতভাগ কেমিক্যালমুক্ত' : 'Zero Added Sugar or Preservatives',
              ].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F6FAF0] border border-[#0B3520]/12 text-[12.5px] font-medium text-[#0B3520]"
                >
                  <Check className="w-3.5 h-3.5 text-[#765A17]" />
                  {pill}
                </span>
              ))}
            </div>

            <p className="text-[12.5px] text-[#355442]/80 pt-1">
              {lang === 'bn'
                ? 'বিশুদ্ধতার গ্যারান্টি: কিনবনি (KINBONI™), ঢাকা, বাংলাদেশ'
                : 'Authenticity guaranteed by KINBONI™ Heritage Foods, Dhaka, Bangladesh'}
            </p>
          </div>
        </motion.div>
      </section>

      {/* 4. WHY KINBONI — 4-COLUMN EDITORIAL TRUST STRIP (Video 00:27 - 00:29) */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={REVEAL_VIEWPORT}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12"
        >
          <div className="lg:col-span-6 space-y-3">
            <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
              <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
              <span>{lang === 'bn' ? 'কেন কিনবনি' : 'WHY KINBONI'}</span>
            </div>
            <h2 className="font-serif-display font-normal text-[36px] sm:text-[46px] leading-[1.1] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  যে মানে <em className="not-italic text-[#765A17]">আস্থা</em> রাখা যায়
                </>
              ) : (
                <>
                  Quality you can <em className="italic font-normal text-[#765A17]">trust</em> every day
                </>
              )}
            </h2>
          </div>
          <p className="lg:col-span-6 text-[15.5px] text-[#355442] leading-relaxed">
            {lang === 'bn'
              ? 'কিনবনি প্রতিটি ব্যাচে স্বাদ, বিশুদ্ধতা এবং পরিচ্ছন্ন প্যাকেজিংকে সর্বোচ্চ গুরুত্ব দেয়। প্রতিটি খেজুর এবং প্রতিটি জারের গুড় পরিবারের সবার জন্য সম্পূর্ণ নিরাপদ ও প্রাকৃতিক।'
              : 'At KINBONI, purity is never an afterthought. Every harvest batch is inspected for aroma, natural sweetness, and freshness before it leaves our Dhaka packing room.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              metric: lang === 'bn' ? '৬৪' : '64',
              icon: Truck,
              title: lang === 'bn' ? '৬৪ জেলায় ডেলিভারি' : '64 Districts Delivery',
              desc:
                lang === 'bn'
                  ? 'ঢাকা ও সারাদেশে নির্ভরযোগ্য ক্যাশ অন ডেলিভারি ও দ্রুত ডিসপ্যাচ।'
                  : 'Fast doorstep delivery across Dhaka and every district of Bangladesh.',
            },
            {
              metric: '100%',
              icon: ShieldCheck,
              title: lang === 'bn' ? 'শতভাগ খাঁটি ও প্রাকৃতিক' : '100% Pure & Natural',
              desc:
                lang === 'bn'
                  ? 'কোনো চিনি, কৃত্রিম রঙ বা প্রিজারভেটিভ ছাড়াই প্রাকৃতিক বিশুদ্ধতা।'
                  : 'Zero refined sugar, zero artificial essence, zero preservatives.',
            },
            {
              metric: '03',
              icon: Package,
              title: lang === 'bn' ? 'হাইজেনিক সিলড প্যাক' : 'Hygienic Sealed Packing',
              desc:
                lang === 'bn'
                  ? 'লিকেজ-প্রুফ ফুড-গ্রেড জার ও শক্ত গিফট বক্সে নিরাপদ পরিবহন।'
                  : 'Leak-proof food-grade jars and protective boxes built for transit.',
            },
            {
              metric: '05',
              icon: Sparkles,
              title: lang === 'bn' ? 'বাছাইকৃত সিগনেচার কালেকশন' : 'Curated Heritage Line',
              desc:
                lang === 'bn'
                  ? 'আজওয়া, মেডজুল, ঝোলা গুড়, পাটালি গুড় ও প্রিমিয়াম ফ্যামিলি কম্বো।'
                  : 'Ajwa, Medjool, Jhola Gur, Patali Gur, and Royal Gift Combos.',
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, delay: i * 0.08 }}
                className="pt-6 border-t border-[#0B3520]/15 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif-display text-[30px] font-light text-[#765A17] tabular-nums leading-none">
                    {item.metric}
                  </span>
                  <Icon className="w-5 h-5 text-[#165233]/75" />
                </div>
                <h3 className="font-serif-display text-[20px] font-normal text-[#072516]">
                  {item.title}
                </h3>
                <p className="text-[14px] text-[#355442] leading-relaxed">{item.desc}</p>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* 5. "SEE THE DIFFERENCE UP CLOSE" — 5 INTERACTIVE CIRCULAR MEDALLIONS (Video 00:29 - 00:30) */}
      <section
        id="kinboni-varieties"
        className="py-14 sm:py-20 border-y border-[#0B3520]/8"
        style={{ background: 'linear-gradient(180deg, #F1F8EA 0%, #E2F0D5 100%)' }}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.6 }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
          >
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
                <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
                <span>{lang === 'bn' ? 'স্বাদ চিনুন' : 'KNOW YOUR HARVEST'}</span>
              </div>
              <h2 className="font-serif-display font-normal text-[34px] sm:text-[44px] leading-[1.1] text-[#072516]">
                {lang === 'bn' ? (
                  <>
                    কাছ থেকে দেখুন <em className="not-italic text-[#765A17]">পার্থক্য</em>
                  </>
                ) : (
                  <>
                    See the <em className="italic font-normal text-[#765A17]">difference</em> up close
                  </>
                )}
              </h2>
            </div>
            <p className="text-[14px] text-[#355442]">
              {lang === 'bn'
                ? 'যেকোনো পণ্যে ক্লিক করে বিস্তারিত ও দাম দেখুন'
                : 'Click any variety for full details & pack pricing'}
            </p>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8">
            {closeUpMedallions.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, delay: idx * 0.07 }}
                onClick={() => {
                  if (item.product) setQuickViewProduct(item.product);
                  else navigate(`/product/${item.slug}`);
                }}
                className="group flex flex-col items-center text-center cursor-pointer"
              >
                <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-2 bg-white/85 border border-white shadow-[0_18px_38px_-16px_rgba(7,37,22,0.22)] transition-all duration-500 group-hover:-translate-y-2 group-hover:border-[#C9A14A]/70 group-hover:shadow-[0_24px_48px_-14px_rgba(118,90,23,0.3)]">
                  <div className="w-full h-full rounded-full overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.fullName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                </div>
                <span className="mt-4 font-serif-display text-[20px] font-normal text-[#072516] group-hover:text-[#765A17] transition-colors">
                  {item.shortLabel}
                </span>
                <span className="text-[12.5px] font-semibold text-[#355442] tabular-nums mt-0.5">
                  {formatBdt(item.price, lang)}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FULL-WIDTH DEEP FOREST EMERALD FEATURE BAND (Video 00:30 - 00:32) */}
      <section
        className="relative overflow-hidden py-12 sm:py-16 text-[#F6FAF0]"
        style={{
          background: 'linear-gradient(110deg, #0B3520 0%, #1F6440 50%, #0B3520 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(169,208,138,0.18),transparent_62%)]"
        />
        <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 flex items-baseline gap-4 justify-center md:justify-start">
            <span
              className="font-serif-display font-light text-[64px] sm:text-[84px] leading-none bg-clip-text text-transparent tabular-nums"
              style={{
                backgroundImage: 'linear-gradient(180deg, #F5E2AD 0%, #C39A3E 100%)',
              }}
            >
              {lang === 'bn' ? '৬৪' : '64'}
            </span>
            <span className="text-[17px] sm:text-[19px] leading-snug text-[#EEF7E4]/90 font-medium">
              {lang === 'bn' ? (
                <>
                  জেলায় খাঁটি স্বাদ,
                  <br />
                  প্রতিদিন।
                </>
              ) : (
                <>
                  Districts served,
                  <br />
                  every single day.
                </>
              )}
            </span>
          </div>

          <div className="md:col-span-4 flex justify-center">
            <div className="w-56 h-36 sm:w-64 sm:h-40 rounded-2xl overflow-hidden border border-[#E3C57F]/35 shadow-[0_22px_50px_rgba(0,0,0,0.35)]">
              <img
                src="/src/assets/images/product_heritage_combo_1796808134764.jpg"
                alt="KINBONI Signature Combo"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-4 flex justify-center md:justify-end">
            <button
              type="button"
              onClick={() => navigate('/category/premium-combo-packages')}
              className="group inline-flex items-center gap-3 pl-7 pr-2.5 py-2.5 rounded-full bg-[#C9A14A] hover:bg-[#E3C57F] text-[#072516] text-[15px] font-semibold transition-all duration-300 shadow-[0_14px_32px_rgba(0,0,0,0.28)] whitespace-nowrap"
            >
              <span>{lang === 'bn' ? 'কম্বো অফার দেখুন' : 'Explore combo boxes'}</span>
              <span className="w-9 h-9 rounded-full bg-[#072516]/12 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-[#072516] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 7. INTERACTIVE FILTERABLE PRODUCT CATALOG (Video 00:42 - 00:48 — Real Purchasable KINBONI Products!) */}
      {sections?.showBestSellers !== false && (
        <section id="kinboni-products" className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto space-y-3 mb-9"
          >
            <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
              <span className="w-6 h-[1.5px] bg-[#C9A14A]" />
              <span>{lang === 'bn' ? 'কিনবনির সংগ্রহ' : 'KINBONI CATALOG'}</span>
              <span className="w-6 h-[1.5px] bg-[#C9A14A]" />
            </div>
            <h2 className="font-serif-display font-normal text-[36px] sm:text-[46px] leading-[1.1] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  আমাদের <em className="not-italic text-[#765A17]">খাঁটি পণ্যের</em> সম্ভার
                </>
              ) : (
                <>
                  Explore Our <em className="italic font-normal text-[#765A17]">Pure</em> Collection
                </>
              )}
            </h2>
            <p className="text-[15px] text-[#355442]">
              {lang === 'bn'
                ? 'বাছাইকৃত মদিনার খেজুর, যশোরের ঐতিহ্যবাহী খেজুরের গুড় ও প্রিমিয়াম ফ্যামিলি কম্বো — সরাসরি অর্ডার করুন।'
                : 'Hand-graded Madinah Dates, authentic winter Jashore Khejurer Gur, and curated family combos.'}
            </p>
          </motion.div>

          {/* Centered Deep-Forest Pill Filter Tabs (Matching Video 00:43 - 00:48!) */}
          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'পণ্যের ক্যাটাগরি' : 'Product filter tabs'}
            className="flex flex-wrap items-center justify-center gap-2 mb-10"
          >
            {(
              [
                ['all', lang === 'bn' ? 'সব পণ্য' : 'All Products'],
                ['dates', lang === 'bn' ? 'প্রিমিয়াম খেজুর' : 'Premium Dates'],
                ['gur', lang === 'bn' ? 'খেজুরের গুড়' : 'Khejurer Gur'],
                ['combos', lang === 'bn' ? 'কম্বো প্যাক' : 'Combo Packs'],
                ['best', lang === 'bn' ? 'বেস্ট সেলার' : 'Best Sellers'],
              ] as const
            ).map(([id, label]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`relative px-5 py-2.5 text-[13.5px] font-semibold rounded-full transition-all duration-300 cursor-pointer ${
                    active
                      ? 'bg-[#0B3520] text-[#F6FAF0] shadow-[0_10px_24px_-10px_rgba(11,53,32,0.5)]'
                      : 'bg-white/85 text-[#284735] border border-[#0B3520]/12 hover:border-[#C9A14A] hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Animated Product Grid */}
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
          >
            <AnimatePresence mode="popLayout">
              {tabProducts.map((product) => (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-2.5 px-7 py-3 rounded-full border border-[#0B3520]/20 bg-white hover:bg-[#0B3520] hover:text-[#F6FAF0] text-[#072516] text-[14.5px] font-semibold transition-all duration-300"
            >
              <span>{lang === 'bn' ? 'সকল পণ্য দেখুন' : 'View Complete Catalog'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* 8. EDITORIAL HERITAGE STORY + 5-STEP HARVEST-TO-JAR PROCESS (Video 00:32 - 00:36) */}
      <section
        className="py-16 sm:py-22 border-y border-[#0B3520]/8"
        style={{ background: 'linear-gradient(180deg, #F5FAEF 0%, #DDEDCC 100%)' }}
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Full-Bleed Rounded Editorial Banner */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.65 }}
            className="relative rounded-[2.25rem] overflow-hidden min-h-[340px] sm:min-h-[420px] flex items-end p-7 sm:p-12 shadow-[0_24px_60px_-24px_rgba(7,37,22,0.3)]"
          >
            <img
              src="/src/assets/images/hero_kinboni_heritage_1796808134807.jpg"
              alt="KINBONI Heritage Sourcing"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#072516]/90 via-[#072516]/45 to-[#072516]/10"
            />
            <div className="relative z-10 max-w-2xl space-y-3 text-[#F6FAF0]">
              <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#E3C57F]">
                <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
                <span>{lang === 'bn' ? 'আমাদের গল্প' : 'OUR HERITAGE STORY'}</span>
              </div>
              <h2 className="font-serif-display font-normal text-[34px] sm:text-[48px] leading-[1.1]">
                {lang === 'bn' ? (
                  <>
                    ঐতিহ্যে যার শিকড়, বিশুদ্ধতায় যার <em className="not-italic text-[#E3C57F]">পরিশুদ্ধি</em>।
                  </>
                ) : (
                  <>
                    Rooted in tradition, sealed in <em className="italic font-normal text-[#E3C57F]">purity</em>.
                  </>
                )}
              </h2>
            </div>
          </motion.div>

          {/* 5-Step "Harvest to Home" Horizontal Timeline (Video 00:36) */}
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <h3 className="font-serif-display font-normal text-[30px] sm:text-[36px] text-[#072516]">
                {lang === 'bn' ? (
                  <>
                    <em className="not-italic text-[#765A17]">সংগ্রহ</em> থেকে আপনার ঘরে
                  </>
                ) : (
                  <>
                    <em className="italic font-normal text-[#765A17]">Harvest</em> to your table
                  </>
                )}
              </h3>
              <span className="text-[12.5px] font-semibold uppercase tracking-[0.16em] text-[#355442]">
                {lang === 'bn' ? 'মান নিয়ন্ত্রণের ৫ ধাপ' : '5-STEP QUALITY PROCESS'}
              </span>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {[
                {
                  step: lang === 'bn' ? 'ধাপ ০১' : 'STEP 01',
                  title: lang === 'bn' ? 'সরাসরি সংগ্রহ' : 'Origin Selection',
                  desc:
                    lang === 'bn'
                      ? 'মদিনার বাগান ও যশোরের দক্ষ গাছিদের কাছ থেকে সরাসরি সংগ্রহ।'
                      : 'Direct partnerships with Madinah growers and Jashore winter tappers.',
                },
                {
                  step: lang === 'bn' ? 'ধাপ ০২' : 'STEP 02',
                  title: lang === 'bn' ? 'বাছাই ও গ্রেডিং' : 'Hand Grading',
                  desc:
                    lang === 'bn'
                      ? 'প্রতিটি খেজুর ও গুড়ের ব্যাচ আকার, রঙ ও ঘ্রাণ দেখে বাছাই।'
                      : 'Every batch is graded for size, moisture, and natural aroma.',
                },
                {
                  step: lang === 'bn' ? 'ধাপ ০৩' : 'STEP 03',
                  title: lang === 'bn' ? 'প্রাকৃতিক প্রক্রিয়া' : 'Pure Craft',
                  desc:
                    lang === 'bn'
                      ? 'কোনো চিনি বা কেমিক্যাল ছাড়াই ঐতিহ্যবাহী মৃদু আঁচে তৈরি গুড়।'
                      : 'Slow-reduced winter palm sap with zero artificial additives.',
                },
                {
                  step: lang === 'bn' ? 'ধাপ ০৪' : 'STEP 04',
                  title: lang === 'bn' ? 'হাইজেনিক সিলিং' : 'Hygienic Sealing',
                  desc:
                    lang === 'bn'
                      ? 'লিকেজ-প্রুফ ফুড-গ্রেড জার ও শক্ত বক্সে সুরক্ষিত প্যাকেজিং।'
                      : 'Tamper-sealed food-grade jars and reinforced gift cartons.',
                },
                {
                  step: lang === 'bn' ? 'ধাপ ০৫' : 'STEP 05',
                  title: lang === 'bn' ? 'দ্রুত হোম ডেলিভারি' : 'Nationwide COD',
                  desc:
                    lang === 'bn'
                      ? '৬৪ জেলায় দ্রুত হোম ডেলিভারি ও হাতে পেয়ে ক্যাশ পেমেন্ট।'
                      : 'Fast dispatch to 64 districts with doorstep Cash on Delivery.',
                },
              ].map((s, idx) => (
                <motion.li
                  key={s.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={REVEAL_VIEWPORT}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  className="bg-white/75 backdrop-blur-xs border border-[#0B3520]/10 rounded-2xl p-5 space-y-2"
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#765A17]">
                    {s.step}
                  </span>
                  <h4 className="font-serif-display text-[20px] font-normal text-[#072516]">
                    {s.title}
                  </h4>
                  <p className="text-[13.5px] text-[#355442] leading-relaxed">{s.desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 9. QUALITY PROMISE WITH ROTATING CIRCULAR SEAL & AUTO-SLIDING CIRCLE (Video 00:37 - 00:41) */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
              <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
              <span>{lang === 'bn' ? 'মানের অঙ্গীকার' : 'QUALITY PROMISE'}</span>
            </div>
            <h2 className="font-serif-display font-normal text-[36px] sm:text-[48px] leading-[1.08] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  মানের প্রতিশ্রুতি, <em className="not-italic text-[#765A17]">প্রতিবার।</em>
                </>
              ) : (
                <>
                  A promise of purity, <em className="italic font-normal text-[#765A17]">every time.</em>
                </>
              )}
            </h2>
            <p className="text-[15.5px] text-[#355442] leading-relaxed">
              {lang === 'bn'
                ? 'কিনবনিতে বিশুদ্ধতা কোনো একটি ধাপ নয় — সংগ্রহ থেকে শুরু করে আপনার হাতে পৌঁছানো পর্যন্ত প্রতিটি মুহূর্তে আমাদের অঙ্গীকার।'
                : 'At KINBONI, purity is not a single step — it is our commitment from harvest selection to the moment you unseal the jar.'}
            </p>
          </div>

          {/* Rotating Circular Text Seal Badge (Matching video 00:37 - 00:38!) */}
          <button
            type="button"
            onClick={() => navigate('/shop')}
            aria-label={lang === 'bn' ? 'আমাদের পণ্য দেখুন' : 'Browse KINBONI products'}
            className="relative w-28 h-28 shrink-0 self-start sm:self-end flex items-center justify-center group cursor-pointer"
          >
            <motion.svg
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              viewBox="0 0 120 120"
              className="w-full h-full text-[#355442]"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="kinboniSealCircle"
                  d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                />
              </defs>
              <text fontSize="9.2" fontWeight="600" letterSpacing="2.4" fill="currentColor">
                <textPath href="#kinboniSealCircle">
                  KINBONI™ PURE &amp; NATURAL • 100% AUTHENTIC •
                </textPath>
              </text>
            </motion.svg>
            <span className="absolute w-12 h-12 rounded-full bg-[#0B3520] group-hover:bg-[#165233] text-[#E3C57F] flex items-center justify-center shadow-md transition-colors">
              <ArrowUpRight className="w-5 h-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Circular Auto-Sliding Showcase with Dot Indicators */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] rounded-full p-3 bg-gradient-to-br from-white via-[#EEF7E4] to-[#CDE3B8] border border-[#0B3520]/10 shadow-[0_26px_60px_-24px_rgba(7,37,22,0.22)] overflow-hidden">
              <AnimatePresence mode="sync">
                <motion.img
                  key={qualityGallery[qualitySlideIdx].src}
                  src={qualityGallery[qualitySlideIdx].src}
                  alt={qualityGallery[qualitySlideIdx].alt}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] rounded-full object-cover"
                />
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2 mt-5">
              {qualityGallery.map((g, idx) => (
                <button
                  key={g.src}
                  type="button"
                  onClick={() => setQualitySlideIdx(idx)}
                  aria-label={`Quality slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === qualitySlideIdx ? 'w-7 bg-[#C9A14A]' : 'w-2 bg-[#0B3520]/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Right: Numbered 01-04 Commitments */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h3 className="font-serif-display font-normal text-[28px] sm:text-[34px] text-[#072516]">
                {lang === 'bn' ? (
                  <>
                    যত্নে <em className="not-italic text-[#765A17]">প্রক্রিয়াজাত</em>
                  </>
                ) : (
                  <>
                    Crafted with <em className="italic font-normal text-[#765A17]">care</em>
                  </>
                )}
              </h3>
              <p className="text-[14.5px] text-[#355442] mt-1.5">
                {lang === 'bn'
                  ? 'প্রতিটি ধাপে কঠোর মান যাচাই নিশ্চিত করে আপনার পরিবারের জন্য সেরা স্বাদ।'
                  : 'Careful handling at every step ensures each jar and box earns its place on your family table.'}
              </p>
            </div>

            <ol className="divide-y divide-[#0B3520]/10 border-t border-[#0B3520]/10">
              {[
                {
                  num: lang === 'bn' ? '০১' : '01',
                  title: lang === 'bn' ? 'ধারাবাহিক বিশুদ্ধতা' : 'Consistent Purity',
                  desc:
                    lang === 'bn'
                      ? 'প্রতিটি ব্যাচে একই প্রাকৃতিক স্বাদ ও ঘ্রাণ বজায় রাখা আমাদের লক্ষ্য।'
                      : 'Every batch is tested for natural flavor, moisture, and freshness.',
                },
                {
                  num: lang === 'bn' ? '০২' : '02',
                  title: lang === 'bn' ? 'যত্নশীল বাছাই' : 'Careful Hand Sorting',
                  desc:
                    lang === 'bn'
                      ? 'নরম, তাজা ও নিখুঁত খেজুর হাতে বাছাই করে প্যাক করা হয়।'
                      : 'Only plump, unblemished dates and pure winter gur make the final pack.',
                },
                {
                  num: lang === 'bn' ? '০৩' : '03',
                  title: lang === 'bn' ? 'পরিচ্ছন্ন ও নিরাপদ প্যাকেজিং' : 'Clean, Leak-Proof Packing',
                  desc:
                    lang === 'bn'
                      ? 'দীর্ঘ ভ্রমণেও গুড়ের জার ও খেজুরের বক্স অক্ষত থাকে।'
                      : 'Double-sealed jars prevent leaks across nationwide courier routes.',
                },
                {
                  num: lang === 'bn' ? '০৪' : '04',
                  title: lang === 'bn' ? 'নির্ভরযোগ্য ক্যাশ অন ডেলিভারি' : 'Trusted Nationwide COD',
                  desc:
                    lang === 'bn'
                      ? 'হাতে পেয়ে যাচাই করে মূল্য পরিশোধের সম্পূর্ণ নিশ্চয়তা।'
                      : 'Inspect your order at delivery across Dhaka and all 64 districts.',
                },
              ].map((row) => (
                <li key={row.num} className="py-4 flex items-start gap-5">
                  <span className="font-mono text-[13px] font-semibold text-[#765A17] pt-1">
                    {row.num}
                  </span>
                  <div>
                    <p className="font-semibold text-[15.5px] text-[#072516]">{row.title}</p>
                    <p className="text-[13.5px] text-[#355442] mt-0.5 leading-relaxed">
                      {row.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 10. VERIFIED CUSTOMER REVIEWS */}
      {sections?.showReviews !== false && reviews.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
                <span className="w-7 h-[1.5px] bg-[#C9A14A]" />
                <span>{lang === 'bn' ? 'গ্রাহকদের ভালোবাসা' : 'CUSTOMER REVIEWS'}</span>
              </div>
              <h2 className="font-serif-display font-normal text-[32px] sm:text-[40px] text-[#072516]">
                {lang === 'bn' ? (
                  <>
                    ক্রেতাদের <em className="not-italic text-[#765A17]">মতামত</em>
                  </>
                ) : (
                  <>
                    Loved by <em className="italic font-normal text-[#765A17]">Families</em> Across Bangladesh
                  </>
                )}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.slice(0, 3).map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#0B3520]/10 rounded-[1.5rem] p-6 shadow-[0_10px_28px_-16px_rgba(7,37,22,0.12)] flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#C9A14A]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < rev.rating ? 'fill-[#C9A14A]' : 'text-[#0B3520]/15'}`}
                        />
                      ))}
                    </div>
                    {rev.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#165233]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {lang === 'bn' ? 'ভেরিফায়েড' : 'Verified'}
                      </span>
                    )}
                  </div>
                  <p className="text-[14px] text-[#284735] leading-relaxed">“{rev.comment}”</p>
                </div>

                <div className="pt-3 border-t border-[#0B3520]/8 flex items-center justify-between text-[12px]">
                  <div>
                    <p className="font-semibold text-[#072516]">{rev.authorName}</p>
                    <p className="text-[#355442]">{rev.authorLocation || 'Bangladesh'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${rev.productSlug}`)}
                    className="font-semibold text-[#765A17] hover:text-[#0B3520] truncate max-w-[140px]"
                  >
                    {pickLang(lang, rev.productNameEn, rev.productNameBn)}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 11. SPLIT BOTANICAL CONTACT / BULK & CUSTOM ORDER SECTION (Video 00:49 - 00:51) */}
      <section
        id="kinboni-contact"
        className="py-16 sm:py-22 border-t border-[#0B3520]/8"
        style={{ background: 'linear-gradient(180deg, #F6FAF0 0%, #EAF3E0 100%)' }}
      >
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#765A17]">
              <span className="w-6 h-[1.5px] bg-[#C9A14A]" />
              <span>{lang === 'bn' ? 'যোগাযোগ ও অনুসন্ধান' : 'CONTACT & BULK INQUIRY'}</span>
              <span className="w-6 h-[1.5px] bg-[#C9A14A]" />
            </div>
            <h2 className="font-serif-display font-normal text-[36px] sm:text-[46px] leading-[1.1] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  বিশেষ অর্ডার বা <em className="not-italic text-[#765A17]">যোগাযোগ</em> করুন
                </>
              ) : (
                <>
                  Request a <em className="italic font-normal text-[#765A17]">quote</em> or say hello
                </>
              )}
            </h2>
            <p className="text-[15px] text-[#355442]">
              {lang === 'bn'
                ? 'কর্পোরেট গিফট, পারিবারিক অনুষ্ঠান বা পাইকারি অর্ডারের জন্য আপনার তথ্য দিন — আমাদের টিম যোগাযোগ করবে।'
                : 'Planning family gift boxes, Ramadan hampers, or bulk orders? Share your needs and our KINBONI team will call you.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
            {/* Left Pastel Botanical Info Card (Video 00:50) */}
            <div
              className="lg:col-span-5 rounded-[2rem] p-7 sm:p-9 border border-[#0B3520]/10 flex flex-col justify-between space-y-8"
              style={{
                background: 'linear-gradient(160deg, #E6F2D9 0%, #C7E1AE 100%)',
              }}
            >
              <div className="space-y-3">
                <h3 className="font-serif-display font-normal text-[26px] sm:text-[30px] leading-snug text-[#072516]">
                  {lang === 'bn'
                    ? 'চলুন আপনার খাঁটি খাবারের প্রয়োজন নিয়ে কথা বলি।'
                    : 'Let’s talk about your pure harvest order.'}
                </h3>
                <p className="text-[14.5px] text-[#284735] leading-relaxed">
                  {lang === 'bn'
                    ? 'একটি প্যাক হোক বা বড় পারিবারিক গিফট কম্বো — আমরা সাহায্য করতে প্রস্তুত।'
                    : 'Whether a single jar of winter Jhola Gur or 50 festive gift boxes — we are happy to help.'}
                </p>
              </div>

              <ul className="space-y-4 text-[14px] text-[#072516]">
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center shrink-0 text-[#0B3520]">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#355442]">
                      {lang === 'bn' ? 'ফোন' : 'Phone'}
                    </span>
                    <span className="font-semibold">
                      {settings?.phone || '+880 1711-000000'}
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center shrink-0 text-[#0B3520]">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#355442]">
                      {lang === 'bn' ? 'ঠিকানা' : 'Address'}
                    </span>
                    <span className="font-medium leading-snug block">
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
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center shrink-0 text-[#0B3520]">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#355442]">
                      {lang === 'bn' ? 'ইমেইল' : 'Email'}
                    </span>
                    <span className="font-semibold">
                      {settings?.email || 'support@kinboni.com'}
                    </span>
                  </div>
                </li>
              </ul>
            </div>

            {/* Right Clean White Inquiry Form Card (Video 00:50) */}
            <form
              onSubmit={handleInquirySubmit}
              className="lg:col-span-7 bg-white rounded-[2rem] border border-[#0B3520]/10 shadow-[0_22px_50px_-24px_rgba(7,37,22,0.14)] p-7 sm:p-9 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="inq-name" className="block text-[12.5px] font-semibold text-[#072516]">
                    {lang === 'bn' ? 'নাম *' : 'Full Name *'}
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={inquiryForm.name}
                    onChange={(e) => setInquiryForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder={lang === 'bn' ? 'আপনার পুরো নাম' : 'Your full name'}
                    className="w-full px-4 py-3 rounded-xl bg-[#F6FAF0] border border-[#0B3520]/12 text-[14px] text-[#072516] focus:outline-none focus:border-[#C9A14A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="inq-phone" className="block text-[12.5px] font-semibold text-[#072516]">
                    {lang === 'bn' ? 'ফোন নম্বর *' : 'Phone Number *'}
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    value={inquiryForm.phone}
                    onChange={(e) => setInquiryForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                    className="w-full px-4 py-3 rounded-xl bg-[#F6FAF0] border border-[#0B3520]/12 text-[14px] text-[#072516] focus:outline-none focus:border-[#C9A14A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="inq-email" className="block text-[12.5px] font-semibold text-[#072516]">
                    {lang === 'bn' ? 'ইমেইল' : 'Email'}
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    value={inquiryForm.email}
                    onChange={(e) => setInquiryForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#F6FAF0] border border-[#0B3520]/12 text-[14px] text-[#072516] focus:outline-none focus:border-[#C9A14A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="inq-product" className="block text-[12.5px] font-semibold text-[#072516]">
                    {lang === 'bn' ? 'পণ্যের অনুসন্ধান' : 'Product Interest'}
                  </label>
                  <select
                    id="inq-product"
                    value={inquiryForm.productInterest}
                    onChange={(e) =>
                      setInquiryForm((f) => ({ ...f, productInterest: e.target.value }))
                    }
                    className="w-full px-4 py-3 rounded-xl bg-[#F6FAF0] border border-[#0B3520]/12 text-[14px] text-[#072516] focus:outline-none focus:border-[#C9A14A]"
                  >
                    <option value="">
                      {lang === 'bn' ? 'একটি পণ্য নির্বাচন করুন' : 'Select a product'}
                    </option>
                    <option value="Select Ajwa Dates">
                      {lang === 'bn' ? 'বাছাইকৃত আজওয়া খেজুর' : 'Select Ajwa Dates'}
                    </option>
                    <option value="Jumbo Medjool Dates">
                      {lang === 'bn' ? 'জাম্বো মেডজুল খেজুর' : 'Jumbo Medjool Dates'}
                    </option>
                    <option value="Traditional Jhola Gur">
                      {lang === 'bn' ? 'ঐতিহ্যবাহী ঝোলা গুড়' : 'Traditional Jhola Gur'}
                    </option>
                    <option value="Nolen Patali Gur">
                      {lang === 'bn' ? 'নলেন পাটালি গুড়' : 'Nolen Patali Gur'}
                    </option>
                    <option value="Heritage Combo / Bulk Gift">
                      {lang === 'bn' ? 'কম্বো প্যাক / কর্পোরেট গিফট' : 'Heritage Combo / Bulk Gift'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="inq-msg" className="block text-[12.5px] font-semibold text-[#072516]">
                  {lang === 'bn' ? 'বার্তা' : 'Message'}
                </label>
                <textarea
                  id="inq-msg"
                  rows={3}
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder={
                    lang === 'bn'
                      ? 'পরিমাণ, ডেলিভারির স্থান বা অন্য কোনো তথ্য...'
                      : 'Quantity, delivery district, or gift notes...'
                  }
                  className="w-full px-4 py-3 rounded-xl bg-[#F6FAF0] border border-[#0B3520]/12 text-[14px] text-[#072516] focus:outline-none focus:border-[#C9A14A] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingInquiry}
                className="group inline-flex items-center gap-3 pl-7 pr-2.5 py-2.5 rounded-full bg-[#0B3520] hover:bg-[#165233] text-[#F6FAF0] text-[14.5px] font-semibold transition-all duration-300 disabled:opacity-60"
              >
                <span>
                  {submittingInquiry
                    ? lang === 'bn'
                      ? 'পাঠানো হচ্ছে...'
                      : 'Sending...'
                    : lang === 'bn'
                    ? 'কোটেশনের অনুরোধ পাঠান'
                    : 'Send Inquiry'}
                </span>
                <span className="w-8 h-8 rounded-full bg-[#C9A14A]/20 flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 text-[#E3C57F] transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            </form>
          </div>

          {/* Compact FAQ Accordion */}
          {sections?.showFaq !== false && (
            <div className="max-w-3xl mx-auto pt-4 space-y-3">
              {[
                {
                  id: 'faq-1',
                  q:
                    lang === 'bn'
                      ? 'কিভাবে অর্ডার করব এবং পেমেন্ট কিভাবে হবে?'
                      : 'How do I place an order and pay?',
                  a:
                    lang === 'bn'
                      ? 'আপনার পছন্দের পণ্য কার্টে যোগ করে নাম, মোবাইল নম্বর ও ঠিকানা দিয়ে অর্ডার কনফার্ম করুন। সারাদেশে ক্যাশ অন ডেলিভারিতে পণ্য হাতে পেয়ে মূল্য পরিশোধ করতে পারবেন।'
                      : 'Add your preferred dates, Khejurer Gur, or combos to your bag and complete checkout with your Bangladesh address. Pay in cash upon delivery after inspecting your parcel.',
                },
                {
                  id: 'faq-2',
                  q:
                    lang === 'bn'
                      ? 'আপনাদের খেজুরের গুড় কি শতভাগ খাঁটি ও চিনিমুক্ত?'
                      : 'Is KINBONI Khejurer Gur 100% pure and sugar-free?',
                  a:
                    lang === 'bn'
                      ? 'হ্যাঁ, আমাদের ঝোলা গুড় ও পাটালি গুড় যশোরের গাছিদের কাছ থেকে শীতকালীন তাজা রস জ্বাল দিয়ে সম্পূর্ণ প্রাকৃতিকভাবে তৈরি।'
                      : 'Yes. Both our Jhola Gur and Patali Gur are crafted directly from fresh winter Jashore palm sap with zero added refined sugar or chemicals.',
                },
                {
                  id: 'faq-3',
                  q:
                    lang === 'bn'
                      ? 'ঢাকা ও ঢাকার বাইরে ডেলিভারি সময় কতদিন?'
                      : 'How long does delivery take inside and outside Dhaka?',
                  a:
                    lang === 'bn'
                      ? 'ঢাকা মেট্রোতে ২৪–৪৮ ঘণ্টা এবং ঢাকার বাইরে সারা বাংলাদেশের ৬৪ জেলায় ২–৪ কর্মদিবসের মধ্যে হোম ডেলিভারি পৌঁছে যায়।'
                      : 'Inside Dhaka Metro delivery takes 24–48 hours; across all other 64 districts it takes 2–4 business days.',
                },
              ].map((item) => {
                const open = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white/90 border border-[#0B3520]/10 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaqId(open ? null : item.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-[15px] text-[#072516] hover:text-[#765A17] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#765A17] transition-transform duration-200 ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-[14px] text-[#355442] leading-relaxed border-t border-[#0B3520]/6 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
