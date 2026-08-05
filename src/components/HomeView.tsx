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
  Plus,
  ArrowLeft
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
    <div className="flex flex-col gap-20 pb-16">

      {/* Slider Hero Section - Modern Rounded Showcase */}
      {banners.length > 0 && (
        <section className="relative w-full px-1 sm:px-0">
          <div className="relative h-[200px] xs:h-[260px] sm:h-[400px] md:h-[520px] w-full overflow-hidden rounded-[28px] shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5">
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

                {banners[currentSlide].title && (
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.15 }}
                      className="max-w-2xl"
                    >
                    </motion.div>
                  </div>
                )}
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

                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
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

      {/* Categories Grid */}
      <section className="flex flex-col gap-7">
        <div className="flex items-end justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-orange-600 tracking-wide">دسته‌بندی‌ها</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">دسته بندی محصولات</h2>
            <p className="text-xs text-slate-500">کیفیت برتر، برندهای ممتاز جهانی با گارانتی معتبر شرکتی</p>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="hidden sm:flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors group shrink-0"
          >
            مشاهده همه
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              onClick={() => onNavigate('shop')}
              className="group relative flex flex-col items-center justify-center p-6 rounded-2xl bg-white border border-slate-100 hover:border-orange-200/80 hover:shadow-xl hover:shadow-orange-500/8 hover:-translate-y-1 transition-all duration-300 cursor-pointer text-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-orange-50/0 to-orange-50/0 group-hover:from-orange-50/40 group-hover:to-transparent transition-all duration-300" />
              <div className="relative mb-4 flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 text-orange-600 group-hover:from-orange-500 group-hover:to-orange-600 group-hover:text-white group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300 shadow-sm">
                {renderCategoryIcon(cat.name.includes('آشپزخانه') ? 'Coffee' : cat.name.includes('صوتی') ? 'Tv' : cat.name.includes('نظافت') ? 'Sparkles' : 'Smartphone')}
              </div>
              <h3 className="relative text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                {cat.name}
              </h3>
              <p className="relative mt-2 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                {cat.description}
              </p>
            </motion.div>
          ))}
        </div>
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

      {/* Products Grid */}
      <section className="flex flex-col gap-7">
        <div className="flex items-end justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-orange-600 tracking-wide">ویترین فروشگاه</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">محصولات فروشگاه</h2>
            <p className="text-xs text-slate-500">دستگاه و قطعات و برند های ممتاز جهانی</p>
          </div>
          <button
            onClick={() => onNavigate('shop')}
            className="hidden sm:flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors group shrink-0"
          >
            مشاهده کل ویترین
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product, idx) => {
            const price = parseInt(product.final_price);
            const originalPrice = product.discount_price ? parseInt(product.price) : null;
            const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

            return (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: (idx % 3) * 0.08 }}
                onClick={() => onNavigate('product-detail', product.id)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-2xl hover:shadow-slate-200/60 hover:-translate-y-1 hover:border-slate-200 transition-all duration-300 cursor-pointer"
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

                <div className="h-48 w-full overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/50 mb-4 relative">
                  <img
                    src={resolveImageUrl(product.primary_image)}
                    alt={product.name}
                    className="h-full w-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                  />
                </div>

                <span className="text-[10px] font-bold text-orange-500/80">{product.category?.name || ''}</span>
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
                    aria-label={`افزودن ${product.name} به سبد خرید`}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 shadow-sm cursor-pointer transition-all duration-200 ${product.stock === 0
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
      </section>

      {/* Why Choose Us */}
      <section className="flex flex-col gap-8">
        <div className="text-center flex flex-col items-center gap-2">
          <span className="text-[11px] font-bold text-orange-600 tracking-wide">چرا ما؟</span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">چرا مشتریان SEA را انتخاب می‌کنند؟</h2>
          <p className="text-xs text-slate-500 max-w-md">تمایز ما در جزئیات، اصالت قطعات و احترام فراوان به وقت شماست</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {whyChooseUs.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                className="relative p-7 rounded-2xl bg-white border border-slate-100 flex flex-col gap-3.5 hover:shadow-lg hover:shadow-slate-200/50 hover:border-slate-200 transition-all duration-300"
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
        <section className="flex flex-col gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <HelpCircle className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-950">سوالات متداول کاربران</h2>
          </div>

          <div className="flex flex-col gap-3 max-w-4xl">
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