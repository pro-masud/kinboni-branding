import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_TEXT } from '../lib/i18n.ts';

export const StoreHeader: React.FC = () => {
  const {
    pathname,
    navigate,
    lang,
    setLang,
    cart,
    setCartDrawerOpen,
    wishlistIds,
    user,
    settings,
  } = useStore();
  const t = UI_TEXT[lang];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === '/' || pathname === '';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinks = [
    { label: lang === 'bn' ? 'হোম' : 'Home', href: '/' },
    { label: lang === 'bn' ? 'সকল পণ্য' : 'Products', href: '/shop' },
    { label: lang === 'bn' ? 'খেজুর' : 'Dates', href: '/category/premium-dates' },
    {
      label: lang === 'bn' ? 'খেজুরের গুড়' : 'Khejurer Gur',
      href: '/category/traditional-date-molasses',
    },
    {
      label: lang === 'bn' ? 'কম্বো প্যাক' : 'Combos',
      href: '/category/premium-combo-packages',
    },
    { label: lang === 'bn' ? 'ট্র্যাক অর্ডার' : 'Track Order', href: '/track-order' },
  ];

  const isActiveLink = (href: string) => {
    if (href === '/') return pathname === '/' || pathname === '';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 no-print ${
        isHome && !scrolled && !mobileMenuOpen && !searchOpen
          ? 'bg-transparent border-b border-transparent'
          : 'bg-[#F6FAF0]/92 backdrop-blur-md border-b border-[#0B3520]/10 shadow-[0_6px_24px_-18px_rgba(7,37,22,0.25)]'
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="h-[66px] sm:h-[74px] flex items-center justify-between gap-1.5 sm:gap-4">
          {/* KINBONI Brand Mark */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            {!isHome && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden p-1.5 -ml-1 text-[#072516] hover:text-[#9A6F22] rounded-full hover:bg-[#0F4228]/5 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="flex items-center gap-2 sm:gap-2.5 group"
            >
              <img
                src={settings?.logoUrl || '/assets/aistudio/logo_2b84a276.jpg'}
                alt="KINBONI Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover border border-[#C49642]/50 shadow-sm shrink-0"
              />
              <div className="flex flex-col leading-none">
                <span className="font-serif-display text-[17px] sm:text-[20px] font-bold tracking-tight text-[#072516] group-hover:text-[#0F4228]">
                  KINBONI
                </span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#3E5647] mt-0.5">
                  {lang === 'bn' ? 'কিনবনি · খাঁটি ও প্রাকৃতিক' : 'PURE & NATURAL'}
                </span>
              </div>
            </a>
          </div>

          {/* Center: Clean Desktop Navigation Links with Gold Active Underline */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
            {navLinks.map((item) => {
              const active = isActiveLink(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href);
                  }}
                  className={`relative py-2 text-[14.5px] font-medium whitespace-nowrap transition-colors ${
                    active ? 'text-[#072516] font-semibold' : 'text-[#2D4738] hover:text-[#072516]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#C9A14A] rounded-full" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right: Language Pill Switcher + Utility Icons + Gold Order Pill CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Segmented Pill Language Switcher (tawhidautoricemill.com style) */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center p-0.5 sm:p-1 rounded-full bg-white/45 backdrop-blur-xs border border-[#0B3520]/10"
            >
              <button
                type="button"
                aria-pressed={lang === 'bn'}
                onClick={() => setLang('bn')}
                className={`px-2 sm:px-3 py-1 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all whitespace-nowrap ${
                  lang === 'bn'
                    ? 'bg-[#C9A14A] text-[#072516] shadow-xs'
                    : 'text-[#165233] hover:text-[#072516]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`px-2 sm:px-3 py-1 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#C9A14A] text-[#072516] shadow-xs'
                    : 'text-[#165233] hover:text-[#072516]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Search Button */}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle product search"
              className={`${isHome ? 'hidden sm:flex' : 'flex'} w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/80 hover:bg-white border border-[#0B3520]/12 items-center justify-center text-[#072516] hover:border-[#C9A14A] transition-colors`}
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Account Button */}
            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label={user ? `Account (${user.fullName})` : 'Account'}
              className="hidden sm:flex w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-[#0B3520]/12 items-center justify-center text-[#072516] hover:border-[#C9A14A] transition-colors"
            >
              <User className="w-4 h-4" />
            </button>

            {/* Wishlist Button */}
            <button
              type="button"
              onClick={() => navigate('/account?tab=wishlist')}
              aria-label={`Wishlist (${wishlistIds.length})`}
              className="hidden md:flex relative w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-[#0B3520]/12 items-center justify-center text-[#072516] hover:border-[#C9A14A] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C9A14A] text-[#072516] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            {/* Shopping Bag Button */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Shopping bag with ${cart.itemCount} items`}
              data-testid="header-cart-button"
              className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 hover:bg-white border border-[#0B3520]/14 flex items-center justify-center text-[#072516] hover:border-[#C9A14A] transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {cart.itemCount > 0 && (
                <span
                  data-testid="header-cart-count"
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0B3520] text-[#F6FAF0] text-[10px] font-bold flex items-center justify-center tabular-nums"
                >
                  {cart.itemCount}
                </span>
              )}
            </button>

            {/* Signature Gold Pill CTA Button (matching tawhidautoricemill.com) */}
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className={`group hidden ${
                isHome
                  ? 'min-[420px]:inline-flex pl-3 py-1 text-[12px] sm:pl-4 sm:py-1.5 sm:text-[13.5px]'
                  : 'sm:inline-flex pl-4 py-1.5 text-[13.5px]'
              } items-center gap-2 pr-1.5 rounded-full bg-[#C9A14A] hover:bg-[#E3C57F] text-[#072516] font-semibold transition-all duration-300 shadow-[0_12px_26px_-12px_rgba(201,161,74,0.85)] whitespace-nowrap`}
            >
              <span>{lang === 'bn' ? 'অর্ডার করুন' : 'Order now'}</span>
              <span className="w-6 h-6 rounded-full bg-[#072516]/12 flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#072516] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </button>

            {(user?.role === 'admin' || user?.role === 'manager') && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="hidden xl:inline-flex px-3 py-1.5 text-xs font-semibold rounded-full bg-[#0F4228] text-[#F5F9F0] hover:bg-[#0A2E1B]"
              >
                Admin
              </button>
            )}

            {isHome && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden flex w-8 h-8 sm:w-9 sm:h-9 items-center justify-center rounded-full bg-[#072516] text-[#F6FAF0] hover:bg-[#0F4228] transition-colors"
              >
                {mobileMenuOpen ? (
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="bg-white/95 border-t border-[#0F4228]/10 px-4 py-3.5 shadow-sm">
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center gap-2">
            <label htmlFor="header-search-input" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <input
              id="header-search-input"
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 px-4 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-full focus:outline-none focus:border-[#C49642] text-[#072516]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-full whitespace-nowrap transition-colors"
            >
              {lang === 'bn' ? 'খুঁজুন' : 'Search'}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search bar"
              className="p-2 text-[#3E5647] hover:text-[#072516]"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#F6FAF0] border-t border-[#0F4228]/10 px-4 py-4 space-y-3 shadow-lg">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 px-4 py-2 text-sm bg-white border border-[#0F4228]/15 rounded-full focus:outline-none focus:border-[#C49642]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#0F4228] text-[#F5F9F0] text-sm font-semibold rounded-full"
            >
              {lang === 'bn' ? 'খুঁজুন' : 'Go'}
            </button>
          </form>

          <nav aria-label="Mobile Navigation" className="grid grid-cols-1 divide-y divide-[#0F4228]/8">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  navigate(item.href);
                }}
                className={`py-2.5 text-[15px] font-medium ${
                  isActiveLink(item.href) ? 'text-[#9A6F22] font-semibold' : 'text-[#072516]'
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                navigate('/account');
              }}
              className="py-2.5 text-[15px] font-medium text-[#072516]"
            >
              {user ? user.fullName : lang === 'bn' ? 'অ্যাকাউন্ট / লগইন' : 'Account / Sign In'}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
};
