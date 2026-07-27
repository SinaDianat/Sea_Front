import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Wrench,
  Coffee,
  Tv,
  Sparkles,
  Smartphone,
  Star,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Zap,
  HelpCircle,
  Plus
} from 'lucide-react';
import { cmsApi, productApi, resolveImageUrl, handleImageError } from '../api';
import type { Banner, Category, Product, FAQItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import DynamicBanner from './DynamicBanner';

interface HomeViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number) => void;
}

export default function HomeView({ onNavigate, onAddToCart }: HomeViewProps) {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeFaq, setActiveFaq] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [b, c, p, f] = await Promise.all([
          cmsApi.getBanners(),
          cmsApi.getCategories(),
          productApi.getAll({ per_page: 6 }),
          cmsApi.getFAQs(),
        ]);
        setBanners(b);
        setCategories(c);
        setProducts(p.data);
        setFaqs(f);
      } catch (e) {
        console.error('Failed to load home data:', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Slide autoplay
  useEffect(() => {
    if (banners.length === 0) return;
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [banners]);

  const handleNextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % banners.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + banners.length) % banners.length);
  };

  const renderCategoryIcon = (iconName: string) => {
    // Map category names to icons since backend doesn't have an icon field
    switch (iconName.toLowerCase()) {
      case 'coffee': return <Coffee className="h-6 w-6" />;
      case 'tv': return <Tv className="h-6 w-6" />;
      case 'sparkles': return <Sparkles className="h-6 w-6" />;
      case 'smartphone': return <Smartphone className="h-6 w-6" />;
      default: return <Coffee className="h-6 w-6" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری صفحه اصلی...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-16 pb-16">

      {/* Slider Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-50 border border-slate-100 shadow-sm">
        {banners.length > 0 && (
          <div className="relative h-[480px] sm:h-[400px] w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 bg-gradient-to-l from-amber-500/10 to-orange-500/10 flex flex-col md:flex-row items-center justify-between p-6 sm:p-12 gap-8"
              >
                <div className="flex-1 flex flex-col items-start gap-4 text-right max-w-xl z-10">
                  {banners[currentSlide].status && (
                    <span className="rounded-full bg-orange-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm shadow-orange-600/10">
                      ویژه
                    </span>
                  )}
                  <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
                    {banners[currentSlide].title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <button
                      onClick={() => onNavigate(banners[currentSlide].link || 'shop')}
                      className="rounded-xl bg-slate-900 px-6 py-3.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10 cursor-pointer"
                    >
                      مشاهده
                    </button>
                    <button
                      onClick={() => onNavigate('shop')}
                      className="rounded-xl border border-slate-200 bg-white/60 backdrop-blur-sm px-6 py-3.5 text-xs font-bold text-slate-700 hover:bg-white transition-colors cursor-pointer"
                    >
                      بیشتر بدانید
                    </button>
                  </div>
                </div>

                <div className="flex-1 w-full h-44 sm:h-full relative overflow-hidden rounded-2xl border border-white/60 shadow-lg shrink-0">
                  <img
                    src={resolveImageUrl(banners[currentSlide].image)}
                    alt={banners[currentSlide].title}
                    className="h-full w-full object-cover object-center"
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/20 to-transparent" />
                </div>
              </motion.div>
            </AnimatePresence>

            <button
              onClick={handlePrevSlide}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-slate-100 bg-white/90 p-2.5 text-slate-700 hover:bg-white shadow-md z-10"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              onClick={handleNextSlide}
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full border border-slate-100 bg-white/90 p-2.5 text-slate-700 hover:bg-white shadow-md z-10"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${currentSlide === idx ? 'w-6 bg-orange-600' : 'w-2 bg-slate-300'
                    }`}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Categories Grid */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-extrabold text-slate-950">دسته بندی محصولات</h2>
            <p className="text-xs text-slate-500">کیفیت برتر، برندهای ممتاز جهانی با گارانتی معتبر شرکتی</p>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline"
          >
            مشاهده همه دسته بندی‌ها ←
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => onNavigate('shop')}
              className="group flex flex-col items-center justify-center p-6 rounded-2xl bg-white border border-slate-100 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-500/5 transition-all duration-300 cursor-pointer text-center"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 group-hover:bg-orange-500 group-hover:text-white transition-all duration-300">
                {renderCategoryIcon(cat.name.includes('آشپزخانه') ? 'Coffee' : cat.name.includes('صوتی') ? 'Tv' : cat.name.includes('نظافت') ? 'Sparkles' : 'Smartphone')}
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                {cat.name}
              </h3>
              <p className="mt-2 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                {cat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Repairs Promotion Banner */}
      <DynamicBanner
        position="bottom_banner"
        fallbackTitle="تعمیرات تخصصی لوازم خانگی و آشپزخانه در محل شما"
        fallbackDescription="نیازی به حمل و نقل فیزیکی دستگاه پرحجم خود ندارید! تکنسین‌های ارشد سنیار سرویس (SEA) با قطعات صددرصد اصلی و فابریک برند به منزل شما مراجعه کرده و عیب‌یابی را با ضمانت‌نامه کتبی معتبر انجام می‌دهند."
        fallbackButtonText="ثبت آنلاین درخواست تعمیرات فوری"
        onNavigate={onNavigate}
        targetView="repairs"
      />

      {/* Products Grid */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-extrabold text-slate-950">محصولات فروشگاه</h2>
            <p className="text-xs text-slate-500">کالاهای اصیل، لوازم برتر خانگی با تخفیف‌های طلایی شگفت‌انگیز</p>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline"
          >
            مشاهده کل ویترین فروشگاه ←
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const price = parseInt(product.final_price);
            const originalPrice = product.discount_price ? parseInt(product.price) : null;
            const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

            return (
              <div
                key={product.id}
                onClick={() => onNavigate('product-detail', product.id)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 cursor-pointer"
              >
                <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
                  {discountPercent > 0 && (
                    <span className="rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {discountPercent}٪-
                    </span>
                  )}
                  {product.stock === 0 && (
                    <span className="rounded-md bg-slate-400 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      ناموجود
                    </span>
                  )}
                </div>

                <div className="h-48 w-full overflow-hidden rounded-xl bg-slate-50 mb-4 relative">
                  <img
                    src={resolveImageUrl(product.primary_image)}
                    alt={product.name}
                    className="h-full w-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                  />
                </div>

                <span className="text-[10px] font-bold text-slate-400">{product.category?.name || ''}</span>
                <h3 className="mt-1 text-sm font-bold text-slate-900 line-clamp-2 h-10 group-hover:text-orange-600 transition-colors leading-relaxed">
                  {product.name}
                </h3>

                <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex flex-col">
                    {originalPrice ? (
                      <>
                        <span className="text-[11px] text-slate-400 line-through">
                          {originalPrice.toLocaleString('fa-IR')} ریال
                        </span>
                        <span className="text-sm font-extrabold text-orange-600">
                          {price.toLocaleString('fa-IR')} ریال
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-extrabold text-slate-800">
                        {price.toLocaleString('fa-IR')} ریال
                      </span>
                    )}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (product.stock > 0) onAddToCart(product.id);
                    }}
                    disabled={product.stock === 0}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 shadow-sm cursor-pointer ${product.stock === 0
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-slate-900 text-white hover:bg-orange-600 transition-colors'
                      }`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="flex flex-col gap-6">
        <div className="text-center sm:text-right flex flex-col gap-1">
          <h2 className="text-xl font-extrabold text-slate-950">چرا مشتریان SEA را انتخاب می‌کنند؟</h2>
          <p className="text-xs text-slate-500">تمایز ما در جزئیات، اصالت قطعات و احترام فراوان به وقت شماست</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-100 flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Star className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">مهندسین رسمی و تاییدصلاحیت‌شده</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              تکنسین‌های ما تنها تعمیرکاران عادی نیستند؛ بلکه مهندسین ارشدی هستند که تست‌های سخت مهارتی و گزینش‌های اخلاقی را با موفقیت پشت سر گذاشته‌اند.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-100 flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">سامانه هوشمند و مدرن تیکتینگ</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              از لحظه ثبت درخواست تعمیر یا ثبت فاکتور سفارش کالا، وضعیت به صورت پیامکی و تیکت آنلاین پشتیبانی ثانیه به ثانیه برای شما ارسال می‌شود.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-100 flex flex-col gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">سرویس VIP در سریع‌ترین زمان</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              ما ارزش زمان گرانبهای شما را می‌دانیم. هماهنگی‌ها، عیب‌یابی و تعمیر نهایی در سریع‌ترین زمان ممکن انجام شده و تحویل داده خواهد شد.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5.5 w-5.5 text-orange-600" />
            <h2 className="text-lg font-bold text-slate-950">سوالات متداول کاربران</h2>
          </div>

          <div className="flex flex-col gap-3 max-w-4xl">
            {faqs.map((faq) => {
              const isOpen = activeFaq === String(faq.id);
              return (
                <div
                  key={faq.id}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white transition-all duration-300"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : String(faq.id))}
                    className="flex w-full items-center justify-between p-5 text-right font-bold text-sm text-slate-800 hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.question}</span>
                    <span className={`text-orange-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                      ▼
                    </span>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <div className="border-t border-slate-50 p-5 text-xs text-slate-500 leading-relaxed bg-slate-50/50">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}

    </div>
  );
}
