import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatBdt } from '../lib/commerce.ts';
import { useStore } from '../context/StoreContext.tsx';
import type { CouponDTO, ShippingZoneDTO, SiteSettingsDTO } from '../types/ecommerce.ts';

export const AdminCoupons: React.FC = () => {
  const { notify } = useStore();
  const [coupons, setCoupons] = useState<CouponDTO[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderBdt, setMinOrderBdt] = useState(1000);
  const [maxDiscountBdt, setMaxDiscountBdt] = useState<string>('300');

  const load = () =>
    apiRequest<{ coupons: CouponDTO[] }>('/api/admin/coupons')
      .then((r) => setCoupons(r.coupons))
      .catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minOrderBdt: Number(minOrderBdt),
          maxDiscountBdt: maxDiscountBdt ? Number(maxDiscountBdt) : null,
          isActive: true,
        }),
      });
      setCode('');
      notify('Coupon created.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create coupon.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3 text-xs"
      >
        <h3 className="text-sm font-semibold">Create Coupon</h3>
        <div>
          <label className="block text-neutral-500 mb-1">Coupon Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="RAMADAN15"
            className="w-full px-3 py-2 font-mono uppercase bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-neutral-500 mb-1">Type</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
              className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (BDT ৳)</option>
            </select>
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Value</label>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full px-3 py-2 font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-neutral-500 mb-1">Min Order (৳)</label>
            <input
              type="number"
              min={0}
              value={minOrderBdt}
              onChange={(e) => setMinOrderBdt(Number(e.target.value))}
              className="w-full px-3 py-2 font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Max Discount (৳)</label>
            <input
              type="number"
              value={maxDiscountBdt}
              onChange={(e) => setMaxDiscountBdt(e.target.value)}
              className="w-full px-3 py-2 font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-2.5 bg-[#1A3623] text-white font-semibold rounded-lg"
        >
          Save Coupon
        </button>
      </form>

      <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
        {coupons.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-mono font-bold text-sm">{c.code}</p>
              <p className="text-neutral-500">
                {c.discountType === 'percentage' ? `${c.discountValue}% off` : `${formatBdt(c.discountValue)} off`} · Min{' '}
                {formatBdt(c.minOrderBdt)} · Used {c.usedCount} time(s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/coupons/${c.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ ...c, isActive: !c.isActive }),
                  });
                  load();
                }}
                className={`px-2.5 py-1 rounded border ${
                  c.isActive ? 'border-emerald-600 text-emerald-700' : 'border-neutral-300 text-neutral-500'
                }`}
              >
                {c.isActive ? 'Active' : 'Paused'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
                  load();
                }}
                className="p-1.5 text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminDeliveryZones: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { notify } = useStore();
  const [zones, setZones] = useState<ShippingZoneDTO[]>([]);

  const load = () =>
    apiRequest<{ shippingZones: ShippingZoneDTO[] }>('/api/admin/shipping-zones')
      .then((r) => setZones(r.shippingZones))
      .catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleSaveZone = async (z: ShippingZoneDTO) => {
    await apiRequest(`/api/admin/shipping-zones/${z.id}`, {
      method: 'PUT',
      body: JSON.stringify(z),
    });
    notify(`Updated delivery charge for ${z.nameEn}.`, 'success');
    onDataChanged();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        Adjust Inside Dhaka, Suburbs, and Outside Dhaka delivery charges in BDT without modifying code.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {zones.map((z) => (
          <div
            key={z.id}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">{z.nameEn}</h3>
            <p className="text-neutral-500">{z.nameBn}</p>
            <div>
              <label className="block text-neutral-500 mb-1">Delivery Charge (BDT ৳)</label>
              <input
                type="number"
                value={z.chargeBdt}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((x) => (x.id === z.id ? { ...x, chargeBdt: Number(e.target.value) } : x))
                  )
                }
                className="w-full px-3 py-2 font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Free Shipping Threshold (BDT ৳)</label>
              <input
                type="number"
                value={z.freeShippingMinBdt ?? ''}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((x) =>
                      x.id === z.id
                        ? { ...x, freeShippingMinBdt: e.target.value ? Number(e.target.value) : null }
                        : x
                    )
                  )
                }
                className="w-full px-3 py-2 font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Estimated Delivery Time</label>
              <input
                type="text"
                value={z.estimatedDaysEn}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((x) => (x.id === z.id ? { ...x, estimatedDaysEn: e.target.value } : x))
                  )
                }
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSaveZone(z)}
              className="w-full py-2 bg-[#1A3623] text-white font-semibold rounded-lg"
            >
              Save Zone Rate
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSettingsAndLogs: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { notify } = useStore();
  const [settings, setSettings] = useState<SiteSettingsDTO | null>(null);
  const [activityLogs, setActivityLogs] = useState<
    { id: number; actorName: string; action: string; entityType: string; entityId: string | null; createdAt: string }[]
  >([]);
  const [inventoryLogs, setInventoryLogs] = useState<
    {
      id: number;
      productNameEn: string;
      variantLabelEn: string;
      changeAmount: number;
      previousStock: number;
      newStock: number;
      reason: string;
      referenceId: string | null;
      createdAt: string;
    }[]
  >([]);

  useEffect(() => {
    Promise.all([
      apiRequest<{ settings: SiteSettingsDTO }>('/api/admin/settings'),
      apiRequest<{ activityLogs: typeof activityLogs; inventoryLogs: typeof inventoryLogs }>(
        '/api/admin/activity-logs'
      ),
    ])
      .then(([s, l]) => {
        setSettings(s.settings);
        setActivityLogs(l.activityLogs);
        setInventoryLogs(l.inventoryLogs);
      })
      .catch(() => {});
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    notify('Business settings saved to PostgreSQL.', 'success');
    onDataChanged();
  };

  return (
    <div className="space-y-6">
      {settings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Website &amp; Business Settings</h3>
            <button
              type="submit"
              className="px-4 py-2 bg-[#1A3623] text-white font-semibold rounded-lg"
            >
              Save Settings
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-neutral-500 mb-1">Business Name (EN)</label>
              <input
                type="text"
                value={settings.businessNameEn}
                onChange={(e) => setSettings({ ...settings, businessNameEn: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Phone Number</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Support Email</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-neutral-500 mb-1">Business Address</label>
              <input
                type="text"
                value={settings.addressEn}
                onChange={(e) => setSettings({ ...settings, addressEn: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })}
              />
              Cash on Delivery (COD) Active
            </label>
            <label className="inline-flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <input
                type="checkbox"
                checked={settings.maintenanceMode}
                onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              />
              Enable Storefront Maintenance Mode
            </label>
          </div>
        </form>
      )}

      {/* Inventory History & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold">Inventory Audit History</h3>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
            {inventoryLogs.map((l) => (
              <div key={l.id} className="py-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {l.productNameEn} ({l.variantLabelEn})
                  </p>
                  <p className="text-neutral-500">
                    {l.reason} {l.referenceId && `· ${l.referenceId}`}
                  </p>
                </div>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    l.changeAmount < 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {l.changeAmount > 0 ? `+${l.changeAmount}` : l.changeAmount} → {l.newStock}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold">Admin Activity Logs</h3>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
            {activityLogs.map((a) => (
              <div key={a.id} className="py-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {a.action} ({a.entityType} {a.entityId || ''})
                  </p>
                  <p className="text-neutral-500">by {a.actorName}</p>
                </div>
                <span className="text-neutral-400 font-mono text-[11px]">
                  {new Date(a.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
