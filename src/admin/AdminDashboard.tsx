import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Settings,
  ShoppingCart,
  Sun,
  Tag,
  Truck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { AdminAuthGate } from './AdminAuthGate.tsx';
import { AdminOverview, type AdminAnalyticsPayload } from './AdminOverview.tsx';
import { AdminProducts } from './AdminProducts.tsx';
import { AdminOrders } from './AdminOrders.tsx';
import { AdminContentCMS, AdminCustomers } from './AdminCustomersAndContent.tsx';
import {
  AdminCoupons,
  AdminDeliveryZones,
  AdminSettingsAndLogs,
} from './AdminMarketingAndSettings.tsx';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'customers'
  | 'content'
  | 'coupons'
  | 'delivery'
  | 'settings';

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio autoplay restriction
  }
}

export const AdminDashboard: React.FC = () => {
  const { user, logout, navigate, refreshBootstrap } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [analytics, setAnalytics] = useState<AdminAnalyticsPayload | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const prevUnreadRef = useRef<number>(0);

  const isAdmin = user && (user.role === 'admin' || user.role === 'manager');

  const fetchAnalytics = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await apiRequest<AdminAnalyticsPayload>('/api/admin/analytics');
      if (soundEnabled && res.unreadCount > prevUnreadRef.current && prevUnreadRef.current > 0) {
        playOrderChime();
      }
      prevUnreadRef.current = res.unreadCount;
      setAnalytics(res);
    } catch {
      // handled gracefully
    } finally {
      setLoadingAnalytics(false);
    }
  }, [isAdmin, soundEnabled]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchAnalytics();
    const timer = window.setInterval(fetchAnalytics, 25000);
    return () => window.clearInterval(timer);
  }, [isAdmin, fetchAnalytics]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, [darkMode]);

  if (!isAdmin) {
    return <AdminAuthGate />;
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'content', label: 'Homepage & CMS', icon: FileText },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'delivery', label: 'Delivery Zones', icon: Truck },
    { id: 'settings', label: 'Settings & Logs', icon: Settings },
  ];

  const handleDataChanged = () => {
    fetchAnalytics();
    refreshBootstrap();
  };

  const handleMarkNotificationsRead = async () => {
    await apiRequest('/api/admin/notifications/read-all', { method: 'PATCH' });
    fetchAnalytics();
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/logo_2b84a276.jpg"
              alt="KINBONI"
              className="w-8 h-8 rounded-md object-cover"
            />
            <div>
              <p className="font-serif-display text-sm font-semibold leading-tight text-[#1A3623] dark:text-[#E5D4B3]">
                KINBONI Admin
              </p>
              <p className="text-[11px] text-neutral-500">কিনবনি প্যানেল</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#1A3623] text-white'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full px-3.5 py-2 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2.5"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full px-3.5 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-neutral-500">
              <span>KINBONI</span>
              <span className="mx-1.5">/</span>
              <span className="text-neutral-900 dark:text-neutral-100 font-semibold capitalize">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order sound alerts'}
              title={soundEnabled ? 'Order alert sound ON' : 'Order alert sound OFF'}
              className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="View notifications"
              className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 relative"
            >
              <Bell className="w-4 h-4" />
              {(analytics?.unreadCount ?? 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.2 bg-amber-600 text-white text-[10px] font-mono rounded-full">
                  {analytics?.unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Alerts &amp; Orders</span>
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="text-[#1A3623] dark:text-[#E5D4B3] hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-64 overflow-y-auto text-xs">
                  {(analytics?.notifications || []).length === 0 ? (
                    <p className="py-4 text-neutral-500 text-center">No alerts yet.</p>
                  ) : (
                    analytics?.notifications.map((n) => (
                      <div key={n.id} className={`py-2.5 ${n.isRead ? 'opacity-60' : ''}`}>
                        <p className="font-semibold">{n.title}</p>
                        <p className="text-neutral-500 mt-0.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverview
              analytics={analytics}
              loading={loadingAnalytics}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {activeTab === 'orders' && <AdminOrders onDataChanged={handleDataChanged} />}
          {activeTab === 'products' && <AdminProducts onDataChanged={handleDataChanged} />}
          {activeTab === 'customers' && <AdminCustomers />}
          {activeTab === 'content' && <AdminContentCMS onDataChanged={handleDataChanged} />}
          {activeTab === 'coupons' && <AdminCoupons />}
          {activeTab === 'delivery' && <AdminDeliveryZones onDataChanged={handleDataChanged} />}
          {activeTab === 'settings' && <AdminSettingsAndLogs onDataChanged={handleDataChanged} />}
        </main>
      </div>
    </div>
  );
};
