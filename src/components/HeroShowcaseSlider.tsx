import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ProductDTO } from '../types/ecommerce.ts';
import { formatBdt, getEffectivePriceBdt } from '../lib/commerce.ts';
import { pickLang } from '../lib/i18n.ts';

interface HeroShowcaseSliderProps {
  products: ProductDTO[];
  lang: 'en' | 'bn';
  navigate: (path: string) => void;
}

interface HeroSlideItem {
  id: string | number;
  slug: string;
  nameEn: string;
  nameBn: string;
  shortEn: string;
  shortBn: string;
  descEn: string;
  descBn: string;
  price: number;
  imageUrl: string;
}

const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'fallback-ajwa',
    slug: 'select-ajwa-dates',
    nameEn: 'Select Ajwa Dates',
    nameBn: 'বাছাইকৃত আজওয়া খেজুর',
    shortEn: 'Ajwa Dates',
    shortBn: 'আজওয়া',
    descEn: 'Soft, dark mahogany Madinah dates with balanced natural sweetness and rich velvety texture.',
    descBn: 'মদিনার বাছাইকৃত নরম, গাঢ় বাদামি আজওয়া খেজুর — প্রাকৃতিক মিষ্টতা ও খাঁটি স্বাদের অনন্য সমন্বয়।',
    price: 790,
    imageUrl: '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
  },
  {
    id: 'fallback-medjool',
    slug: 'jumbo-medjool-dates',
    nameEn: 'Jumbo Medjool Dates',
    nameBn: 'জাম্বো মেডজুল খেজুর',
    shortEn: 'Medjool',
    shortBn: 'মেডজুল',
    descEn: 'Plump amber-brown dates celebrated for honeyed caramel softness and generous bite.',
    descBn: 'বড় ও রসালো প্রিমিয়াম মেডজুল খেজুর — প্রাকৃতিক ক্যারামেল স্বাদ ও নরম টেক্সচারের জন্য সেরা।',
    price: 920,
    imageUrl: '/src/assets/images/product_medjool_dates_1796808134355.jpg',
  },
  {
    id: 'fallback-jhola',
    slug: 'traditional-jhola-gur',
    nameEn: 'Traditional Jhola Gur',
    nameBn: 'ঐতিহ্যবাহী ঝোলা গুড়',
    shortEn: 'Jhola Gur',
    shortBn: 'ঝোলা গুড়',
    descEn: 'Slow-reduced winter date palm nectar from Jashore — silky, fragrant, and 100% unrefined.',
    descBn: 'যশোরের শীতকালীন খাঁটি খেজুরের রস থেকে তৈরি সুগন্ধি ঝোলা গুড় — শতভাগ কেমিক্যালমুক্ত।',
    price: 540,
    imageUrl: '/src/assets/images/product_jhola_gur_1796808141788.jpg',
  },
  {
    id: 'fallback-patali',
    slug: 'nolen-patali-gur',
    nameEn: 'Nolen Patali Gur',
    nameBn: 'নলেন পাটালি গুড়',
    shortEn: 'Patali Gur',
    shortBn: 'পাটালি গুড়',
    descEn: 'Aromatic artisan-molded golden-amber date palm jaggery crafted in small winter batches.',
    descBn: 'গ্রামীণ ঐতিহ্যে তৈরি খাঁটি নলেন পাটালি গুড় — পিঠা, পায়েস ও প্রতিদিনের খাঁটি স্বাদের জন্য।',
    price: 580,
    imageUrl: '/src/assets/images/product_patali_gur_1796808134229.jpg',
  },
  {
    id: 'fallback-combo',
    slug: 'kinboni-heritage-combo',
    nameEn: 'Royal Heritage Combo',
    nameBn: 'রয়্যাল হেরিটেজ কম্বো',
    shortEn: 'Heritage Combo',
    shortBn: 'কম্বো প্যাক',
    descEn: 'Our curated family gift box pairing Select Ajwa Dates with pure Jashore Patali & Jhola Gur.',
    descBn: 'প্রিমিয়াম আজওয়া খেজুর ও খাঁটি যশোরের খেজুরের গুড়ের বিশেষ ফ্যামিলি গিফট কম্বো প্যাক।',
    price: 1850,
    imageUrl: '/src/assets/images/product_heritage_combo_1796808134764.jpg',
  },
];

function formatSlideNum(index: number, lang: 'en' | 'bn'): string {
  const padded = String(index + 1).padStart(2, '0');
  if (lang === 'en') return padded;
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return padded.replace(/\d/g, (d) => bnDigits[Number(d)] || d);
}

const SLIDE_DURATION_MS = 5200;

export const HeroShowcaseSlider: React.FC<HeroShowcaseSliderProps> = ({
  products,
  lang,
  navigate,
}) => {
  const slides = useMemo<HeroSlideItem[]>(() => {
    if (!products || products.length === 0) return DEFAULT_HERO_SLIDES;
    return products.slice(0, 5).map((p) => {
      const defVar = p.variants.find((v) => v.isDefault && v.isActive) || p.variants[0];
      const price = getEffectivePriceBdt(
        defVar?.regularPriceBdt ?? p.basePriceBdt,
        defVar?.discountPriceBdt ?? p.discountPriceBdt
      );
      const shortEn = p.slug.includes('ajwa')
        ? 'Ajwa Dates'
        : p.slug.includes('medjool')
        ? 'Medjool'
        : p.slug.includes('jhola')
        ? 'Jhola Gur'
        : p.slug.includes('patali')
        ? 'Patali Gur'
        : p.slug.includes('combo')
        ? 'Heritage Combo'
        : p.nameEn.split(' ').slice(0, 2).join(' ');
      const shortBn = p.slug.includes('ajwa')
        ? 'আজওয়া'
        : p.slug.includes('medjool')
        ? 'মেডজুল'
        : p.slug.includes('jhola')
        ? 'ঝোলা গুড়'
        : p.slug.includes('patali')
        ? 'পাটালি গুড়'
        : p.slug.includes('combo')
        ? 'কম্বো প্যাক'
        : p.nameBn.split(' ').slice(0, 2).join(' ');

      return {
        id: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameBn: p.nameBn,
        shortEn,
        shortBn,
        descEn: p.shortDescEn,
        descBn: p.shortDescBn,
        price,
        imageUrl: p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || DEFAULT_HERO_SLIDES[0].imageUrl,
      };
    });
  }, [products]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIdx = activeIdx % slides.length;
  const activeSlide = slides[safeIdx];

  const selectSlide = useCallback(
    (nextIndex: number) => {
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      setActiveIdx(normalized);
    },
    [slides.length]
  );

  // Smooth continuous auto-slide matching the user's video cadence (pauses gently while hovering tabs/card)
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  return (
    <section
      aria-label={lang === 'bn' ? 'কিনবনি প্রিমিয়াম পণ্য স্লাইডার' : 'KINBONI featured harvest slider'}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') selectSlide(safeIdx + 1);
        if (e.key === 'ArrowLeft') selectSlide(safeIdx - 1);
      }}
      className="relative overflow-hidden border-b border-[#0B3520]/10 -mt-[66px] sm:-mt-[74px] pt-[84px] sm:pt-[98px] pb-8 sm:pb-11 min-h-[calc(100svh)] flex flex-col justify-between"
      style={{
        background:
          'radial-gradient(ellipse 60% 70% at 62% 40%, #ffffff 0%, #eef7e4 42%, #d5eac0 78%, #c3e0a8 100%)',
      }}
    >
      {/* Subtle Masked Natural Horizon Texture along bottom 42% (exactly like the reference video) */}
      <img
        src="/src/assets/images/hero_kinboni_heritage_1796808134807.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 bottom-0 h-[42%] w-full object-cover object-bottom opacity-[0.18] mix-blend-multiply [mask-image:linear-gradient(to_top,#000_12%,transparent_100%)]"
      />

      {/* Soft Sunlit Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full bg-[#B5D89B]/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 right-1/4 w-[380px] h-[380px] rounded-full bg-white/65 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
          {/* Left Column: Editorial Headline + Gold Pill CTAs + Gold Diamond Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-3 text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.16em] text-[#4C6640]">
              <span className="w-8 h-[1.5px] bg-[#C9A14A]" />
              <span>
                {lang === 'bn'
                  ? 'কিনবনি™ খাঁটি ঐতিহ্যবাহী খাবার'
                  : 'KINBONI™ PURE & NATURAL'}
              </span>
            </div>

            <h1 className="font-serif-display font-normal text-[44px] sm:text-[58px] lg:text-[66px] leading-[1.06] tracking-[-0.02em] text-[#072516]">
              {lang === 'bn' ? (
                <>
                  পছন্দের <em className="not-italic text-[#765A17]">খাঁটি স্বাদ</em>
                  <br />
                  বেছে নিন।
                </>
              ) : (
                <>
                  Choose
                  <br />
                  your <em className="italic font-normal text-[#765A17]">pure</em> harvest.
                </>
              )}
            </h1>

            <p className="text-[15.5px] sm:text-[17.5px] text-[#284735]/90 leading-[1.6] max-w-[480px]">
              {lang === 'bn'
                ? 'মদিনার বাছাইকৃত প্রিমিয়াম খেজুর, যশোরের খাঁটি শীতকালীন খেজুরের গুড় ও ফ্যামিলি কম্বো। পাঁচটি বাছাইকৃত স্বাদ, একটিই মান।'
                : 'Hand-selected Madinah Dates, authentic winter Jashore Khejurer Gur, and curated heritage combos. Five signature selections, one pure standard.'}
            </p>

            {/* Signature Gold & Outlined Pill Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="group inline-flex items-center gap-3 pl-7 pr-2 py-2 rounded-full bg-[#C9A14A] hover:bg-[#E3C57F] text-[#072516] text-[15px] font-semibold tracking-wide transition-all duration-300 shadow-[0_16px_34px_-16px_rgba(201,161,74,0.9)] whitespace-nowrap"
              >
                <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Order now'}</span>
                <span className="w-10 h-10 rounded-full bg-[#072516]/10 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4 text-[#072516] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('kinboni-varieties');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else navigate('/shop');
                }}
                className="px-7 py-3.5 rounded-full border border-[#0B3520]/15 text-[#0B3520] hover:border-[#165233] hover:bg-[#0B3520]/[0.04] text-[15px] font-semibold tracking-wide transition-all duration-300 whitespace-nowrap"
              >
                {lang === 'bn' ? 'পণ্যগুলো দেখুন' : 'Explore varieties'}
              </button>
            </div>

            {/* Gold Diamond Highlights */}
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-[13.5px] font-medium text-[#165233]/85">
              <li className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? '১০০% খাঁটি ও প্রাকৃতিক' : '100% Pure & Natural'}</span>
              </li>
              <li className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery'}</span>
              </li>
              <li className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? '৬৪ জেলায় হোম ডেলিভারি' : '64 Districts Delivery'}</span>
              </li>
            </ul>
          </motion.div>

          {/* Right Column: Clean Serene Orbital Showcase (No Cluttered Arrows — Pure Cross-Dissolve + Float like the video!) */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="lg:col-span-6 relative flex items-center justify-center pt-4 pb-12 sm:pb-8"
          >
            {/* Giant Subtle Italic Serif Brand Watermark behind Circle */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-serif-display italic font-light text-[96px] sm:text-[148px] lg:text-[174px] leading-none text-[#765A17]/[0.14] absolute -top-6 sm:-top-11 left-1/2 -translate-x-1/2 tracking-tight whitespace-nowrap"
            >
              Kinboni
            </span>

            {/* Circular Orbital Spotlight Stage */}
            <div className="relative w-[260px] h-[260px] sm:w-[410px] sm:h-[410px] lg:w-[460px] lg:h-[460px] flex items-center justify-center">
              {/* Continuously Orbiting Dashed Outer Ring + Glowing Gold Bead (exact video motion!) */}
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute -inset-4 sm:-inset-6 rounded-full border border-dashed border-[#0B3520]/20"
              >
                <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-3 rounded-full bg-gradient-to-br from-[#E3C57F] to-[#9A6F22] shadow-[0_0_12px_rgba(201,161,74,0.9)]" />
                <span className="absolute bottom-[18%] left-[4%] w-2 h-2 rounded-full bg-[#C9A14A]/75" />
              </motion.div>

              {/* Soft Luminous Mint-White Disc + Silky Overlapping Cross-Dissolve Product Slides */}
              <button
                type="button"
                onClick={() => selectSlide(safeIdx + 1)}
                aria-label={lang === 'bn' ? 'পরবর্তী পণ্য দেখুন' : 'View next featured product'}
                className="relative w-full h-full rounded-full p-3 bg-gradient-to-br from-white/75 via-[#EEF7E4]/75 to-[#C7E1B2]/65 border border-white/85 shadow-[0_30px_70px_-24px_rgba(11,53,32,0.24)] overflow-hidden cursor-pointer group"
              >
                <AnimatePresence initial={false} mode="sync">
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0, scale: 0.92, y: 18 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 1.05, y: -14 }}
                    transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-3 rounded-full overflow-hidden"
                  >
                    <img
                      src={activeSlide.imageUrl}
                      alt={pickLang(lang, activeSlide.nameEn, activeSlide.nameBn)}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.03] transition-transform duration-700 group-hover:scale-[1.06]"
                    />
                  </motion.div>
                </AnimatePresence>
              </button>

              {/* Floating Crisp White Product Info Card (Zero-Flash Smooth Cross-Fade matching video 00:03 -> 00:04 -> 00:17) */}
              <div
                data-testid="hero-floating-card"
                className="absolute -bottom-11 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:-bottom-5 sm:-right-7 w-[274px] sm:w-[305px] bg-white/96 backdrop-blur-md rounded-[1.5rem] border border-white shadow-[0_22px_50px_-16px_rgba(7,37,22,0.18)] p-4 sm:p-5 z-30 overflow-hidden"
              >
                <div className="flex items-center justify-between text-[11.5px] font-semibold mb-2">
                  <span className="text-[#765A17] tracking-wide">KINBONI™</span>
                  <span
                    data-testid="hero-slide-counter"
                    className="font-mono tabular-nums text-[#355442]"
                  >
                    {formatSlideNum(safeIdx, lang)} / {formatSlideNum(slides.length - 1, lang)}
                  </span>
                </div>

                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={`${activeSlide.id}-${lang}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-2.5"
                  >
                    <h2
                      data-testid="hero-slide-title"
                      className="font-serif-display font-normal text-[21px] sm:text-[24px] text-[#072516] leading-snug"
                    >
                      {pickLang(lang, activeSlide.nameEn, activeSlide.nameBn)}
                    </h2>

                    <p className="text-[12.5px] sm:text-[13px] text-[#355442]/90 leading-relaxed line-clamp-2 min-h-[38px]">
                      {pickLang(lang, activeSlide.descEn, activeSlide.descBn)}
                    </p>

                    <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#0B3520]/8">
                      <span className="text-[15.5px] font-bold text-[#0B3520] tabular-nums">
                        {formatBdt(activeSlide.price, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${activeSlide.slug}`)}
                        className="group/btn inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#072516] hover:text-[#765A17] transition-colors"
                      >
                        <span>{lang === 'bn' ? 'দাম ও অর্ডার' : 'Price & order'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 5-Tab Liquid-Glass Selector Dock (Exact tawhidautoricemill.com .glass-tab + gliding .glass-lens) */}
        <div
          role="tablist"
          aria-label={lang === 'bn' ? 'পণ্য নির্বাচন করুন' : 'Select featured product'}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="mt-16 sm:mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
        >
          {slides.map((slide, idx) => {
            const isSelected = idx === safeIdx;
            const numLabel = formatSlideNum(idx, lang);
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`hero-tab-${idx}`}
                onClick={() => selectSlide(idx)}
                className="glass-tab group relative flex items-center gap-3.5 sm:gap-4 overflow-hidden rounded-[1.5rem] sm:rounded-[1.6rem] px-4 sm:px-5 py-3.5 sm:py-4 text-left cursor-pointer"
              >
                {/* Gliding Warm Frosted Glass Lens on Active Tab */}
                {isSelected && (
                  <motion.span
                    layoutId="kinboni-hero-glass-lens"
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    className="glass-lens absolute inset-0 rounded-[1.5rem] sm:rounded-[1.6rem]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="glass-sheen pointer-events-none absolute inset-0 rounded-[1.5rem] sm:rounded-[1.6rem]"
                />

                {/* Glowing Vertical Capsule Indicator */}
                <span
                  aria-hidden="true"
                  className={`relative h-8 w-2.5 shrink-0 rounded-full transition-all duration-500 ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#E3C57F] to-[#765A17] shadow-[0_0_14px_rgba(227,197,127,0.9),inset_0_1px_0_rgba(255,255,255,0.7)]'
                      : 'bg-white/75 group-hover:bg-white shadow-[inset_0_1px_2px_rgba(11,53,32,0.12)]'
                  }`}
                />

                <span className="relative min-w-0">
                  <span
                    className={`block font-serif-display text-[17px] sm:text-[20px] font-light leading-tight truncate transition-colors ${
                      isSelected ? 'text-[#072516]' : 'text-[#072516]/85 group-hover:text-[#072516]'
                    }`}
                  >
                    {pickLang(lang, slide.shortEn, slide.shortBn)}
                  </span>
                  <span
                    className={`mt-1 block text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.2em] tabular-nums ${
                      isSelected ? 'text-[#765A17]' : 'text-[#284735]/75'
                    }`}
                  >
                    {numLabel}
                    {isSelected ? (lang === 'bn' ? ' · নির্বাচিত' : ' · SELECTED') : ''}
                  </span>
                </span>

                {/* Glowing Gold Auto-Advance Progress Line at Bottom of Active Tab */}
                {isSelected && !paused && (
                  <span
                    key={`progress-${safeIdx}`}
                    aria-hidden="true"
                    className="hero-progress-bar absolute bottom-1.5 left-5 right-5 h-[3px] rounded-full bg-gradient-to-r from-[#765A17] via-[#E3C57F] to-[#C9A14A] shadow-[0_0_8px_rgba(227,197,127,0.85)]"
                  />
                )}
                {isSelected && paused && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 left-5 right-5 h-[3px] rounded-full bg-gradient-to-r from-[#765A17] via-[#E3C57F] to-[#C9A14A] opacity-75"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
