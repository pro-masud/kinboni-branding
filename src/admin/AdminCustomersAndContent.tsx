import React, { useEffect, useState } from 'react';
import { Check, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatBdt } from '../lib/commerce.ts';
import { useStore } from '../context/StoreContext.tsx';
import type { BannerDTO, OrderDTO, SiteSettingsDTO } from '../types/ecommerce.ts';

interface CustomerRecord {
  id: number | null;
  fullName: string;
  phone: string;
  email: string | null;
  role: string;
  orderCount: number;
  totalSpentBdt: number;
  lastOrderAt: string | null;
  orders: OrderDTO[];
}

export const AdminCustomers: React.FC = () => {
  const { notify } = useStore();
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRecord | null>(null);

  useEffect(() => {
    apiRequest<{ customers: CustomerRecord[] }>('/api/admin/customers')
      .then((r) => setCustomers(r.customers))
      .catch((e) => notify(e.message, 'error'));
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.toLowerCase().includes(search.toLowerCase()) ||
      (c.email?.toLowerCase().includes(search.toLowerCase()) ?? false)
  );

  return (
    <div className="space-y-5">
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
        <input
          type="search"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name or phone..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium text-right">Orders</th>
                <th className="px-4 py-3 font-medium text-right">Total Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filtered.map((c) => (
                <tr
                  key={`${c.phone}-${c.fullName}`}
                  onClick={() => setSelected(c)}
                  className="cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold">{c.fullName}</p>
                    <p className="text-neutral-500">{c.email || c.role}</p>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">{c.phone}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{c.orderCount}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                    {formatBdt(c.totalSpentBdt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
          {selected ? (
            <>
              <div>
                <h3 className="text-base font-semibold">{selected.fullName}</h3>
                <p className="text-xs text-neutral-500 font-mono">
                  {selected.phone} {selected.email && `· ${selected.email}`}
                </p>
              </div>
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-neutral-500">Order History ({selected.orders.length})</p>
                {selected.orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 flex justify-between"
                  >
                    <div>
                      <p className="font-mono font-semibold">{o.orderNumber}</p>
                      <p className="text-neutral-500">
                        {o.area}, {o.district} · {o.orderStatus}
                      </p>
                    </div>
                    <span className="font-mono font-semibold">{formatBdt(o.totalBdt)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-neutral-500">Select a customer row to inspect their orders.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminContentCMS: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { notify } = useStore();
  const [banners, setBanners] = useState<BannerDTO[]>([]);
  const [settings, setSettings] = useState<SiteSettingsDTO | null>(null);
  const [reviews, setReviews] = useState<
    { id: number; productNameEn: string; authorName: string; rating: number; comment: string; isApproved: boolean }[]
  >([]);
  const [messages, setMessages] = useState<
    { id: number; name: string; phone: string | null; subject: string; message: string; status: string }[]
  >([]);

  const [newTitleEn, setNewTitleEn] = useState('');
  const [newTitleBn, setNewTitleBn] = useState('');
  const [newPlacement, setNewPlacement] = useState<'hero' | 'promo'>('hero');
  const [newImg, setNewImg] = useState('/src/assets/images/hero_kinboni_heritage_1796808134807.jpg');

  const loadAll = async () => {
    const [bRes, sRes, rRes, mRes] = await Promise.all([
      apiRequest<{ banners: BannerDTO[] }>('/api/admin/banners'),
      apiRequest<{ settings: SiteSettingsDTO }>('/api/admin/settings'),
      apiRequest<{ reviews: typeof reviews }>('/api/admin/reviews'),
      apiRequest<{ messages: typeof messages }>('/api/admin/messages'),
    ]);
    setBanners(bRes.banners);
    setSettings(sRes.settings);
    setReviews(rRes.reviews);
    setMessages(mRes.messages);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const handleSaveCms = async () => {
    if (!settings) return;
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    notify('Homepage & brand content published to storefront.', 'success');
    onDataChanged();
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/banners', {
      method: 'POST',
      body: JSON.stringify({
        placement: newPlacement,
        titleEn: newTitleEn,
        titleBn: newTitleBn || newTitleEn,
        ctaLabelEn: 'Explore Now',
        ctaLabelBn: 'দেখুন',
        ctaLink: '/shop',
        imageUrl: newImg,
        isActive: true,
        sortOrder: banners.length + 1,
      }),
    });
    setNewTitleEn('');
    setNewTitleBn('');
    notify('Banner added.', 'success');
    await loadAll();
    onDataChanged();
  };

  return (
    <div className="space-y-6">
      {/* Section Visibility Toggles */}
      {settings && (
        <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Homepage Section Visibility &amp; Story</h3>
            <button
              type="button"
              onClick={handleSaveCms}
              className="px-4 py-1.5 bg-[#1A3623] text-white text-xs font-semibold rounded-lg"
            >
              Publish Content Changes
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {(Object.keys(settings.homepageSections) as (keyof SiteSettingsDTO['homepageSections'])[]).map(
              (key) => (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.homepageSections[key]}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepageSections: {
                          ...settings.homepageSections,
                          [key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{key.replace('show', '')}</span>
                </label>
              )
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <label className="block text-neutral-500 mb-1">Announcement Bar (English)</label>
              <input
                type="text"
                value={settings.announcementEn}
                onChange={(e) => setSettings({ ...settings, announcementEn: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Brand Story Title (English)</label>
              <input
                type="text"
                value={settings.brandStory.titleEn}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    brandStory: { ...settings.brandStory, titleEn: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-neutral-500 mb-1">Brand Story Copy (English)</label>
              <textarea
                rows={3}
                value={settings.brandStory.bodyEn}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    brandStory: { ...settings.brandStory, bodyEn: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
          </div>
        </section>
      )}

      {/* Banners CRUD */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold">Hero &amp; Promotional Banners</h3>
        <form onSubmit={handleAddBanner} className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <select
            aria-label="Banner placement"
            value={newPlacement}
            onChange={(e) => setNewPlacement(e.target.value as 'hero' | 'promo')}
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          >
            <option value="hero">Hero Slider</option>
            <option value="promo">Promo Banner</option>
          </select>
          <select
            aria-label="Banner image"
            value={newImg}
            onChange={(e) => setNewImg(e.target.value)}
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          >
            <option value="/src/assets/images/hero_kinboni_heritage_1796808134807.jpg">Hero Heritage Still Life</option>
            <option value="/src/assets/images/product_heritage_combo_1796808134764.jpg">Heritage Gift Box</option>
            <option value="/src/assets/images/product_jhola_gur_1796808141788.jpg">Khejurer Jhola Gur</option>
            <option value="/src/assets/images/product_ajwa_dates_1796808131960.jpg">Select Ajwa Dates</option>
          </select>
          <input
            type="text"
            required
            value={newTitleEn}
            onChange={(e) => setNewTitleEn(e.target.value)}
            placeholder="Banner Headline (EN)"
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newTitleBn}
            onChange={(e) => setNewTitleBn(e.target.value)}
            placeholder="শিরোনাম (BN)"
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#1A3623] text-white font-semibold rounded-lg"
          >
            Add Banner
          </button>
        </form>
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
          {banners.map((b) => (
            <div key={b.id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={b.imageUrl} alt={b.titleEn} className="w-16 h-10 rounded object-cover" />
                <div>
                  <p className="font-semibold">{b.titleEn}</p>
                  <p className="text-neutral-500 uppercase">{b.placement}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
                  await loadAll();
                  onDataChanged();
                }}
                aria-label={`Delete banner ${b.titleEn}`}
                className="text-red-600 p-1.5"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews Moderation & Contact Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold">Customer Reviews ({reviews.length})</h3>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
            {reviews.map((r) => (
              <div key={r.id} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {r.authorName} · {r.rating}★ ({r.productNameEn})
                  </p>
                  <p className="text-neutral-500 mt-0.5">{r.comment}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${r.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isApproved: !r.isApproved }),
                      });
                      await loadAll();
                      onDataChanged();
                    }}
                    className={`px-2 py-1 rounded ${
                      r.isApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {r.isApproved ? 'Approved' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                      await loadAll();
                    }}
                    className="p-1 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold">Contact Inquiries ({messages.length})</h3>
          {messages.length === 0 ? (
            <p className="text-xs text-neutral-500">No customer contact inquiries yet.</p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {messages.map((m) => (
                <div key={m.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {m.subject} — {m.name} {m.phone && `(${m.phone})`}
                    </p>
                    <p className="text-neutral-500 mt-0.5">{m.message}</p>
                  </div>
                  {m.status !== 'replied' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/messages/${m.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'replied' }),
                        });
                        await loadAll();
                      }}
                      className="px-2 py-1 bg-[#1A3623] text-white rounded inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
