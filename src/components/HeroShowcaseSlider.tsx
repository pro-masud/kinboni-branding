import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import type { BannerDTO, HeroSliderSettings, ProductDTO, SiteSettingsDTO } from '../types/ecommerce.ts';
import { formatBdt, getEffectivePriceBdt } from '../lib/commerce.ts';
import { formatSlideCounter } from '../lib/heroSlider.ts';
import { pickLang } from '../lib/i18n.ts';

interface HeroShowcaseSliderProps {
  products?: ProductDTO[];
  banners?: BannerDTO[];
  settings?: SiteSettingsDTO | null;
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
  price: number | null;
  ctaLink: string;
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
    ctaLink: '/product/select-ajwa-dates',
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
    ctaLink: '/product/jumbo-medjool-dates',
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
    ctaLink: '/product/traditional-jhola-gur',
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
    ctaLink: '/product/nolen-patali-gur',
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
    ctaLink: '/product/kinboni-heritage-combo',
    imageUrl: '/src/assets/images/product_heritage_combo_1796808134764.jpg',
  },
];

const DEFAULT_HERO_CONFIG: HeroSliderSettings = {
  autoplay: true,
  autoplayDelayMs: 4800,
  transitionEffect: 'fade',
  showArrows: false,
  showPagination: true,
};

const ORBIT_ARC_DEG = 46;

export const HeroShowcaseSlider: React.FC<HeroShowcaseSliderProps> = ({
  products,
  banners,
  settings,
  lang,
  navigate,
}) => {
  const heroConfig: HeroSliderSettings = {
    ...DEFAULT_HERO_CONFIG,
    ...(settings?.heroSlider ?? {}),
  };

  const effectiveDelayMs =
    !heroConfig.autoplayDelayMs || heroConfig.autoplayDelayMs === 6500
      ? 4800
      : Math.max(2500, heroConfig.autoplayDelayMs);

  const activeHeroBanner = useMemo(() => {
    const list = (banners ?? [])
      .filter((b) => b.placement === 'hero' && b.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    return list[0] || null;
  }, [banners]);

  const slides = useMemo<HeroSlideItem[]>(() => {
    if (products && products.length > 0) {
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
          ctaLink: `/product/${p.slug}`,
          imageUrl:
            p.images.find((i) => i.isPrimary)?.url ||
            p.images[0]?.url ||
            DEFAULT_HERO_SLIDES[0].imageUrl,
        };
      });
    }

    return DEFAULT_HERO_SLIDES;
  }, [products]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const tabListRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const safeIdx = activeIdx % slides.length;
  const activeSlide = slides[safeIdx];

  const selectSlide = useCallback(
    (nextIndex: number) => {
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      setActiveIdx(normalized);
    },
    [slides.length]
  );

  // Shortest-path circular offset for the exact 42-degree orbital arc (tawhidautoricemill.com)
  const getCircularOffset = (idx: number): number => {
    let offset = (idx - safeIdx + slides.length) % slides.length;
    if (offset > slides.length / 2) offset -= slides.length;
    return offset;
  };

  // Smooth auto-advance timer (pauses cleanly on hover)
  useEffect(() => {
    if (!heroConfig.autoplay || slides.length <= 1 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, effectiveDelayMs);
    return () => window.clearTimeout(timer);
  }, [heroConfig.autoplay, effectiveDelayMs, slides.length, paused, safeIdx]);

  // Keep mobile horizontal tab strip centered on active tab
  useEffect(() => {
    const container = tabListRef.current;
    if (!container || container.scrollWidth <= container.clientWidth + 1) return;
    const activeTab = container.children[safeIdx] as HTMLElement | undefined;
    if (!activeTab) return;
    const cRect = container.getBoundingClientRect();
    const tRect = activeTab.getBoundingClientRect();
    const targetLeft = Math.max(
      0,
      Math.min(
        container.scrollWidth - container.clientWidth,
        container.scrollLeft + tRect.left - cRect.left - (cRect.width - tRect.width) / 2
      )
    );
    if (Math.abs(container.scrollLeft - targetLeft) > 2) {
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, [safeIdx]);

  return (
    <section
      id="home"
      aria-label={lang === 'bn' ? 'কিনবনি প্রিমিয়াম পণ্য স্লাইডার' : 'KINBONI featured harvest slider'}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') selectSlide(safeIdx + 1);
        if (e.key === 'ArrowLeft') selectSlide(safeIdx - 1);
      }}
      className="bg-hero relative isolate overflow-hidden text-[#072516] border-b border-[#0B3520]/10 -mt-[66px] sm:-mt-[74px] pt-[78px] sm:pt-[82px] lg:pt-[82px] pb-5 sm:pb-6 lg:pb-6 min-h-[100svh] flex flex-col justify-between"
    >
      {/* Subtle Masked Natural Horizon Texture along bottom 40% (tawhidautoricemill.com) */}
      <img
        src={activeHeroBanner?.imageUrl || '/src/assets/images/hero_kinboni_heritage_1796808134807.jpg'}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none select-none absolute inset-x-0 bottom-0 -z-10 h-[40%] w-full object-cover object-bottom opacity-[0.24] mix-blend-multiply [mask-image:linear-gradient(to_top,#000_10%,transparent_100%)]"
      />

      {/* Soft Sunlit Ambient Glows */}
      <div
        aria-hidden="true"
        className="soft-glow pointer-events-none absolute -left-40 top-10 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#B5D89B]/45"
      />
      <div
        aria-hidden="true"
        className="soft-glow pointer-events-none absolute -right-32 top-1/3 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#E3C57F]/25"
      />

      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-5 sm:px-8 flex-1 flex flex-col justify-center">
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Crisp 2-line Gold-Highlighted Headline + Distinct Pill CTAs + Gold Diamond Highlights */}
          <div className="lg:col-span-5 flex flex-col">
            <div
              data-hero-anim
              className="inline-flex items-center gap-3 text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.16em] text-[#4C6640]"
            >
              <span className="w-8 h-[1.5px] bg-[#C9A14A]" />
              <span>
                {lang === 'bn' ? 'কিনবনি™ খাঁটি ঐতিহ্যবাহী খাবার' : 'KINBONI™ PURE & NATURAL'}
              </span>
            </div>

            <h1
              data-hero-anim
              className="mt-4 sm:mt-5 font-serif-display font-normal text-[42px] min-[480px]:text-[50px] sm:text-[58px] lg:text-[62px] xl:text-[68px] leading-[1.05] tracking-[-0.02em] text-[#072516]"
            >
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

            <p
              data-hero-anim
              className="mt-4 sm:mt-5 max-w-md text-[15px] sm:text-[17px] leading-[1.68] text-[#284735]/85"
            >
              {lang === 'bn'
                ? 'মদিনার বাছাইকৃত প্রিমিয়াম খেজুর, যশোরের খাঁটি শীতকালীন খেজুরের গুড় ও ফ্যামিলি কম্বো। পাঁচটি বাছাইকৃত স্বাদ, একটিই মান।'
                : 'Hand-selected Madinah Dates, authentic winter Jashore Khejurer Gur, and curated heritage combos. Five signature selections, one pure standard.'}
            </p>

            {/* Signature Gold & Outlined Pill Buttons */}
            <div data-hero-anim className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="group inline-flex items-center gap-3 pl-7 pr-2 py-2 rounded-full bg-[#C9A14A] hover:bg-[#E3C57F] text-[#072516] text-[15px] font-semibold tracking-wide transition-all duration-300 shadow-[0_16px_34px_-16px_rgba(201,161,74,0.9)] cursor-pointer whitespace-nowrap"
              >
                <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Order now'}</span>
                <span className="w-9 h-9 rounded-full bg-[#072516]/10 flex items-center justify-center">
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
                className="px-7 py-3 rounded-full border border-[#0B3520]/15 text-[#0B3520] hover:border-[#165233] hover:bg-[#0B3520]/[0.04] text-[15px] font-semibold tracking-wide transition-all duration-300 cursor-pointer whitespace-nowrap"
              >
                {lang === 'bn' ? 'পণ্যগুলো দেখুন' : 'Explore varieties'}
              </button>
            </div>

            {/* Gold Diamond Highlights */}
            <ul
              data-hero-anim
              className="mt-6 sm:mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px] sm:text-[14px] font-medium text-[#165233]/80"
            >
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? '১০০% খাঁটি ও প্রাকৃতিক' : '100% Pure & Natural'}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery'}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A14A]" aria-hidden="true" />
                <span>{lang === 'bn' ? '৬৪ জেলায় হোম ডেলিভারি' : '64 Districts Delivery'}</span>
              </li>
            </ul>
          </div>

          {/* Right Column: Restored Full-Size Circular Orbital Arc Showcase (exact tawhidautoricemill.com look) */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.97 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const diff = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(diff) > 36) {
                  selectSlide(diff < 0 ? safeIdx + 1 : safeIdx - 1);
                }
              }}
              className="relative mx-auto mt-1 aspect-square w-full max-w-[23.5rem] [container-type:inline-size] sm:max-w-[33rem] lg:mt-0 lg:max-w-[38.5rem] xl:max-w-[39.5rem]"
            >
              {/* Giant Subtle Italic Serif Brand Watermark behind Circle */}
              <span
                aria-hidden="true"
                lang="en"
                className="text-brand-watermark pointer-events-none select-none absolute inset-x-0 top-[-4%] whitespace-nowrap pr-[4%] text-center font-serif-display text-[30cqw] font-semibold italic leading-none tracking-[-0.04em]"
              >
                Kinboni
              </span>

              {/* Continuously Orbiting Dashed Outer Ring + Glowing Gold Bead Framing the Enlarged Circle */}
              <div
                aria-hidden="true"
                className="animate-spin-slow pointer-events-none absolute left-[3%] right-[3%] top-[5%] sm:left-[4%] sm:right-[4%] sm:top-[6%] aspect-square rounded-full border border-dashed border-[#C9A14A]/50"
              >
                <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#C9A14A] shadow-[0_0_0_4px_rgba(227,197,127,0.35)]" />
              </div>

              {/* Soft Oval Drop Shadow below Enlarged Circle */}
              <div
                aria-hidden="true"
                className="soft-glow pointer-events-none absolute bottom-[2%] left-1/2 h-8 w-[58%] -translate-x-1/2 rounded-[50%] bg-[#072516]/25"
              />

              {/* Entire Enlarged Circular Stage Disc (Cream-Mint Halo + Gold Rim + Product) Sliding Smoothly Right -> Center -> Left */}
              {slides.map((slide, idx) => {
                const offset = getCircularOffset(idx);
                const isActive = offset === 0;
                return (
                  <motion.div
                    key={slide.id}
                    data-testid={`hero-slide-disc-${idx}`}
                    data-active={isActive ? 'true' : 'false'}
                    aria-hidden={!isActive}
                    onClick={() => isActive && selectSlide(safeIdx + 1)}
                    className="bg-stage-disc absolute left-[7%] right-[7%] top-[9%] sm:left-[8%] sm:right-[8%] sm:top-[10%] aspect-square rounded-full p-[3.2%] cursor-pointer shadow-[inset_0_-28px_56px_-26px_rgba(31,100,64,0.28),0_38px_76px_-34px_rgba(11,53,32,0.5)] ring-1 ring-[#C9A14A]/55"
                    style={{
                      transformOrigin: '50% 165%',
                      zIndex: isActive ? 3 : 1,
                      pointerEvents: isActive ? 'auto' : 'none',
                    }}
                    initial={false}
                    animate={{
                      rotate: offset * ORBIT_ARC_DEG,
                      x: offset * 52,
                      opacity: isActive ? 1 : 0,
                      scale: isActive ? 1 : 0.82,
                    }}
                    transition={{
                      duration: 1.0,
                      ease: [0.65, 0, 0.35, 1],
                      opacity: {
                        duration: isActive ? 0.52 : 0.68,
                        delay: isActive ? 0.04 : 0.08,
                      },
                    }}
                  >
                    <div className="relative h-full w-full rounded-full overflow-hidden ring-[2.5px] ring-white/95 shadow-[0_18px_40px_-16px_rgba(11,53,32,0.38)]">
                      <motion.img
                        src={slide.imageUrl}
                        alt={isActive ? pickLang(lang, slide.nameEn, slide.nameBn) : ''}
                        loading="eager"
                        fetchPriority={idx === 0 ? 'high' : 'low'}
                        decoding={idx === 0 ? 'sync' : 'async'}
                        referrerPolicy="no-referrer"
                        animate={
                          isActive ? { y: [0, -8, 0], scale: [1.02, 1.05, 1.02] } : { y: 0, scale: 1.02 }
                        }
                        transition={
                          isActive
                            ? { duration: 6, repeat: Infinity, ease: 'easeInOut' }
                            : { duration: 0.3 }
                        }
                        className="h-full w-full object-cover object-center"
                      />

                      {/* Subtle inner glass rim highlight */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_2px_14px_rgba(255,255,255,0.45),inset_0_-14px_28px_rgba(7,37,22,0.2)]"
                      />
                    </div>
                  </motion.div>
                );
              })}

              {/* Desktop Floating Crisp White Product Info Card (tawhidautoricemill.com) */}
              <div
                data-testid="hero-floating-card"
                aria-live="polite"
                className="absolute -bottom-[1%] right-0 z-20 hidden w-[262px] sm:block lg:-right-4 xl:w-[276px]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${activeSlide.id}-${lang}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-2xl bg-white/[0.94] backdrop-blur-md p-5 shadow-[0_24px_50px_-28px_rgba(11,53,32,0.55)] ring-1 ring-[#0B3520]/[0.07]"
                  >
                    <p className="flex items-center justify-between text-xs font-semibold text-[#765A17]">
                      <span lang="en">KINBONI™</span>
                      <span data-testid="hero-slide-counter" className="font-mono tabular-nums text-[#355442]">
                        {formatSlideCounter(safeIdx, lang)} / {formatSlideCounter(slides.length - 1, lang)}
                      </span>
                    </p>
                    <h2
                      data-testid="hero-slide-title"
                      className="mt-1.5 font-serif-display text-[1.42rem] font-normal leading-snug text-[#072516]"
                    >
                      {pickLang(lang, activeSlide.nameEn, activeSlide.nameBn)}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#284735]/78">
                      {pickLang(lang, activeSlide.descEn, activeSlide.descBn)}
                    </p>
                    <div className="mt-3 pt-2.5 flex items-center justify-between gap-2 border-t border-[#0B3520]/8">
                      {activeSlide.price !== null && (
                        <span className="text-[15px] font-bold text-[#0B3520] tabular-nums">
                          {formatBdt(activeSlide.price, lang)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(activeSlide.ctaLink)}
                        className="group/btn ml-auto inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#072516] hover:text-[#765A17] transition-colors cursor-pointer"
                      >
                        <span>{lang === 'bn' ? 'দাম ও অর্ডার' : 'Price & order'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Mobile Floating White Product Card (visible on mobile without covering the circular disc) */}
            <div
              data-testid="hero-floating-card-mobile"
              aria-live="polite"
              className="sm:hidden relative z-10 -mt-3 w-full max-w-[330px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`mob-${activeSlide.id}-${lang}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-2xl bg-white/[0.95] backdrop-blur-md p-4 shadow-[0_20px_44px_-22px_rgba(11,53,32,0.45)] ring-1 ring-[#0B3520]/[0.08]"
                >
                  <p className="flex items-center justify-between text-xs font-semibold text-[#765A17]">
                    <span lang="en">KINBONI™</span>
                    <span className="font-mono tabular-nums text-[#355442]">
                      {formatSlideCounter(safeIdx, lang)} / {formatSlideCounter(slides.length - 1, lang)}
                    </span>
                  </p>
                  <h2 className="mt-1 font-serif-display text-[1.28rem] font-normal leading-snug text-[#072516]">
                    {pickLang(lang, activeSlide.nameEn, activeSlide.nameBn)}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#284735]/80">
                    {pickLang(lang, activeSlide.descEn, activeSlide.descBn)}
                  </p>
                  <div className="mt-2.5 pt-2 flex items-center justify-between gap-2 border-t border-[#0B3520]/8">
                    {activeSlide.price !== null && (
                      <span className="text-[15px] font-bold text-[#0B3520] tabular-nums">
                        {formatBdt(activeSlide.price, lang)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(activeSlide.ctaLink)}
                      className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#072516] hover:text-[#765A17]"
                    >
                      <span>{lang === 'bn' ? 'দাম ও অর্ডার' : 'Price & order'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom 5-Tab Liquid-Glass Selector Dock (Exact tawhidautoricemill.com .glass-tab + gliding .glass-lens) */}
        <div
          ref={tabListRef}
          role="tablist"
          aria-label={lang === 'bn' ? 'পণ্য নির্বাচন করুন' : 'Select featured product'}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="no-scrollbar relative z-10 -mx-5 mt-4 sm:mt-5 lg:mt-3 flex touch-pan-x snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-1.5 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:snap-none lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0"
        >
          {slides.map((slide, idx) => {
            const isSelected = idx === safeIdx;
            const numLabel = formatSlideCounter(idx, lang);
            return (
              <motion.button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`hero-tab-${idx}`}
                onClick={() => selectSlide(idx)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`glass-tab group relative flex min-h-[78px] min-w-[9.5rem] shrink-0 snap-start items-center gap-3.5 sm:gap-4 overflow-hidden rounded-[1.6rem] px-4 sm:px-5 py-3 sm:py-3.5 text-left cursor-pointer lg:min-w-0 ${
                  isSelected ? 'is-on' : ''
                }`}
              >
                {/* Gliding Warm Frosted Glass Lens on Active Tab */}
                {isSelected && (
                  <motion.span
                    layoutId="kinboni-hero-glass-lens"
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    className="glass-lens absolute inset-0 rounded-[1.6rem]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="glass-sheen pointer-events-none absolute inset-0 rounded-[1.6rem]"
                />

                {/* Glowing Vertical Capsule Indicator */}
                <span
                  aria-hidden="true"
                  className={`relative h-8 w-2.5 shrink-0 rounded-full transition-all duration-500 ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#E3C57F] to-[#765A17] shadow-[0_0_14px_rgba(227,197,127,0.9),inset_0_1px_0_rgba(255,255,255,0.7)]'
                      : 'bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(11,53,32,0.15)] group-hover:bg-white/85'
                  }`}
                />

                <span className="relative min-w-0">
                  <span
                    className={`block font-serif-display text-[17px] sm:text-[19px] font-light leading-tight truncate transition-colors ${
                      isSelected ? 'text-[#072516]' : 'text-[#072516]/80 group-hover:text-[#072516]'
                    }`}
                  >
                    {pickLang(lang, slide.shortEn, slide.shortBn)}
                  </span>
                  <span
                    className={`mt-1 block text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.2em] tabular-nums ${
                      isSelected ? 'text-[#765A17]' : 'text-[#284735]/70'
                    }`}
                  >
                    {numLabel}
                    {isSelected ? (lang === 'bn' ? ' · নির্বাচিত' : ' · SELECTED') : ''}
                  </span>
                </span>

                {/* Glowing Gold Auto-Advance Progress Line at Bottom of Active Tab */}
                {isSelected && heroConfig.autoplay && !paused && (
                  <span
                    key={`progress-${safeIdx}`}
                    aria-hidden="true"
                    style={{ animationDuration: `${effectiveDelayMs}ms` }}
                    className="hero-progress-bar absolute bottom-1.5 left-5 right-5 h-[3px] rounded-full bg-gradient-to-r from-[#765A17] via-[#E3C57F] to-[#C9A14A] shadow-[0_0_8px_rgba(227,197,127,0.85)]"
                  />
                )}
                {isSelected && (!heroConfig.autoplay || paused) && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 left-5 right-5 h-[3px] rounded-full bg-gradient-to-r from-[#765A17] via-[#E3C57F] to-[#C9A14A] opacity-75"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
