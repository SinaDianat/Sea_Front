import React, { useState, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  Check,
  Star,
  Plus,
  X,
  ShoppingBag,
  ListFilter
} from 'lucide-react';
import { productApi, categoryApi, resolveImageUrl, handleImageError } from '../api';
import type { Product, Category } from '../types';

interface ShopViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number) => void;
}

export default function ShopView({ onNavigate, onAddToCart }: ShopViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'default' | 'cheapest' | 'expensive'>('default');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [p, c] = await Promise.all([
          productApi.getAll({ per_page: 50 }),
          categoryApi.getAll(),
        ]);
        setProducts(p.data);
        setFilteredProducts(p.data);
        setCategories(c);
      } catch (e) {
        console.error('Failed to load shop data:', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    let result = [...products];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.short_description?.toLowerCase().includes(query)
      );
    }

    if (selectedCategorySlug) {
      result = result.filter(p => p.category?.slug === selectedCategorySlug);
    }

    if (sortBy === 'cheapest') {
      result.sort((a, b) => parseInt(a.final_price) - parseInt(b.final_price));
    } else if (sortBy === 'expensive') {
      result.sort((a, b) => parseInt(b.final_price) - parseInt(a.final_price));
    }

    setFilteredProducts(result);
  }, [searchQuery, selectedCategorySlug, sortBy, products]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategorySlug(null);
    setSelectedCategory(null);
    setSortBy('default');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="relative h-14 w-14 mb-5">
          <div className="absolute inset-0 rounded-full border-4 border-orange-100" />
          <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
        </div>
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری فروشگاه...</span>
      </div>
    );
  }

  return (
    <div className="pb-16">

      {/* Hero header */}
      <div className="mb-8 rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-12 text-right relative overflow-hidden shadow-xl shadow-slate-900/10">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-orange-500/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <span className="relative inline-block mb-3 text-[10px] font-bold text-orange-300 bg-orange-500/15 border border-orange-400/30 backdrop-blur-sm rounded-full px-3 py-1 tracking-wide">
          فروشگاه آنلاین SEA
        </span>
        <h1 className="relative text-xl sm:text-3xl font-black text-white leading-snug">فروشگاه لوازم خانگی و آشپزخانه لوکس</h1>
        <p className="relative mt-2 text-xs text-slate-300 max-w-xl leading-relaxed">
          جدیدترین تکنولوژی‌های هوشمند خانگی را با ضمانت معتبر کتبی، بهترین قیمت نقدی به همراه تست ۷ روزه و ارسال رایگان تجربه کنید.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">

        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:flex flex-col gap-6 w-64 shrink-0">

          <div className="rounded-2xl border border-slate-100 bg-white p-5 flex flex-col gap-4 shadow-sm shadow-slate-100/50">
            <h3 className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-orange-500" />
                جستجوی محصول
              </span>
              {(selectedCategorySlug || searchQuery) && (
                <button onClick={handleClearFilters} className="text-[10px] text-orange-600 hover:underline font-semibold">
                  حذف فیلترها
                </button>
              )}
            </h3>

            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="search-input-desktop"
                type="text"
                placeholder="نام کالا یا برند..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-2.5 text-xs text-slate-800 outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 flex flex-col gap-3 shadow-sm shadow-slate-100/50">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <ListFilter className="h-3.5 w-3.5 text-orange-500" />
              دسته‌بندی‌ها
            </h3>
            <div className="flex flex-col gap-1.5 mt-1">
              <button
                onClick={() => { setSelectedCategorySlug(null); setSelectedCategory(null); }}
                className={`text-right text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-between ${
                  selectedCategorySlug === null ? 'bg-gradient-to-l from-orange-50 to-amber-50 text-orange-600 font-bold ring-1 ring-orange-100' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>همه دسته‌ها</span>
                {selectedCategorySlug === null && <Check className="h-3 w-3 text-orange-600" />}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => { setSelectedCategorySlug(cat.slug); setSelectedCategory(cat.id); }}
                  className={`text-right text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-between ${
                    selectedCategorySlug === cat.slug ? 'bg-gradient-to-l from-orange-50 to-amber-50 text-orange-600 font-bold ring-1 ring-orange-100' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat.name}</span>
                  {selectedCategorySlug === cat.slug && <Check className="h-3 w-3 text-orange-600" />}
                </button>
              ))}
            </div>
          </div>

        </aside>

        <div className="flex-1 flex flex-col gap-6">

          <div className="rounded-2xl border border-slate-100 bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm shadow-slate-100/50">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              <span className="text-xs text-slate-400 shrink-0 font-medium">مرتب‌سازی:</span>
              <button
                onClick={() => setSortBy('default')}
                className={`flex items-center text-[11px] font-bold px-3.5 min-h-[44px] rounded-full shrink-0 transition-all ${
                  sortBy === 'default' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                پیش‌فرض
              </button>
              <button
                onClick={() => setSortBy('cheapest')}
                className={`flex items-center text-[11px] font-bold px-3.5 min-h-[44px] rounded-full shrink-0 transition-all ${
                  sortBy === 'cheapest' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                ارزان‌ترین
              </button>
              <button
                onClick={() => setSortBy('expensive')}
                className={`flex items-center text-[11px] font-bold px-3.5 min-h-[44px] rounded-full shrink-0 transition-all ${
                  sortBy === 'expensive' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                گران‌ترین
              </button>
            </div>

            <div className="flex items-center justify-between w-full sm:w-auto gap-4">
              <span className="text-xs text-slate-500 font-semibold">
                <span className="text-orange-600 font-extrabold">{filteredProducts.length.toLocaleString('fa-IR')}</span> کالا یافت شد
              </span>

              <button
                onClick={() => setShowMobileFilters(true)}
                className="lg:hidden flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 min-h-[44px] text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                فیلترها
              </button>
            </div>
          </div>

          <div className="lg:hidden w-full relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="search-input-mobile"
              type="text"
              placeholder="جستجو در نام کالا..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/80 bg-white pr-9 pl-3 py-3 text-xs text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10 transition-all"
            />
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center bg-white rounded-3xl border border-slate-100">
              <div className="h-16 w-16 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 mb-5">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">هیچ محصولی یافت نشد!</h3>
              <p className="mt-1.5 text-xs text-slate-400">فیلترهای دیگری را امتحان کنید یا جستجوی خود را تغییر دهید</p>
              <button onClick={handleClearFilters} className="mt-6 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors">
                پاک کردن همه فیلترها
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product, idx) => {
                const price = parseInt(product.final_price);
                const originalPrice = product.discount_price ? parseInt(product.price) : null;
                const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

                return (
                  <div
                    key={product.id}
                    onClick={() => onNavigate('product-detail', product.id)}
                    style={{ animationDelay: `${(idx % 6) * 0.05}s` }}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-2xl hover:shadow-slate-200/60 hover:-translate-y-1 hover:border-slate-200 transition-all duration-300 cursor-pointer animate-fade-in"
                  >
                    <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
                      {discountPercent > 0 && (
                        <span className="rounded-lg bg-gradient-to-br from-red-500 to-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm shadow-red-500/30">
                          {discountPercent}٪-
                        </span>
                      )}
                      {product.stock === 0 && (
                        <span className="rounded-lg bg-slate-500 px-2 py-1 text-[10px] font-bold text-white">
                          ناموجود
                        </span>
                      )}
                    </div>

                    <div className="h-44 w-full overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/50 mb-4 relative">
                      <img
                        src={resolveImageUrl(product.primary_image)}
                        alt={product.name}
                        className="h-full w-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                        onError={handleImageError}
                      />
                    </div>

                    <span className="text-[10px] font-bold text-orange-500/80">{product.category?.name || ''}</span>
                    <h3 className="mt-1 text-xs font-bold text-slate-800 line-clamp-2 h-10 group-hover:text-orange-600 transition-colors leading-relaxed">
                      {product.name}
                    </h3>

                    <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
                      <div className="flex flex-col">
                        {originalPrice ? (
                          <>
                            <span className="text-[10px] text-slate-400 line-through">
                              {originalPrice.toLocaleString('fa-IR')} ریال
                            </span>
                            <span className="text-xs font-extrabold text-orange-600">
                              {price.toLocaleString('fa-IR')} ریال
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-extrabold text-slate-800">
                            {price.toLocaleString('fa-IR')} ریال
                          </span>
                        )}
                      </div>

                      <button
                        disabled={product.stock === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (product.stock > 0) onAddToCart(product.id);
                        }}
                        aria-label={`افزودن ${product.name} به سبد خرید`}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200 shrink-0 shadow-sm cursor-pointer ${
                          product.stock === 0
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-900 text-white hover:bg-orange-600 hover:scale-110 hover:shadow-orange-500/30'
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>

      {showMobileFilters && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowMobileFilters(false)} />
          <div className="relative w-[calc(100vw-2rem)] sm:w-80 bg-white p-6 shadow-2xl flex flex-col h-full animate-slide-in-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-orange-500" />
                فیلترها
              </span>
              <button onClick={() => setShowMobileFilters(false)} className="flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-50 min-w-[44px] min-h-[44px]" aria-label="بستن فیلترها">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-6">
              <div className="flex flex-col gap-2.5">
                <h4 className="text-xs font-bold text-slate-800">دسته‌بندی</h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { setSelectedCategorySlug(null); setSelectedCategory(null); }}
                    className={`text-[11px] px-3 py-1.5 rounded-lg border transition-colors ${
                      selectedCategorySlug === null ? 'bg-orange-50 border-orange-200 text-orange-600 font-bold' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    همه
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => { setSelectedCategorySlug(cat.slug); setSelectedCategory(cat.id); }}
                      className={`text-[11px] px-3 py-1.5 rounded-lg border transition-colors ${
                        selectedCategorySlug === cat.slug ? 'bg-orange-50 border-orange-200 text-orange-600 font-bold' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex gap-2">
              <button onClick={() => { handleClearFilters(); setShowMobileFilters(false); }}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-500 hover:bg-slate-50 text-center transition-colors">
                پاک کردن
              </button>
              <button onClick={() => setShowMobileFilters(false)}
                className="flex-1 rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 py-3 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 text-center transition-all">
                تایید
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}