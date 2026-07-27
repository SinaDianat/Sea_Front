import React from 'react';
import { Phone, MapPin, Mail, Shield, ShieldCheck, Award, Heart } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="w-full bg-slate-900 text-slate-300 border-t border-slate-800">

      <div className="border-b border-slate-800 bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:gap-x-8 text-center sm:text-right">
            <div className="flex flex-col items-center sm:items-start gap-2.5">
              <div className="rounded-xl bg-orange-500/10 p-3 text-orange-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-white">ضمانت رسمی کتبی</h4>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[220px]">
                ۱۲ ماه گارانتی قطعات و عیب‌یابی مجدد برای تمامی خدمات تعمیراتی انجام شده
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-start gap-2.5">
              <div className="rounded-xl bg-orange-500/10 p-3 text-orange-400">
                <Award className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-white">تضمین اصالت قطعات</h4>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[220px]">
                استفاده ۱۰۰٪ از قطعات فابریک برندهای بوش، دلونگی، ال‌جی و سامسونگ
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-start gap-2.5">
              <div className="rounded-xl bg-orange-500/10 p-3 text-orange-400">
                <Phone className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-white">پشتیبانی ۲۴ ساعته</h4>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[220px]">
                پاسخگویی و پیگیری شبانه‌روزی تیکت‌های پشتیبانی کاربران در تمام ایام هفته
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-start gap-2.5">
              <div className="rounded-xl bg-orange-500/10 p-3 text-orange-400">
                <Shield className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-white">پرداخت امن و مطمئن</h4>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[220px]">
                درگاه بانکی معتبر به همراه امکان تست ۷ روزه و تسویه کالا در محل شما
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-white">سنیار ارتباطات آرنا (SEA)</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              سنیار ارتباطات آرنا (SEA) پلتفرم تخصصی ارائه خدمات فروش لوازم الکترونیکی و ارتباطی است که با بهره‌گیری از کارشناسان مجرب، بهترین تجربه خرید را برای شما فراهم می‌آورد.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white">دسترسی سریع</h4>
            <div className="flex flex-col gap-2.5 text-xs text-slate-400">
              <button onClick={() => onNavigate('home')} className="hover:text-white text-right transition-colors">صفحه اصلی</button>
              <button onClick={() => onNavigate('shop')} className="hover:text-white text-right transition-colors">فروشگاه آنلاین کالا</button>
              <button onClick={() => onNavigate('repairs')} className="hover:text-white text-right transition-colors">ثبت درخواست تعمیر لوازم</button>
              <button onClick={() => onNavigate('account')} className="hover:text-white text-right transition-colors">پنل کاربری و تیکت‌ها</button>
              <button onClick={() => onNavigate('admin')} className="hover:text-white text-right transition-colors">داشبورد مدیریت سیستم</button>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white">اطلاعات تماس</h4>
            <div className="flex flex-col gap-3 text-xs text-slate-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-orange-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  تهران، خیابان ولیعصر، روبروی پارک ملت، کوچه آریا، پلاک ۱۲، واحد ۴
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4.5 w-4.5 text-orange-400 shrink-0" />
                <span>۰۲۱-۸۸۹۹۰۰۲۲ (خط ویژه شبانه‌روزی)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4.5 w-4.5 text-orange-400 shrink-0" />
                <span>support@sea-co.ir</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white">نمادهای اعتماد و مجوزها</h4>
            <div className="flex gap-3">
              <div className="flex flex-col items-center justify-center rounded-xl bg-slate-950 p-3.5 border border-slate-800 h-24 w-24 text-center cursor-pointer transition-transform hover:scale-105">
                <span className="text-[10px] font-extrabold text-amber-500 mb-1">نماد اعتماد</span>
                <span className="text-[9px] text-slate-500">الکترونیکی</span>
                <div className="mt-2 h-1.5 w-8 rounded-full bg-orange-500" />
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl bg-slate-950 p-3.5 border border-slate-800 h-24 w-24 text-center cursor-pointer transition-transform hover:scale-105">
                <span className="text-[10px] font-extrabold text-blue-400 mb-1">ساماندهی</span>
                <span className="text-[9px] text-slate-500">پایگاه‌های دیجیتال</span>
                <div className="mt-2 h-1.5 w-8 rounded-full bg-blue-500" />
              </div>
            </div>
          </div>

        </div>

        <div className="mt-12 border-t border-slate-800 pt-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} سنیار ارتباطات آرنا (SEA). تمامی حقوق مادی و معنوی محفوظ است.</p>
          <p className="flex items-center gap-1">
            طراحی شده با
            <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500" />
            توسط تیم مهندسی خلاق SEA
          </p>
        </div>
      </div>
    </footer>
  );
}
