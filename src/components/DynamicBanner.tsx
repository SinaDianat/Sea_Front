import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck, CheckCircle2, Zap } from 'lucide-react';
import { cmsApi, resolveImageUrl, handleImageError } from '../api';
import type { Banner } from '../types';

interface DynamicBannerProps {
  position: string;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackButtonText: string;
  onNavigate: (view: string, id?: number | string) => void;
  targetView: string;
}

export default function DynamicBanner({
  position,
  fallbackTitle,
  fallbackDescription,
  fallbackButtonText,
  onNavigate,
  targetView,
}: DynamicBannerProps) {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBanner = async () => {
      try {
        const banners = await cmsApi.getBanners();
        const activeBanner = banners.find(b => b.status && b.position === position);
        setBanner(activeBanner || null);
      } catch (e) {
        console.error('Failed to load dynamic banner:', e);
        setBanner(null);
      } finally {
        setLoading(false);
      }
    };
    loadBanner();
  }, [position]);

  if (loading) {
    return (
      <div className="w-full h-64 rounded-3xl bg-slate-50 border border-slate-100 flex items-center justify-center shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
          <span className="text-xs font-bold text-slate-400">در حال دریافت بنر...</span>
        </div>
      </div>
    );
  }

  // If a dynamic image-based banner exists, render it
  if (banner) {
    return (
      <section className="relative overflow-hidden rounded-3xl min-h-[280px] sm:h-[400px] w-full border border-slate-800 shadow-xl group">
        <img
          src={resolveImageUrl(banner.image)}
          alt={banner.title}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          referrerPolicy="no-referrer"
          onError={handleImageError}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-transparent flex flex-col justify-center items-start p-8 sm:p-12 gap-4 text-right z-10">
          <span className="rounded-full bg-orange-600/90 px-3.5 py-1 text-[10px] sm:text-xs font-bold text-white shadow-sm">
            ویژه
          </span>
          <h2 className="text-lg sm:text-3xl font-black text-white leading-tight max-w-lg mt-1">
            {banner.title}
          </h2>
          <button
            onClick={() => onNavigate(banner.link || targetView)}
            className="mt-4 flex min-h-[44px] items-center rounded-xl bg-orange-600 px-5 sm:px-6 py-3 sm:py-3.5 text-xs font-bold text-white hover:bg-orange-500 hover:shadow-lg hover:shadow-orange-500/20 transition-all cursor-pointer"
          >
            {fallbackButtonText}
          </button>
        </div>
      </section>
    );
  }

  // Fallback to static Repairs Promotion banner if no banner is defined
  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-8 sm:p-12 shadow-xl border border-slate-800">
      <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-orange-500 via-slate-900 to-slate-950 pointer-events-none" />
      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-10">
        <div className="flex-1 flex flex-col items-start gap-4 text-right">
          <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
            <Zap className="h-3.5 w-3.5" />
            خدمت متمایز و پرسرعت SEA
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            {fallbackTitle}
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-xl font-medium">
            {fallbackDescription}
          </p>

          <div className="grid grid-cols-1 xs:grid-cols-3 gap-4 w-full mt-2">
            <div className="flex items-start gap-2 text-xs font-semibold text-slate-200 leading-relaxed">
              <Clock className="h-4.5 w-4.5 text-amber-400 shrink-0 mt-0.5" />
              <span>عیب یابی در کمتر از ۱ ساعت</span>
            </div>
            <div className="flex items-start gap-2 text-xs font-semibold text-slate-200 leading-relaxed">
              <ShieldCheck className="h-4.5 w-4.5 text-amber-400 shrink-0 mt-0.5" />
              <span>تضمین بازگشت وجه در صورت بروز مشکل از تیم فنی ما</span>
            </div>
            <div className="flex items-start gap-2 text-xs font-semibold text-slate-200 leading-relaxed">
              <CheckCircle2 className="h-4.5 w-4.5 text-amber-400 shrink-0 mt-0.5" />
              <span>۳ روز محلت تست دستگاه پس از تعمیرات </span>
            </div>
          </div>

         
          <button
            onClick={() => onNavigate(targetView)}
            className="mt-6 rounded-xl bg-orange-600 px-6 py-4 text-xs font-bold text-white hover:bg-orange-500 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-200 cursor-pointer"
          >
            {fallbackButtonText}
          </button>
        </div>
      </div>
    </section>
  );
}
