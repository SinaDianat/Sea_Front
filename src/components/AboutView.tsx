import React, { useState, useEffect } from 'react';
import { ShieldCheck, Award, Users, CheckCircle2, Clock, Wrench, ChevronLeft } from 'lucide-react';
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
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری درباره ما...</span>
      </div>
    );
  }

  // If backend CMS content exists, render it
  if (backendPage) {
    return (
      <div className="pb-16 text-right animate-fade-in font-sans">
        <div className="mb-8 rounded-3xl bg-slate-900 text-white p-6 sm:p-8 relative overflow-hidden shadow-sm">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-orange-500 to-transparent pointer-events-none" />
          <h1 className="text-xl sm:text-2xl font-black text-white">{backendPage.title}</h1>
          <p className="text-xs text-slate-400 mt-2">سنیار ارتباطات آرنا (SEA)</p>
        </div>
        <div className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-10 shadow-sm leading-relaxed text-slate-700 text-sm font-medium">
          <div dangerouslySetInnerHTML={{ __html: backendPage.content }} />
        </div>
      </div>
    );
  }

  // Otherwise, render a premium fallback design
  return (
    <div className="pb-16 text-right animate-fade-in font-sans flex flex-col gap-12">
      
      {/* Header Banner */}
      <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-12 relative overflow-hidden shadow-md flex flex-col gap-3">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-orange-500 to-transparent pointer-events-none" />
        <span className="rounded-full bg-orange-500/10 px-3.5 py-1 text-xs font-bold text-orange-400 border border-orange-500/20 w-max">درباره ما</span>
        <h1 className="text-2xl sm:text-4xl font-black text-white mt-1">شرکت سنیار ارتباطات آرنا (SEA)</h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          پلتفرم پیشرو و نوآور در ارائه خدمات تعمیرات تخصصی الکترونیکی، فروش هوشمند سخت‌افزار، و پشتیبانی برتر در سراسر کشور.
        </p>
      </div>

      {/* Main Content & Philosophy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        <div className="lg:col-span-2 rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col gap-6">
          <h2 className="text-lg font-black text-slate-900 border-b border-slate-50 pb-3">داستان شکل‌گیری و رسالت ما</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-semibold">
            شرکت سنیار ارتباطات آرنا (با نام اختصاری SEA) با هدف ایجاد تحول در عرصه فروش کالا و خدمات پس از فروش لوازم الکترونیکی و تجهیزات مخابراتی تاسیس گردید. ما با اتکا بر دانش روزآمد متخصصین ارشد و تدارک زنجیره تامین مطمئن، فضایی ایده‌آل را برای دسترسی کاربران به باکیفیت‌ترین کالاهای بازار فراهم ساخته‌ایم.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-semibold">
            رسالت اصلی SEA، ارائه تجربه‌ای خوشایند، مطمئن و سریع در خرید لوازم هوشمند، به همراه گارانتی اصیل و خدمات تعمیرگاهی بی‌رقیب در محل است. ما معتقدیم که اعتماد مشتری بزرگترین سرمایه ماست و تمام توان خود را برای حفظ و ارتقای آن به کار می‌بندیم.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm flex flex-col gap-6">
          <h3 className="text-sm font-bold text-slate-950 border-b border-slate-50 pb-2.5">ارزش‌های کلیدی ما</h3>
          <div className="flex flex-col gap-4">
            <div className="flex gap-3 items-start">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600 shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-800 block">ضمانت اصالت و سلامت</span>
                <p className="text-[10px] text-slate-400 mt-1">تضمین ۱۰۰ درصدی اصالت کالاها و قطعات یدکی اورجینال.</p>
              </div>
            </div>
            <div className="flex gap-3 items-start">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600 shrink-0">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-800 block">پشتیبانی متعهدانه</span>
                <p className="text-[10px] text-slate-400 mt-1">پاسخگویی سریع تیکت‌های پشتیبانی در ۷ روز هفته.</p>
              </div>
            </div>
            <div className="flex gap-3 items-start">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-800 block">سرعت و دقت خدمات</span>
                <p className="text-[10px] text-slate-400 mt-1">ارسال سریع سفارشات و عیب‌یابی در کوتاه‌ترین زمان در محل.</p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Stats Section */}
      <div className="rounded-3xl bg-slate-50 border border-slate-100 p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        <div className="flex flex-col gap-1">
          <span className="text-2xl sm:text-3xl font-black text-orange-600 font-sans">۱۰K+</span>
          <span className="text-xs font-bold text-slate-500">مشتری وفادار</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-2xl sm:text-3xl font-black text-orange-600 font-sans">۱۵+</span>
          <span className="text-xs font-bold text-slate-500">نمایندگی فعال</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-2xl sm:text-3xl font-black text-orange-600 font-sans">۵۰+</span>
          <span className="text-xs font-bold text-slate-500">تکنسین مجرب</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-2xl sm:text-3xl font-black text-orange-600 font-sans">۹۹٪</span>
          <span className="text-xs font-bold text-slate-500">رضایت مشتریان</span>
        </div>
      </div>

      {/* CTA section */}
      <div className="rounded-3xl bg-white border border-slate-100 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900">به دنبال خدمات تعمیراتی یا کالای خاصی هستید؟</h3>
          <p className="text-xs text-slate-400 mt-1 font-medium">سفارش خود را به راحتی آنلاین ثبت کنید یا با پشتیبانی ما تماس بگیرید.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => onNavigate('shop')} className="rounded-xl bg-slate-900 px-5 py-3 text-xs font-bold text-white hover:bg-orange-600 transition-all cursor-pointer">
            فروشگاه کالا
          </button>
          <button onClick={() => onNavigate('repairs')} className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer">
            ثبت درخواست تعمیر
          </button>
        </div>
      </div>

    </div>
  );
}
