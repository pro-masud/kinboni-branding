import React, { useEffect, useState } from 'react';
import { Check, Pencil, Search, Trash2, X } from 'lucide-react';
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

  const [editingBannerId, setEditingBannerId] = useState<number | null>(null);
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newTitleBn, setNewTitleBn] = useState('');
  const [newSubtitleEn, setNewSubtitleEn] = useState('');
  const [newSubtitleBn, setNewSubtitleBn] = useState('');
  const [newCtaLabelEn, setNewCtaLabelEn] = useState('Explore Collection');
  const [newCtaLabelBn, setNewCtaLabelBn] = useState('পণ্য দেখুন');
  const [newCtaLink, setNewCtaLink] = useState('/shop');
  const [newPlacement, setNewPlacement] = useState<'hero' | 'promo'>('hero');
  const [newImg, setNewImg] = useState('/src/assets/images/hero_kinboni_heritage_1796808134807.jpg');
  const [newSortOrder, setNewSortOrder] = useState(1);
  const [newIsActive, setNewIsActive] = useState(true);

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

  const resetBannerForm = () => {
    setEditingBannerId(null);
    setNewTitleEn('');
    setNewTitleBn('');
    setNewSubtitleEn('');
    setNewSubtitleBn('');
    setNewCtaLabelEn('Explore Collection');
    setNewCtaLabelBn('পণ্য দেখুন');
    setNewCtaLink('/shop');
    setNewPlacement('hero');
    setNewImg('/src/assets/images/hero_kinboni_heritage_1796808134807.jpg');
    setNewSortOrder(banners.length + 1);
    setNewIsActive(true);
  };

  const handleAddOrUpdateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      placement: newPlacement,
      titleEn: newTitleEn,
      titleBn: newTitleBn || newTitleEn,
      subtitleEn: newSubtitleEn.trim() || null,
      subtitleBn: newSubtitleBn.trim() || null,
      ctaLabelEn: newCtaLabelEn.trim() || 'Explore Now',
      ctaLabelBn: newCtaLabelBn.trim() || 'দেখুন',
      ctaLink: newCtaLink.trim() || '/shop',
      imageUrl: newImg.trim(),
      isActive: newIsActive,
      sortOrder: Number(newSortOrder) || 0,
    };

    if (editingBannerId !== null) {
      await apiRequest(`/api/admin/banners/${editingBannerId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      notify('Banner slide updated.', 'success');
    } else {
      await apiRequest('/api/admin/banners', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      notify('Banner slide added.', 'success');
    }

    resetBannerForm();
    await loadAll();
    onDataChanged();
  };

  const startEditBanner = (b: BannerDTO) => {
    setEditingBannerId(b.id);
    setNewPlacement(b.placement);
    setNewTitleEn(b.titleEn);
    setNewTitleBn(b.titleBn);
    setNewSubtitleEn(b.subtitleEn || '');
    setNewSubtitleBn(b.subtitleBn || '');
    setNewCtaLabelEn(b.ctaLabelEn || 'Explore Collection');
    setNewCtaLabelBn(b.ctaLabelBn || 'পণ্য দেখুন');
    setNewCtaLink(b.ctaLink || '/shop');
    setNewImg(b.imageUrl);
    setNewSortOrder(b.sortOrder);
    setNewIsActive(b.isActive);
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

          {/* Hero Slider Settings */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Hero Slider Behavior &amp; Transitions
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs items-center">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.heroSlider?.autoplay ?? true}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heroSlider: {
                        autoplay: e.target.checked,
                        autoplayDelayMs: settings.heroSlider?.autoplayDelayMs ?? 5500,
                        transitionEffect: settings.heroSlider?.transitionEffect ?? 'fade',
                        showArrows: settings.heroSlider?.showArrows ?? true,
                        showPagination: settings.heroSlider?.showPagination ?? true,
                      },
                    })
                  }
                />
                <span>Autoplay Slides</span>
              </label>

              <div>
                <label className="block text-neutral-500 mb-1">Autoplay Delay (ms)</label>
                <input
                  type="number"
                  min={2500}
                  max={15000}
                  step={500}
                  value={settings.heroSlider?.autoplayDelayMs ?? 5500}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heroSlider: {
                        autoplay: settings.heroSlider?.autoplay ?? true,
                        autoplayDelayMs: Number(e.target.value) || 5500,
                        transitionEffect: settings.heroSlider?.transitionEffect ?? 'fade',
                        showArrows: settings.heroSlider?.showArrows ?? true,
                        showPagination: settings.heroSlider?.showPagination ?? true,
                      },
                    })
                  }
                  className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1">Transition Effect</label>
                <select
                  aria-label="Hero transition effect"
                  value={settings.heroSlider?.transitionEffect ?? 'fade'}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heroSlider: {
                        autoplay: settings.heroSlider?.autoplay ?? true,
                        autoplayDelayMs: settings.heroSlider?.autoplayDelayMs ?? 5500,
                        transitionEffect: e.target.value === 'slide' ? 'slide' : 'fade',
                        showArrows: settings.heroSlider?.showArrows ?? true,
                        showPagination: settings.heroSlider?.showPagination ?? true,
                      },
                    })
                  }
                  className="w-full px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                >
                  <option value="fade">Smooth Fade</option>
                  <option value="slide">Horizontal Slide</option>
                </select>
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.heroSlider?.showArrows ?? true}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heroSlider: {
                        autoplay: settings.heroSlider?.autoplay ?? true,
                        autoplayDelayMs: settings.heroSlider?.autoplayDelayMs ?? 5500,
                        transitionEffect: settings.heroSlider?.transitionEffect ?? 'fade',
                        showArrows: e.target.checked,
                        showPagination: settings.heroSlider?.showPagination ?? true,
                      },
                    })
                  }
                />
                <span>Show Prev/Next Arrows</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.heroSlider?.showPagination ?? true}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      heroSlider: {
                        autoplay: settings.heroSlider?.autoplay ?? true,
                        autoplayDelayMs: settings.heroSlider?.autoplayDelayMs ?? 5500,
                        transitionEffect: settings.heroSlider?.transitionEffect ?? 'fade',
                        showArrows: settings.heroSlider?.showArrows ?? true,
                        showPagination: e.target.checked,
                      },
                    })
                  }
                />
                <span>Show Pagination Dots</span>
              </label>
            </div>
          </div>
        </section>
      )}

      {/* Banners CRUD */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {editingBannerId !== null ? 'Edit Hero / Promotional Slide' : 'Hero & Promotional Banners'}
          </h3>
          {editingBannerId !== null && (
            <button
              type="button"
              onClick={resetBannerForm}
              className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-800"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>
        <form onSubmit={handleAddOrUpdateBanner} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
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
            aria-label="Banner image preset"
            value={
              [
                '/src/assets/images/hero_kinboni_heritage_1796808134807.jpg',
                '/src/assets/images/product_heritage_combo_1796808134764.jpg',
                '/src/assets/images/product_jhola_gur_1796808141788.jpg',
                '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
                '/src/assets/images/product_medjool_dates_1796808134355.jpg',
                '/src/assets/images/product_patali_gur_1796808134229.jpg',
              ].includes(newImg)
                ? newImg
                : ''
            }
            onChange={(e) => {
              if (e.target.value) setNewImg(e.target.value);
            }}
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          >
            <option value="">Custom Image URL...</option>
            <option value="/src/assets/images/hero_kinboni_heritage_1796808134807.jpg">Hero Heritage Still Life</option>
            <option value="/src/assets/images/product_heritage_combo_1796808134764.jpg">Heritage Gift Box</option>
            <option value="/src/assets/images/product_jhola_gur_1796808141788.jpg">Khejurer Jhola Gur</option>
            <option value="/src/assets/images/product_ajwa_dates_1796808131960.jpg">Select Ajwa Dates</option>
            <option value="/src/assets/images/product_medjool_dates_1796808134355.jpg">Jumbo Medjool Dates</option>
            <option value="/src/assets/images/product_patali_gur_1796808134229.jpg">Nolen Patali Gur</option>
          </select>
          <input
            type="text"
            required
            value={newImg}
            onChange={(e) => setNewImg(e.target.value)}
            placeholder="Image URL (/uploads/... or https://...)"
            className="sm:col-span-2 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            required
            value={newTitleEn}
            onChange={(e) => setNewTitleEn(e.target.value)}
            placeholder="Heading (English)"
            className="sm:col-span-2 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newTitleBn}
            onChange={(e) => setNewTitleBn(e.target.value)}
            placeholder="শিরোনাম (বাংলা)"
            className="sm:col-span-2 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newSubtitleEn}
            onChange={(e) => setNewSubtitleEn(e.target.value)}
            placeholder="Description (English)"
            className="sm:col-span-2 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newSubtitleBn}
            onChange={(e) => setNewSubtitleBn(e.target.value)}
            placeholder="বিবরণ (বাংলা)"
            className="sm:col-span-2 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newCtaLabelEn}
            onChange={(e) => setNewCtaLabelEn(e.target.value)}
            placeholder="CTA Label (EN)"
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newCtaLabelBn}
            onChange={(e) => setNewCtaLabelBn(e.target.value)}
            placeholder="বাটন টেক্সট (BN)"
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <input
            type="text"
            value={newCtaLink}
            onChange={(e) => setNewCtaLink(e.target.value)}
            placeholder="CTA Link (e.g. /shop)"
            className="px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
          />
          <div className="flex items-center gap-3">
            <input
              type="number"
              aria-label="Sort order"
              value={newSortOrder}
              onChange={(e) => setNewSortOrder(Number(e.target.value))}
              placeholder="Order"
              className="w-20 px-2.5 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
            />
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={newIsActive}
                onChange={(e) => setNewIsActive(e.target.checked)}
              />
              <span>Active</span>
            </label>
            <button
              type="submit"
              className="ml-auto px-4 py-2 bg-[#1A3623] text-white font-semibold rounded-lg"
            >
              {editingBannerId !== null ? 'Save Slide' : 'Add Slide'}
            </button>
          </div>
        </form>
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
          {banners.map((b) => (
            <div key={b.id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img src={b.imageUrl} alt={b.titleEn} className="w-16 h-10 rounded object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">{b.titleEn}</p>
                  <p className="text-neutral-500 uppercase">
                    {b.placement} · #{b.sortOrder} · {b.isActive ? 'Active' : 'Hidden'} · {b.ctaLink}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditBanner(b)}
                  aria-label={`Edit banner ${b.titleEn}`}
                  className="text-neutral-600 hover:text-neutral-900 p-1.5"
                >
                  <Pencil className="w-4 h-4" />
                </button>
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
