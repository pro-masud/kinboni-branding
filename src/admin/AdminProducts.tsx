import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import { formatBdt } from '../lib/commerce.ts';
import { useStore } from '../context/StoreContext.tsx';
import type { CategoryDTO, ProductDTO } from '../types/ecommerce.ts';

const PRESET_IMAGES = [
  { label: 'Ajwa Dates Studio', url: '/src/assets/images/product_ajwa_dates_1796808131960.jpg' },
  { label: 'Medjool Dates Studio', url: '/src/assets/images/product_medjool_dates_1796808134355.jpg' },
  { label: 'Jhola Gur Pour', url: '/src/assets/images/product_jhola_gur_1796808141788.jpg' },
  { label: 'Patali & Danadar Gur', url: '/src/assets/images/product_patali_gur_1796808134229.jpg' },
  { label: 'Heritage Gift Combo', url: '/src/assets/images/product_heritage_combo_1796808134764.jpg' },
  { label: 'Hero Still Life', url: '/src/assets/images/hero_kinboni_heritage_1796808134807.jpg' },
];

interface VariantDraft {
  id?: number;
  sku: string;
  labelEn: string;
  labelBn: string;
  weightGrams: number;
  regularPriceBdt: number;
  discountPriceBdt: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isDefault: boolean;
  isActive: boolean;
}

export const AdminProducts: React.FC<{ onDataChanged: () => void }> = ({ onDataChanged }) => {
  const { notify } = useStore();
  const [subTab, setSubTab] = useState<'products' | 'categories'>('products');
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Product Editor Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [shortDescEn, setShortDescEn] = useState('');
  const [shortDescBn, setShortDescBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [originInfoEn, setOriginInfoEn] = useState('');
  const [storageInfoEn, setStorageInfoEn] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [images, setImages] = useState<{ url: string; isPrimary: boolean }[]>([
    { url: PRESET_IMAGES[0].url, isPrimary: true },
  ]);
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Category Form
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catDescEn, setCatDescEn] = useState('');
  const [catVisible, setCatVisible] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        apiRequest<{ items: ProductDTO[] }>(
          `/api/admin/products${search ? `?search=${encodeURIComponent(search)}` : ''}`
        ),
        apiRequest<{ categories: CategoryDTO[] }>('/api/admin/categories'),
      ]);
      setProducts(pRes.items);
      setCategories(cRes.categories);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load catalog.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openNewProduct = () => {
    setEditingId(null);
    setCategoryId(categories[0]?.id ?? 1);
    setNameEn('');
    setNameBn('');
    setShortDescEn('');
    setShortDescBn('');
    setDescriptionEn('');
    setDescriptionBn('');
    setOriginInfoEn('');
    setStorageInfoEn('Store in a cool, dry sealed container.');
    setIsPublished(true);
    setIsFeatured(false);
    setIsBestSeller(false);
    setIsNewArrival(true);
    setImages([{ url: PRESET_IMAGES[0].url, isPrimary: true }]);
    setVariants([
      {
        sku: `KB-${Date.now().toString().slice(-5)}-500`,
        labelEn: '500g Pack',
        labelBn: '৫০০ গ্রাম প্যাক',
        weightGrams: 500,
        regularPriceBdt: 750,
        discountPriceBdt: 690,
        stockQuantity: 25,
        lowStockThreshold: 10,
        isDefault: true,
        isActive: true,
      },
    ]);
    setEditorOpen(true);
  };

  const openEditProduct = (p: ProductDTO) => {
    setEditingId(p.id);
    setCategoryId(p.categoryId);
    setNameEn(p.nameEn);
    setNameBn(p.nameBn);
    setShortDescEn(p.shortDescEn);
    setShortDescBn(p.shortDescBn);
    setDescriptionEn(p.descriptionEn);
    setDescriptionBn(p.descriptionBn);
    setOriginInfoEn(p.originInfoEn || '');
    setStorageInfoEn(p.storageInfoEn || '');
    setIsPublished(p.isPublished);
    setIsFeatured(p.isFeatured);
    setIsBestSeller(p.isBestSeller);
    setIsNewArrival(p.isNewArrival);
    setImages(
      p.images.length > 0
        ? p.images.map((i) => ({ url: i.url, isPrimary: i.isPrimary }))
        : [{ url: PRESET_IMAGES[0].url, isPrimary: true }]
    );
    setVariants(
      p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        labelEn: v.labelEn,
        labelBn: v.labelBn,
        weightGrams: v.weightGrams,
        regularPriceBdt: v.regularPriceBdt,
        discountPriceBdt: v.discountPriceBdt,
        stockQuantity: v.stockQuantity,
        lowStockThreshold: v.lowStockThreshold,
        isDefault: v.isDefault,
        isActive: v.isActive,
      }))
    );
    setEditorOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: form,
      });
      setImages((prev) => [...prev, { url: res.url, isPrimary: prev.length === 0 }]);
      notify('Image uploaded successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variants.length) {
      notify('Add at least one variant.', 'error');
      return;
    }
    setSaving(true);
    try {
      const defVar = variants[0];
      const payload = {
        categoryId,
        nameEn: nameEn.trim(),
        nameBn: (nameBn || nameEn).trim(),
        shortDescEn: shortDescEn.trim(),
        shortDescBn: (shortDescBn || shortDescEn).trim(),
        descriptionEn: (descriptionEn || shortDescEn).trim(),
        descriptionBn: (descriptionBn || descriptionEn || shortDescEn).trim(),
        basePriceBdt: defVar.regularPriceBdt,
        discountPriceBdt: defVar.discountPriceBdt || null,
        originInfoEn: originInfoEn.trim() || null,
        storageInfoEn: storageInfoEn.trim() || null,
        isPublished,
        isFeatured,
        isBestSeller,
        isNewArrival,
        isSampleData: false,
        images,
        variants,
      };

      if (editingId) {
        await apiRequest(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Product updated.', 'success');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Product created and published.', 'success');
      }

      setEditorOpen(false);
      await loadData();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: ProductDTO) => {
    try {
      await apiRequest(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      notify(`Deleted "${p.nameEn}".`, 'info');
      await loadData();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          nameEn: catNameEn.trim(),
          nameBn: (catNameBn || catNameEn).trim(),
          descriptionEn: catDescEn.trim() || null,
          isVisible: catVisible,
          sortOrder: categories.length + 1,
        }),
      });
      setCatNameEn('');
      setCatNameBn('');
      setCatDescEn('');
      notify('Category created.', 'success');
      await loadData();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create category.', 'error');
    }
  };

  const toggleCategoryVisibility = async (cat: CategoryDTO) => {
    await apiRequest(`/api/admin/categories/${cat.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...cat, isVisible: !cat.isVisible }),
    });
    notify(`Category ${!cat.isVisible ? 'shown' : 'hidden'} on storefront.`, 'info');
    await loadData();
    onDataChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg ${
              subTab === 'products'
                ? 'bg-[#1A3623] text-white'
                : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg ${
              subTab === 'categories'
                ? 'bg-[#1A3623] text-white'
                : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>

        {subTab === 'products' && (
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="search"
                aria-label="Search admin products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-9 pr-3 py-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={openNewProduct}
              className="px-4 py-2 bg-[#1A3623] hover:bg-[#13281A] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        )}
      </div>

      {subTab === 'products' ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 dark:text-neutral-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-neutral-500">
                      Loading catalog...
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0]?.url}
                            alt={p.nameEn}
                            className="w-10 h-10 rounded-lg object-cover bg-neutral-100 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                              {p.nameEn}
                            </p>
                            <p className="text-neutral-500">
                              {p.nameBn} · {p.variants.length} variant(s)
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-neutral-600 dark:text-neutral-300">
                        {p.categoryNameEn}
                      </td>
                      <td className="px-5 py-3 font-mono tabular-nums">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {formatBdt(p.discountPriceBdt ?? p.basePriceBdt)}
                        </span>
                        {p.discountPriceBdt && (
                          <span className="text-neutral-400 line-through ml-1.5">
                            {formatBdt(p.basePriceBdt)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono tabular-nums">
                        <span className={p.totalStock <= 10 ? 'text-amber-600 font-semibold' : ''}>
                          {p.totalStock} units
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`font-medium ${
                            p.isPublished ? 'text-emerald-700 dark:text-emerald-400' : 'text-neutral-500'
                          }`}
                        >
                          {p.isPublished ? 'Published' : 'Draft'}
                        </span>
                        {p.isFeatured && <span className="text-neutral-400"> · Featured</span>}
                        {p.isBestSeller && <span className="text-neutral-400"> · Best Seller</span>}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            aria-label={`Edit ${p.nameEn}`}
                            className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-300"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            aria-label={`Delete ${p.nameEn}`}
                            className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold">Add Category (e.g. Natural Honey, Desi Ghee)</h3>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">English Name *</label>
              <input
                type="text"
                required
                value={catNameEn}
                onChange={(e) => setCatNameEn(e.target.value)}
                placeholder="Natural Honey"
                className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Bengali Name *</label>
              <input
                type="text"
                required
                value={catNameBn}
                onChange={(e) => setCatNameBn(e.target.value)}
                placeholder="প্রাকৃতিক মধু"
                className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Description</label>
              <textarea
                rows={2}
                value={catDescEn}
                onChange={(e) => setCatDescEn(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={catVisible}
                onChange={(e) => setCatVisible(e.target.checked)}
              />
              Visible on storefront immediately
            </label>
            <button
              type="submit"
              className="w-full py-2 bg-[#1A3623] text-white text-xs font-semibold rounded-lg"
            >
              Create Category
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl divide-y divide-neutral-100 dark:divide-neutral-800">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {cat.nameEn} ({cat.nameBn})
                  </p>
                  <p className="text-neutral-500">
                    /{cat.slug} · {cat.productCount ?? 0} product(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCategoryVisibility(cat)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    cat.isVisible
                      ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                      : 'border-neutral-300 text-neutral-500'
                  }`}
                >
                  {cat.isVisible ? 'Visible' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Product' : 'Add New Product'}
        >
          <form
            onSubmit={handleSaveProduct}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {editingId ? 'Edit Product' : 'Create New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close product modal"
                className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="prod-name-en" className="block text-neutral-500 mb-1">
                  Product Name (English) *
                </label>
                <input
                  id="prod-name-en"
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Royal Safawi Dates"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="prod-name-bn" className="block text-neutral-500 mb-1">
                  Product Name (Bangla) *
                </label>
                <input
                  id="prod-name-bn"
                  type="text"
                  required
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder="যেমন: রয়েল সাফাওয়ি খেজুর"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="prod-cat" className="block text-neutral-500 mb-1">
                  Category *
                </label>
                <select
                  id="prod-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prod-short-en" className="block text-neutral-500 mb-1">
                  Short Description (English) *
                </label>
                <input
                  id="prod-short-en"
                  type="text"
                  required
                  value={shortDescEn}
                  onChange={(e) => setShortDescEn(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prod-desc-en" className="block text-neutral-500 mb-1">
                  Full Description (English) *
                </label>
                <textarea
                  id="prod-desc-en"
                  rows={2}
                  required
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg"
                />
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Published
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Featured
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                />
                Best Seller
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                New Arrival
              </label>
            </div>

            {/* Images & Upload */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Product Gallery</span>
                <label className="px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setImages([{ url: preset.url, isPrimary: true }])}
                    className={`px-2.5 py-1 rounded border text-[11px] ${
                      images[0]?.url === preset.url
                        ? 'border-[#1A3623] bg-[#1A3623] text-white'
                        : 'border-neutral-200 dark:border-neutral-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 overflow-x-auto pt-1">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-neutral-200">
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Variants & Stock */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Weight / Package Variants &amp; Stock</span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        sku: `KB-${Date.now().toString().slice(-5)}-${prev.length + 1}`,
                        labelEn: '1kg Pack',
                        labelBn: '১ কেজি প্যাক',
                        weightGrams: 1000,
                        regularPriceBdt: 1400,
                        discountPriceBdt: 1290,
                        stockQuantity: 20,
                        lowStockThreshold: 10,
                        isDefault: false,
                        isActive: true,
                      },
                    ])
                  }
                  className="text-[#1A3623] dark:text-[#E5D4B3] font-medium hover:underline"
                >
                  + Add Variant
                </button>
              </div>
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-lg border border-neutral-200 dark:border-neutral-700"
                  >
                    <input
                      type="text"
                      aria-label={`Variant ${idx + 1} SKU`}
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                        )
                      }
                      placeholder="SKU"
                      className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded font-mono"
                    />
                    <input
                      type="text"
                      aria-label={`Variant ${idx + 1} Label`}
                      value={v.labelEn}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, labelEn: e.target.value, labelBn: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Label (500g)"
                      className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded"
                    />
                    <input
                      type="number"
                      aria-label={`Variant ${idx + 1} Regular Price`}
                      value={v.regularPriceBdt}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, regularPriceBdt: Number(e.target.value) } : x
                          )
                        )
                      }
                      placeholder="Regular ৳"
                      className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded font-mono"
                    />
                    <input
                      type="number"
                      aria-label={`Variant ${idx + 1} Discount Price`}
                      value={v.discountPriceBdt ?? ''}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  discountPriceBdt: e.target.value ? Number(e.target.value) : null,
                                }
                              : x
                          )
                        )
                      }
                      placeholder="Sale ৳"
                      className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded font-mono"
                    />
                    <input
                      type="number"
                      aria-label={`Variant ${idx + 1} Stock`}
                      value={v.stockQuantity}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, stockQuantity: Number(e.target.value) } : x
                          )
                        )
                      }
                      placeholder="Stock"
                      className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded font-mono"
                    />
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-600 hover:underline disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#1A3623] hover:bg-[#13281A] text-white text-xs font-semibold rounded-lg"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
