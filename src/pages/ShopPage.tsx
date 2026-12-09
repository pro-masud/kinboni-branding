import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { apiRequest } from '../lib/api.ts';
import { pickLang } from '../lib/i18n.ts';
import type { ProductDTO } from '../types/ecommerce.ts';

interface ShopPageProps {
  categorySlug?: string;
}

export const ShopPage: React.FC<ShopPageProps> = ({ categorySlug }) => {
  const { categories, searchParams, navigate, lang } = useStore();
  const initialQuery = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';

  const [search, setSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(categorySlug || '');
  const [sort, setSort] = useState(initialSort);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<ProductDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(categorySlug || '');
    setPage(1);
  }, [categorySlug]);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    const paramSort = searchParams.get('sort');
    if (paramSort) setSort(paramSort);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedCategory) params.set('category', selectedCategory);
        if (search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (inStockOnly) params.set('inStock', 'true');
        params.set('page', String(page));
        params.set('limit', '12');

        const res = await apiRequest<{
          items: ProductDTO[];
          total: number;
          page: number;
          totalPages: number;
        }>(`/api/products?${params.toString()}`);

        if (active) {
          setItems(res.items);
          setTotal(res.total);
          setTotalPages(res.totalPages);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load products.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedCategory, search, sort, minPrice, maxPrice, inStockOnly, page]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const clearFilters = () => {
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSort('featured');
    setPage(1);
    if (selectedCategory) navigate('/shop');
  };

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-[13px] text-[#3E5647] mb-4 flex items-center gap-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-[#9A6F22]"
        >
          {lang === 'bn' ? 'হোম' : 'Home'}
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#072516] font-semibold">
          {activeCategoryObj
            ? pickLang(lang, activeCategoryObj.nameEn, activeCategoryObj.nameBn)
            : lang === 'bn'
            ? 'সকল পণ্য'
            : 'All Products'}
        </span>
      </nav>

      {/* Collection Heading */}
      <div className="pb-7 border-b border-[#0F4228]/10 mb-8">
        <h1 className="font-serif-display text-[30px] sm:text-[40px] font-bold text-[#072516]">
          {activeCategoryObj
            ? pickLang(lang, activeCategoryObj.nameEn, activeCategoryObj.nameBn)
            : search.trim()
            ? `${lang === 'bn' ? 'অনুসন্ধান ফলাফল' : 'Search Results'}: “${search.trim()}”`
            : sort === 'best_selling'
            ? lang === 'bn'
              ? 'সর্বাধিক বিক্রিত পণ্য'
              : 'Best Sellers'
            : lang === 'bn'
            ? 'সকল খাঁটি পণ্য'
            : 'All KINBONI Collections'}
        </h1>
        {activeCategoryObj && (
          <p className="text-[14.5px] text-[#3E5647] mt-2 max-w-2xl leading-relaxed">
            {pickLang(lang, activeCategoryObj.descriptionEn, activeCategoryObj.descriptionBn)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-white border border-[#0F4228]/10 rounded-2xl p-5 space-y-5 shadow-[0_6px_22px_rgba(7,37,22,0.04)]">
            <div className="flex items-center justify-between pb-3 border-b border-[#0F4228]/10">
              <h2 className="text-[14px] font-bold text-[#072516] inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#9A6F22]" />
                <span>{lang === 'bn' ? 'ফিল্টার' : 'Filter Products'}</span>
              </h2>
              {(search || minPrice || maxPrice || inStockOnly || selectedCategory) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#9A6F22] hover:underline inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
            </div>

            <div>
              <label htmlFor="shop-search-input" className="block text-xs font-semibold text-[#3E5647] mb-1.5">
                {lang === 'bn' ? 'পণ্য খুঁজুন' : 'Keyword Search'}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#3E5647] absolute left-3 top-2.5" />
                <input
                  id="shop-search-input"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={lang === 'bn' ? 'আজওয়া, গুড়...' : 'Ajwa, Jhola Gur...'}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#3E5647] mb-2">
                {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-sm transition-colors ${
                    !selectedCategory
                      ? 'bg-[#0F4228] text-[#F5F9F0] font-semibold'
                      : 'text-[#072516] hover:bg-[#EAF2E2]'
                  }`}
                >
                  {lang === 'bn' ? 'সকল বিভাগ' : 'All Categories'}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-sm flex items-center justify-between transition-colors ${
                      selectedCategory === cat.slug
                        ? 'bg-[#0F4228] text-[#F5F9F0] font-semibold'
                        : 'text-[#072516] hover:bg-[#EAF2E2]'
                    }`}
                  >
                    <span className="truncate">{pickLang(lang, cat.nameEn, cat.nameBn)}</span>
                    <span className="text-xs font-mono tabular-nums opacity-75">
                      {cat.productCount ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#3E5647] mb-2">
                {lang === 'bn' ? 'মূল্য সীমা (৳)' : 'Price Range (৳)'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  aria-label="Minimum price BDT"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Min ৳"
                  className="w-full px-3 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl tabular-nums focus:outline-none focus:border-[#C49642]"
                />
                <input
                  type="number"
                  min={0}
                  aria-label="Maximum price BDT"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Max ৳"
                  className="w-full px-3 py-2 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl tabular-nums focus:outline-none focus:border-[#C49642]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#072516] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="w-4 h-4 accent-[#0F4228] rounded"
              />
              <span>{lang === 'bn' ? 'শুধুমাত্র স্টকে থাকা পণ্য' : 'In stock only'}</span>
            </label>
          </div>
        </aside>

        {/* Results */}
        <section className="lg:col-span-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#0F4228]/10 rounded-2xl px-4 py-3">
            <p className="text-sm text-[#3E5647] tabular-nums">
              {loading
                ? lang === 'bn'
                  ? 'পণ্য লোড হচ্ছে...'
                  : 'Loading products...'
                : lang === 'bn'
                ? `মোট ${total}টি পণ্য পাওয়া গেছে`
                : `Showing ${items.length} of ${total} products`}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="shop-sort" className="text-xs font-medium text-[#3E5647]">
                {lang === 'bn' ? 'সাজান:' : 'Sort by:'}
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl text-[#072516] focus:outline-none focus:border-[#C49642]"
              >
                <option value="featured">{lang === 'bn' ? 'ফিচার্ড' : 'Featured'}</option>
                <option value="best_selling">{lang === 'bn' ? 'বেস্ট সেলিং' : 'Best Selling'}</option>
                <option value="newest">{lang === 'bn' ? 'নতুন সংযোজন' : 'Newest'}</option>
                <option value="price_asc">{lang === 'bn' ? 'কম থেকে বেশি মূল্য' : 'Price: Low to High'}</option>
                <option value="price_desc">{lang === 'bn' ? 'বেশি থেকে কম মূল্য' : 'Price: High to Low'}</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-2xl text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-[#EAF2E2] animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-[#0F4228]/10 rounded-3xl p-12 text-center space-y-3">
              <p className="font-serif-display text-xl font-bold text-[#072516]">
                {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching products found'}
              </p>
              <p className="text-sm text-[#3E5647]">
                {lang === 'bn'
                  ? 'অনুসন্ধান শব্দ বা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।'
                  : 'Try adjusting your search keywords, category, or price range.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 px-6 py-2.5 bg-[#0F4228] hover:bg-[#C49642] text-[#F5F9F0] hover:text-[#072516] text-sm font-semibold rounded-full transition-colors"
              >
                {lang === 'bn' ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 text-sm border border-[#0F4228]/15 rounded-full bg-white hover:border-[#C49642] disabled:opacity-40"
                  >
                    {lang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
                  </button>
                  <span className="text-sm font-mono tabular-nums text-[#3E5647] px-3">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 text-sm border border-[#0F4228]/15 rounded-full bg-white hover:border-[#C49642] disabled:opacity-40"
                  >
                    {lang === 'bn' ? 'পরবর্তী' : 'Next'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
};
