import React, { useState, useEffect } from 'react';
import { ShieldCheck, Award, Users, CheckCircle2, Clock, Wrench, ChevronLeft, Sparkles } from 'lucide-react';
import { cmsApi } from '../api';

interface AboutViewProps {
  onNavigate: (view: string, id?: number | string) => void;
}

export default function AboutView({ onNavigate }: AboutViewProps) {
  const [backendPage, setBackendPage] = useState<{ title: string; content: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const page = await cmsApi.getPage('about-us');
        setBackendPage(page);
      } catch (e) {
        // Safe to ignore, fallback static content will render
        setBackendPage(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="relative h-14 w-14 mb-5">
          <div className="absolute inset-0 rounded-full border-4 border-orange-100" />
          <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
        </div>
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری درباره ما...</span>
      </div>
    );
  }

  // If backend CMS content exists, render it
  if (backendPage) {
    return (
      <div className="pb-16 text-right font-sans">
        <div className="mb-8 rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-8 relative overflow-hidden shadow-xl shadow-slate-900/10">
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
          <h1 className="relative text-xl sm:text-2xl font-black text-white">{backendPage.title}</h1>
          <p className="relative text-xs text-slate-400 mt-2">سانیار ارتباطات آرنا (SEA)</p>
        </div>
        <div className="rounded-[28px] border border-slate-100 bg-white p-6 sm:p-10 shadow-sm shadow-slate-100/50 leading-relaxed text-slate-700 text-sm font-medium">
          <div dangerouslySetInnerHTML={{ __html: backendPage.content }} />
        </div>
      </div>
    );
  }

  // Otherwise, render a premium fallback design
  return (
    <div className="pb-16 text-right font-sans flex flex-col gap-14">

      {/* Header Banner */}
      <div className="rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-12 relative overflow-hidden shadow-xl shadow-slate-900/10 flex flex-col gap-3">
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-10 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3.5 py-1 text-xs font-bold text-orange-300 border border-orange-500/20 w-max">
          <Sparkles className="h-3.5 w-3.5" />
          درباره ما
        </span>
        <h1 className="relative text-2xl sm:text-4xl font-black text-white mt-1 leading-snug">شرکت سانیار ارتباطات آرنا (SEA)</h1>
        <p className="relative text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          پلتفرم پیشرو و نوآور در ارائه خدمات تعمیرات تخصصی الکترونیکی، فروش هوشمند سخت‌افزار، و پشتیبانی برتر در سراسر کشور.
        </p>
      </div>

      {/* Main Content & Philosophy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        <div className="lg:col-span-2 rounded-[28px] border border-slate-100 bg-white p-6 sm:p-8 shadow-sm shadow-slate-100/50 flex flex-col gap-6">
          <h2 className="text-lg font-black text-slate-900 border-b border-slate-50 pb-3 relative w-fit">
            داستان شکل‌گیری و رسالت ما
            <span className="absolute -bottom-px right-0 h-0.5 w-10 rounded-full bg-orange-500" />
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-semibold">
            شرکت سانیار ارتباطات آرنا (با نام اختصاری SEA) با هدف ایجاد تحول در عرصه فروش کالا و خدمات پس از فروش لوازم الکترونیکی و تجهیزات مخابراتی تاسیس گردید. ما با اتکا بر دانش روزآمد متخصصین ارشد و تدارک زنجیره تامین مطمئن، فضایی ایده‌آل را برای دسترسی کاربران به باکیفیت‌ترین کالاهای بازار فراهم ساخته‌ایم.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-semibold">
            رسالت اصلی SEA، ارائه تجربه‌ای خوشایند، مطمئن و سریع در خرید لوازم هوشمند، به همراه گارانتی اصیل و خدمات تعمیرگاهی بی‌رقیب در محل است. ما معتقدیم که اعتماد مشتری بزرگترین سرمایه ماست و تمام توان خود را برای حفظ و ارتقای آن به کار می‌بندیم.
          </p>
        </div>

        <div className="rounded-[28px] border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 flex flex-col gap-6">
          <h3 className="text-sm font-bold text-slate-950 border-b border-slate-50 pb-2.5 relative w-fit">
            ارزش‌های کلیدی ما
            <span className="absolute -bottom-px right-0 h-0.5 w-8 rounded-full bg-orange-500" />
          </h3>
          <div className="flex flex-col gap-4">
            {[
              { icon: ShieldCheck, title: 'ضمانت اصالت و سلامت', desc: 'تضمین ۱۰۰ درصدی اصالت کالاها و قطعات یدکی اورجینال.' },
              { icon: Award, title: 'پشتیبانی متعهدانه', desc: 'پاسخگویی سریع تیکت‌های پشتیبانی در ۷ روز هفته.' },
              { icon: Clock, title: 'سرعت و دقت خدمات', desc: 'ارسال سریع سفارشات و عیب‌یابی در کوتاه‌ترین زمان در محل.' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex gap-3 items-start group">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 text-orange-600 ring-1 ring-orange-500/10 shrink-0 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-slate-800 block">{item.title}</span>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Stats Section */}
      <div className="rounded-[28px] bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-8 sm:p-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />
        {[
          { value: '۱۰K+', label: 'مشتری وفادار' },
          { value: '۱۵+', label: 'نمایندگی فعال' },
          { value: '۵۰+', label: 'تکنسین مجرب' },
          { value: '۹۹٪', label: 'رضایت مشتریان' },
        ].map((stat, idx) => (
          <div key={idx} className="relative flex flex-col gap-1.5">
            <span className="text-2xl sm:text-3xl font-black bg-gradient-to-l from-orange-400 to-amber-400 bg-clip-text text-transparent font-sans">
              {stat.value}
            </span>
            <span className="text-xs font-bold text-slate-400">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* CTA section */}
      <div className="rounded-[28px] bg-white border border-slate-100 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm shadow-slate-100/50">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900">به دنبال خدمات تعمیراتی یا کالای خاصی هستید؟</h3>
          <p className="text-xs text-slate-400 mt-1 font-medium">سفارش خود را به راحتی آنلاین ثبت کنید یا با پشتیبانی ما تماس بگیرید.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <button onClick={() => onNavigate('shop')} className="w-full sm:w-auto rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 px-5 py-3 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 transition-all cursor-pointer">
            فروشگاه کالا
          </button>
          <button onClick={() => onNavigate('repairs')} className="w-full sm:w-auto rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer">
            ثبت درخواست تعمیر
          </button>
        </div>
      </div>

    </div>
  );
}