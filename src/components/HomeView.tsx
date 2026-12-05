import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Star,
  Clock,
  ShieldCheck,
  HelpCircle,
  Plus,
  ArrowLeft,
  Users,
  ExternalLink,
} from 'lucide-react';
import { cmsApi, productApi, resolveImageUrl, handleImageError } from '../api';
import type { Banner, Product, FAQItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import DynamicBanner from './DynamicBanner';

interface HomeViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number) => void;
}

// آدرس ثابت پنل نمایندگان
const AGENTS_PANEL_URL = 'https://arena-sea.ir';
const AGENTS_PANEL_LABEL = 'arena-sea.ir';

export default function HomeView({ onNavigate, onAddToCart }: HomeViewProps) {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeFaq, setActiveFaq] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const productsScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [b, p, f] = await Promise.all([
          cmsApi.getBanners(),
          productApi.getAll({ per_page: 12 }),
          cmsApi.getFAQs(),
        ]);
        setBanners(b);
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

  // اسکرول اسلایدر محصولات (سازگار با RTL و LTR)
  const scrollProducts = (direction: 'next' | 'prev') => {
    const el = productsScrollRef.current;
    if (!el) return;
    const isRtl = getComputedStyle(el).direction === 'rtl';
    const step = el.clientWidth * 0.85;
    // "بعدی" در RTL یعنی حرکت به سمت چپ
    const sign = (direction === 'next' ? 1 : -1) * (isRtl ? -1 : 1);
    el.scrollBy({ left: sign * step, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="relative h-14 w-14 mb-5">
          <div className="absolute inset-0 rounded-full border-4 border-orange-100" />
          <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
        </div>
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری صفحه اصلی...</span>
      </div>
    );
  }

  const whyChooseUs = [
    {
      icon: Star,
      color: 'amber',
      title: 'مهندسین رسمی و تاییدصلاحیت‌شده',
      desc: 'تکنسین‌های ما تنها تعمیرکاران عادی نیستند؛ بلکه مهندسین ارشدی هستند که تست‌های سخت مهارتی و گزینش‌های اخلاقی را با موفقیت پشت سر گذاشته‌اند.',
    },
    {
      icon: ShieldCheck,
      color: 'emerald',
      title: 'سامانه هوشمند و مدرن تیکتینگ',
      desc: 'از لحظه ثبت درخواست تعمیر یا ثبت فاکتور سفارش کالا، وضعیت به صورت پیامکی و تیکت آنلاین پشتیبانی ثانیه به ثانیه برای شما ارسال می‌شود.',
    },
    {
      icon: Clock,
      color: 'blue',
      title: 'سرویس VIP در سریع‌ترین زمان',
      desc: 'ما ارزش زمان گرانبهای شما را می‌دانیم. هماهنگی‌ها، عیب‌یابی و تعمیر نهایی در سریع‌ترین زمان ممکن انجام شده و تحویل داده خواهد شد.',
    },
  ];

  const colorMap: Record<string, string> = {
    amber: 'from-amber-500/15 to-amber-500/5 text-amber-600 ring-amber-500/10',
    emerald: 'from-emerald-500/15 to-emerald-500/5 text-emerald-600 ring-emerald-500/10',
    blue: 'from-blue-500/15 to-blue-500/5 text-blue-600 ring-blue-500/10',
  };

  return (
    <div className="flex flex-col gap-12 sm:gap-16 lg:gap-20 pb-12 sm:pb-16 w-full overflow-x-hidden">

      {/* Header */}
      <header className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-3 py-2.5 sm:px-5 sm:py-3 shadow-sm">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 min-w-0"
          aria-label="صفحه اصلی"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-sm font-extrabold text-white shadow-sm shadow-orange-500/30">
            SEA
          </span>
          <span className="hidden xs:block truncate text-sm font-extrabold text-slate-900">
            ثبت و انتقالی نمایندگان
          </span>
        </button>

        <a
          href={AGENTS_PANEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`ورود به پنل نمایندگان (${AGENTS_PANEL_LABEL})`}
          className="group flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-3 sm:px-4 py-2 text-white shadow-sm transition-all duration-200 hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/25"
        >
          <Users className="h-4 w-4 shrink-0" />
          <span className="flex flex-col items-start leading-tight">
            <span className="text-xs font-bold">
              <span className="sm:hidden">پنل نمایندگان</span>
              <span className="hidden sm:inline">ورود به پنل نمایندگان</span>
            </span>
            <span dir="ltr" className="hidden sm:block text-[10px] font-medium text-white/70">
              {AGENTS_PANEL_LABEL}
            </span>
          </span>
          <ExternalLink className="hidden sm:block h-3.5 w-3.5 shrink-0 text-white/70 transition-transform group-hover:-translate-y-0.5" />
        </a>
      </header>

      {/* Slider Hero Section */}
      {banners.length > 0 && (
        <section className="relative w-full">
          <div className="relative h-[200px] xs:h-[260px] sm:h-[400px] md:h-[520px] w-full overflow-hidden rounded-2xl sm:rounded-[28px] shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 cursor-pointer group"
                onClick={() => banners[currentSlide].link && onNavigate(banners[currentSlide].link)}
              >
                <img
                  src={resolveImageUrl(banners[currentSlide].image)}
                  alt={banners[currentSlide].title || 'بنر تبلیغاتی'}
                  className="h-full w-full object-cover object-center transition-transform duration-[6s] ease-out group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  onError={handleImageError}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
              </motion.div>
            </AnimatePresence>

            {banners.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); handlePrevSlide(); }}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md p-2.5 text-white hover:bg-white/20 shadow-lg z-10 transition-all duration-300 flex items-center justify-center min-w-[44px] min-h-[44px]"
                  aria-label="اسلاید قبلی"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleNextSlide(); }}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md p-2.5 text-white hover:bg-white/20 shadow-lg z-10 transition-all duration-300 flex items-center justify-center min-w-[44px] min-h-[44px]"
                  aria-label="اسلاید بعدی"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                  {banners.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={(e) => { e.stopPropagation(); setCurrentSlide(idx); }}
                      className="relative flex h-6 min-w-[24px] w-8 items-center justify-center rounded-full overflow-hidden"
                      aria-label={`اسلاید ${idx + 1}`}
                    >
                      <span className="relative h-1 w-8 rounded-full bg-white/25 overflow-hidden">
                        {currentSlide === idx && (
                          <motion.div
                            key={currentSlide}
                            initial={{ width: '0%' }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 7, ease: 'linear' }}
                            className="absolute inset-y-0 right-0 bg-orange-500 rounded-full"
                          />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Products Slider - دو ردیفه */}
      <section className="flex flex-col gap-6 sm:gap-7">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5 min-w-0">
            <span className="text-[11px] font-bold text-orange-600 tracking-wide">ویترین فروشگاه</span>
            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-950">محصولات فروشگاه</h2>
            <p className="text-xs text-slate-500">دستگاه و قطعات و برند های ممتاز جهانی</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigate('shop')}
              className="hidden sm:flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors group ml-2"
            >
              مشاهده کل ویترین
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            </button>
            <button
              onClick={() => scrollProducts('prev')}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-orange-300 hover:text-orange-600 transition-colors"
              aria-label="محصولات قبلی"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              onClick={() => scrollProducts('next')}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-orange-300 hover:text-orange-600 transition-colors"
              aria-label="محصولات بعدی"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={productsScrollRef}
          className="grid grid-rows-2 grid-flow-col auto-cols-[62%] xs:auto-cols-[46%] sm:auto-cols-[31%] lg:auto-cols-[23.5%] gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((product, idx) => {
            const price = parseInt(product.final_price);
            const originalPrice = product.discount_price ? parseInt(product.price) : null;
            const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(idx, 8) * 0.04 }}
                onClick={() => onNavigate('product-detail', product.id)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-3 snap-start hover:shadow-xl hover:shadow-slate-200/60 hover:border-slate-200 transition-shadow duration-300 cursor-pointer"
              >
                <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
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

                {/* تصویر کامل و fit (بدون برش) */}
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white border border-slate-50 mb-3 flex items-center justify-center p-2">
                  <img
                    src={resolveImageUrl(product.primary_image)}
                    alt={product.name}
                    className="max-h-full max-w-full h-full w-full object-contain object-center"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={handleImageError}
                  />
                </div>

                <span className="text-[10px] font-bold text-orange-500/80 truncate">{product.category?.name || ''}</span>
                <h3 className="mt-1 text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 h-9 sm:h-10 group-hover:text-orange-600 transition-colors leading-relaxed">
                  {product.name}
                </h3>

                <div className="mt-2 sm:mt-3 pt-3 border-t border-slate-50 flex items-center justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    {originalPrice ? (
                      <>
                        <span className="text-[10px] sm:text-[11px] text-slate-400 line-through truncate">
                          {originalPrice.toLocaleString('fa-IR')} ریال
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-orange-600 truncate">
                          {price.toLocaleString('fa-IR')} ریال
                        </span>
                      </>
                    ) : (
                      <span className="text-xs sm:text-sm font-extrabold text-slate-800 truncate">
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
                    aria-label={`افزودن ${product.name} به سبد خرید`}
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl shrink-0 shadow-sm cursor-pointer transition-all duration-200 ${
                      product.stock === 0
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-slate-900 text-white hover:bg-orange-600 hover:scale-110 hover:shadow-orange-500/30'
                    }`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* دکمه مشاهده همه برای موبایل */}
        <button
          onClick={() => onNavigate('shop')}
          className="sm:hidden flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-orange-200 bg-orange-50 text-xs font-bold text-orange-600 hover:bg-orange-100 transition-colors"
        >
          مشاهده کل ویترین
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Repairs Promotion Banner */}
      <DynamicBanner
        position="bottom_banner"
        fallbackTitle=" تعمیرات تخصصی دستگاه کارتخوان زیر نظر متخصصان مجرب با بیش از 10 سال سابقه کاری"
        fallbackDescription="راحت ترین و بهترین تجربه را با ما سپری کنید!"
        fallbackButtonText="ثبت آنلاین درخواست تعمیرات فوری"
        onNavigate={onNavigate}
        targetView="repairs"
      />

      {/* Why Choose Us */}
      <section className="flex flex-col gap-6 sm:gap-8">
        <div className="text-center flex flex-col items-center gap-2">
          <span className="text-[11px] font-bold text-orange-600 tracking-wide">چرا ما؟</span>
          <h2 className="text-lg sm:text-2xl font-extrabold text-slate-950">چرا مشتریان SEA را انتخاب می‌کنند؟</h2>
          <p className="text-xs text-slate-500 max-w-md">تمایز ما در جزئیات، اصالت قطعات و احترام فراوان به وقت شماست</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {whyChooseUs.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className="relative p-5 sm:p-7 rounded-2xl bg-white border border-slate-100 flex flex-col gap-3.5 hover:shadow-lg hover:shadow-slate-200/50 hover:border-slate-200 transition-all duration-300"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${colorMap[item.color]}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section className="flex flex-col gap-5 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <HelpCircle className="h-5 w-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-950">سوالات متداول کاربران</h2>
          </div>

          <div className="flex flex-col gap-3 w-full max-w-4xl">
            {faqs.map((faq) => {
              const isOpen = activeFaq === String(faq.id);
              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
                    isOpen ? 'border-orange-200/70 shadow-sm shadow-orange-500/5' : 'border-slate-100'
                  }`}
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : String(faq.id))}
                    className="flex w-full items-center justify-between gap-3 p-4 text-right font-bold text-sm text-slate-800 hover:bg-slate-50/70 transition-colors sm:p-5"
                  >
                    <span className={`min-w-0 break-words ${isOpen ? 'text-orange-600' : ''}`}>{faq.question}</span>
                    <span className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 ${
                      isOpen ? 'bg-orange-500 text-white rotate-180' : 'bg-slate-50 text-slate-400'
                    }`}>
                      <ChevronLeft className="h-4 w-4 -rotate-90" />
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
                        <div className="border-t border-slate-50 p-4 sm:p-5 text-xs text-slate-500 leading-relaxed bg-slate-50/50">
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