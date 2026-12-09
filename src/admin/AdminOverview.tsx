import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowUpRight, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react';
import { formatBdt } from '../lib/commerce.ts';
import { ORDER_STATUS_LABELS } from '../lib/i18n.ts';
import type { OrderDTO } from '../types/ecommerce.ts';

export interface AdminAnalyticsPayload {
  kpis: {
    totalSalesBdt: number;
    todayRevenueBdt: number;
    totalCustomers: number;
    total: number;
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    returned: number;
  };
  bestSellers: { nameEn: string; unitsSold: number; revenueBdt: number }[];
  lowStock: {
    variantId: number;
    productId: number;
    productNameEn: string;
    labelEn: string;
    sku: string;
    stockQuantity: number;
    lowStockThreshold: number;
  }[];
  recentOrders: OrderDTO[];
  salesTrend: { date: string; label: string; revenueBdt: number; orders: number }[];
  notifications: { id: number; type: string; title: string; message: string; isRead: boolean; createdAt: string }[];
  unreadCount: number;
}

interface AdminOverviewProps {
  analytics: AdminAnalyticsPayload | null;
  loading: boolean;
  onNavigateTab: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  analytics,
  loading,
  onNavigateTab,
}) => {
  if (loading || !analytics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 rounded-xl bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis } = analytics;

  const primaryCards = [
    {
      label: 'Total Sales (Net)',
      value: formatBdt(kpis.totalSalesBdt),
      sub: `Today: ${formatBdt(kpis.todayRevenueBdt)}`,
      icon: TrendingUp,
    },
    {
      label: 'Total Orders',
      value: String(kpis.total),
      sub: `${kpis.pending} Pending · ${kpis.confirmed} Confirmed`,
      icon: ShoppingCart,
    },
    {
      label: 'Delivered / Cancelled',
      value: `${kpis.delivered} / ${kpis.cancelled}`,
      sub: `${kpis.processing} Processing · ${kpis.shipped} Shipped`,
      icon: Package,
    },
    {
      label: 'Total Customers',
      value: String(kpis.totalCustomers),
      sub: 'Registered & COD Shoppers',
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span>{card.label}</span>
                <Icon className="w-4 h-4 text-[#1A3623] dark:text-[#B47B2B]" />
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
                {card.value}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
            7-Day Revenue Trend (BDT ৳)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatBdt(Number(v))} />
                <Area
                  type="monotone"
                  dataKey="revenueBdt"
                  stroke="#2E7D4F"
                  fill="#2E7D4F"
                  fillOpacity={0.22}
                  strokeWidth={2.5}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
            Daily Order Volume
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#B47B2B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Best Sellers & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Best-Selling Products
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs text-[#1A3623] dark:text-[#E5D4B3] hover:underline inline-flex items-center gap-1"
            >
              Manage Catalog <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {analytics.bestSellers.length === 0 ? (
            <p className="text-xs text-neutral-500">No sales data yet.</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-sm">
              {analytics.bestSellers.map((bs) => (
                <div key={bs.nameEn} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-neutral-800 dark:text-neutral-200 truncate">{bs.nameEn}</span>
                  <div className="flex items-center gap-4 shrink-0 tabular-nums font-mono text-xs">
                    <span className="text-neutral-500">{bs.unitsSold} sold</span>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatBdt(bs.revenueBdt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Low-Stock Alerts ({analytics.lowStock.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs text-[#1A3623] dark:text-[#E5D4B3] hover:underline"
            >
              Restock →
            </button>
          </div>
          {analytics.lowStock.length === 0 ? (
            <p className="text-xs text-neutral-500">All variants are above low-stock thresholds.</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {analytics.lowStock.map((ls) => (
                <div key={ls.variantId} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">
                      {ls.productNameEn} ({ls.labelEn})
                    </p>
                    <p className="text-neutral-500 font-mono">{ls.sku}</p>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      ls.stockQuantity === 0 ? 'text-red-600' : 'text-amber-600'
                    }`}
                  >
                    {ls.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Recent Orders
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs font-medium text-[#1A3623] dark:text-[#E5D4B3] hover:underline"
          >
            View All Orders →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 dark:text-neutral-400">
              <tr>
                <th className="px-5 py-3 font-medium">Order ID</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {analytics.recentOrders.map((o) => {
                const st = ORDER_STATUS_LABELS[o.orderStatus];
                return (
                  <tr key={o.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                    <td className="px-5 py-3 font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                      {o.orderNumber}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {o.customerName}
                      </div>
                      <div className="text-neutral-500 tabular-nums">{o.customerPhone}</div>
                    </td>
                    <td className="px-5 py-3 text-neutral-600 dark:text-neutral-300">
                      {o.area}, {o.district}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded font-medium ${st.tone}`}>{st.en}</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatBdt(o.totalBdt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
