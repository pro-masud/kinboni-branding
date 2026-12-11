import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { StoreHeader } from './components/StoreHeader.tsx';
import { StoreFooter } from './components/StoreFooter.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { FloatingQuickOrder } from './components/FloatingQuickOrder.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { InfoPage } from './pages/InfoPages.tsx';
import { AdminDashboard } from './admin/AdminDashboard.tsx';

const ToastContainer: React.FC = () => {
  const { toasts } = useStore();
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none no-print"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto px-4 py-2.5 rounded-full text-xs font-semibold shadow-md border backdrop-blur-md text-center ${
            toast.type === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : toast.type === 'info'
              ? 'bg-white/95 border-[#0F4228]/15 text-[#072516]'
              : 'bg-[#FCFDF8]/96 border-[#C9A14A]/55 text-[#072516]'
          }`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  );
};

const RouterView: React.FC = () => {
  const { pathname, settings, loadingBootstrap, bootstrapError, refreshBootstrap, navigate } =
    useStore();

  useEffect(() => {
    const canonical =
      document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ||
      (() => {
        const el = document.createElement('link');
        el.rel = 'canonical';
        document.head.appendChild(el);
        return el;
      })();
    canonical.href = window.location.origin + pathname;

    if (!pathname.startsWith('/product/')) {
      document.title =
        settings?.seo.metaTitle ||
        'KINBONI (কিনবনি) – Pure & Natural Dates, Khejurer Gur & Heritage Combos';
    }
  }, [pathname, settings]);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <>
        <AdminDashboard />
        <ToastContainer />
      </>
    );
  }

  if (settings?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#F5F9F0] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white border border-[#0F4228]/12 rounded-3xl p-8 space-y-4 shadow-sm">
          <img
            src={settings.logoUrl || '/assets/aistudio/logo_2b84a276.jpg'}
            alt="KINBONI"
            className="w-16 h-16 rounded-full mx-auto object-cover border border-[#C49642]/50"
          />
          <h1 className="font-serif-display text-2xl font-semibold text-[#072516]">
            KINBONI is Preparing Fresh Batches
          </h1>
          <p className="text-sm text-[#3E5647]">
            Our storefront is briefly undergoing scheduled maintenance. Please check back soon or reach us at{' '}
            {settings.phone}.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="text-xs font-semibold text-[#0F4228] underline"
          >
            Admin Login
          </button>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    const isHomeRoute = pathname === '/' || pathname === '';

    if (loadingBootstrap && !isHomeRoute) {
      return (
        <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="h-[420px] rounded-3xl bg-[#EAF2E2] animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-[#EAF2E2] animate-pulse" />
            ))}
          </div>
        </main>
      );
    }

    if (bootstrapError && !isHomeRoute) {
      return (
        <main className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="font-serif-display text-2xl text-[#072516]">Unable to connect to store</h1>
          <p className="text-sm text-[#3E5647]">{bootstrapError}</p>
          <button
            type="button"
            onClick={() => refreshBootstrap()}
            className="px-6 py-2.5 btn-gold-primary text-sm font-bold rounded-full"
          >
            Retry
          </button>
        </main>
      );
    }

    if (isHomeRoute) return <HomePage />;
    if (pathname === '/shop') return <ShopPage />;
    if (pathname.startsWith('/category/')) {
      return <ShopPage categorySlug={decodeURIComponent(pathname.replace('/category/', ''))} />;
    }
    if (pathname.startsWith('/product/')) {
      return <ProductDetailPage slug={decodeURIComponent(pathname.replace('/product/', ''))} />;
    }
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/account') return <AccountPage />;
    if (pathname === '/track-order') return <TrackOrderPage />;
    if (pathname === '/about') return <InfoPage type="about" />;
    if (pathname === '/contact') return <InfoPage type="contact" />;
    if (pathname === '/faq') return <InfoPage type="faq" />;
    if (pathname === '/shipping-policy') return <InfoPage type="shipping" />;
    if (pathname === '/return-policy') return <InfoPage type="returns" />;
    if (pathname === '/privacy-policy') return <InfoPage type="privacy" />;
    if (pathname === '/terms') return <InfoPage type="terms" />;

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F9F0] text-[#072516]">
      <StoreHeader />
      <div className="flex-1">{renderPage()}</div>
      <StoreFooter />
      <CartDrawer />
      <QuickViewModal />
      <FloatingQuickOrder />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <RouterView />
    </StoreProvider>
  );
}
