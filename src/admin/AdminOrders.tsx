import React, { useEffect, useState } from 'react';
import { Download, Eye, Printer, Search, X } from 'lucide-react';
import { apiRequest, getAuthToken } from '../lib/api.ts';
import { formatBdt } from '../lib/commerce.ts';
import { ORDER_STATUS_LABELS } from '../lib/i18n.ts';
import { useStore } from '../context/StoreContext.tsx';
import type { OrderDTO, OrderStatus, PaymentStatus } from '../types/ecommerce.ts';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

export const AdminOrders: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { notify } = useStore();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderDTO | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiRequest<{ orders: OrderDTO[] }>(`/api/admin/orders?${qs.toString()}`);
      setOrders(res.orders);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, search]);

  const openOrder = (order: OrderDTO) => {
    setSelectedOrder(order);
    setEditStatus(order.orderStatus);
    setEditPaymentStatus(order.paymentStatus);
    setEditNotes(order.adminNotes || '');
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ order: OrderDTO }>(`/api/admin/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          orderStatus: editStatus,
          paymentStatus: editPaymentStatus,
          adminNotes: editNotes,
        }),
      });
      setSelectedOrder(res.order);
      notify(`Order ${res.order.orderNumber} updated to ${editStatus}.`, 'success');
      await loadOrders();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/admin/orders/export/csv', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error('Unable to export CSV.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kinboni-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      notify('Unable to export CSV.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-1.5">
          {['all', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize ${
                statusFilter === st
                  ? 'bg-[#1A3623] text-white'
                  : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
            <input
              type="search"
              aria-label="Search orders by ID or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order ID or phone..."
              className="pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg inline-flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 dark:text-neutral-400">
              <tr>
                <th className="px-5 py-3 font-medium">Order ID</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Zone</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
                <th className="px-5 py-3 font-medium text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-neutral-500">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-neutral-500">
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const st = ORDER_STATUS_LABELS[o.orderStatus];
                  return (
                    <tr key={o.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                      <td className="px-5 py-3 font-mono font-semibold">{o.orderNumber}</td>
                      <td className="px-5 py-3 text-neutral-500 tabular-nums">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-medium">{o.customerName}</div>
                        <div className="text-neutral-500 tabular-nums">{o.customerPhone}</div>
                      </td>
                      <td className="px-5 py-3 text-neutral-600 dark:text-neutral-300">
                        {o.district} ({o.area})
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded font-medium ${st.tone}`}>{st.en}</span>
                      </td>
                      <td className="px-5 py-3 uppercase font-mono text-[11px] text-neutral-500">
                        {o.paymentMethod} · {o.paymentStatus}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold">
                        {formatBdt(o.totalBdt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openOrder(o)}
                          className="px-2.5 py-1.5 bg-[#1A3623] text-white rounded-md inline-flex items-center gap-1 hover:bg-[#13281A]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Invoice Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.orderNumber}`}
        >
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <p className="text-xs text-neutral-500">KINBONI Invoice &amp; Fulfillment</p>
                <h3 className="font-mono text-xl font-bold text-[#1A3623] dark:text-[#E5D4B3]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-neutral-500">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded-lg inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order modal"
                  className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-neutral-50 dark:bg-neutral-800/60 p-4 rounded-xl">
              <div className="space-y-1">
                <p className="font-semibold text-neutral-500">Customer</p>
                <p className="font-semibold text-sm">{selectedOrder.customerName}</p>
                <p className="font-mono">{selectedOrder.customerPhone}</p>
                {selectedOrder.customerEmail && <p>{selectedOrder.customerEmail}</p>}
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-neutral-500">Delivery Address</p>
                <p>{selectedOrder.fullAddress}</p>
                <p>
                  {selectedOrder.area}, {selectedOrder.district} ({selectedOrder.shippingZoneName})
                </p>
                {selectedOrder.deliveryInstructions && (
                  <p className="italic text-neutral-500">Note: {selectedOrder.deliveryInstructions}</p>
                )}
              </div>
            </div>

            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {selectedOrder.items.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{it.productNameSnapshotEn}</p>
                    <p className="text-neutral-500">
                      {it.variantLabelSnapshot} · {formatBdt(it.unitPriceBdt)} × {it.quantity}
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatBdt(it.lineTotalBdt)}
                  </span>
                </div>
              ))}
            </div>

            <div className="text-xs space-y-1 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="font-mono">{formatBdt(selectedOrder.subtotalBdt)}</span>
              </div>
              {selectedOrder.discountBdt > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({selectedOrder.couponCode})</span>
                  <span className="font-mono">−{formatBdt(selectedOrder.discountBdt)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-500">
                <span>Delivery Charge</span>
                <span className="font-mono">{formatBdt(selectedOrder.deliveryChargeBdt)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span>Grand Total (COD)</span>
                <span className="font-mono">{formatBdt(selectedOrder.totalBdt)}</span>
              </div>
            </div>

            <form
              onSubmit={handleUpdateOrder}
              className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800 text-xs no-print"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-order-status" className="block text-neutral-500 mb-1">
                    Order Lifecycle Status
                  </label>
                  <select
                    id="admin-order-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg capitalize"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-payment-status" className="block text-neutral-500 mb-1">
                    Payment Status
                  </label>
                  <select
                    id="admin-payment-status"
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg capitalize"
                  >
                    <option value="unpaid">Unpaid (Pending COD)</option>
                    <option value="paid">Paid / Collected</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="admin-order-notes" className="block text-neutral-500 mb-1">
                  Private Admin Notes
                </label>
                <textarea
                  id="admin-order-notes"
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Courier tracking reference, call confirmation notes..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#1A3623] hover:bg-[#13281A] text-white font-semibold rounded-lg"
                >
                  {saving ? 'Updating...' : 'Save Order Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
