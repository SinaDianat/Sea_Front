import React from 'react';
import { Phone, MapPin, Mail, Shield, ShieldCheck, Award, Heart } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: string) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const trustFeatures = [
    { icon: ShieldCheck, title: 'ارسال سریع و مطمئن', desc: 'ارسال سفارش‌ها در کوتاه‌ترین زمان با بسته‌بندی ایمن و قابل‌اعتماد.' },
    { icon: Award, title: 'تضمین اصالت قطعات', desc: 'استفاده از قطعات کاملاً اورجینال با ضمانت کیفیت، اصالت و عملکرد مطمئن.' },
    { icon: Phone, title: 'پشتیبانی ۲۴ ساعته', desc: 'پاسخگویی سریع و پشتیبانی شبانه‌روزی برای رفع مشکلات و ارائه راهکار.' },
    { icon: Shield, title: 'پرداخت امن و مطمئن', desc: 'تراکنش‌های مالی کاملاً امن با درگاه‌های معتبر و حفاظت از اطلاعات کاربران.' },
  ];

  const quickLinks = [
    { id: 'home', label: 'صفحه اصلی' },
    { id: 'shop', label: 'فروشگاه آنلاین کالا' },
    { id: 'repairs', label: 'ثبت درخواست تعمیر لوازم' },
    { id: 'account', label: 'پنل کاربری و تیکت‌ها' },
  ];

  return (
    <footer className="w-full bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300 border-t border-slate-800/60">

      {/* Trust features strip */}
      <div className="border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-6 text-center sm:text-right">
            {trustFeatures.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div key={idx} className="flex flex-col items-center sm:items-start gap-3 group w-full">
                  <div className="rounded-2xl bg-gradient-to-br from-orange-500/15 to-amber-500/5 p-3 text-orange-400 ring-1 ring-orange-500/10 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <Icon className="h-5.5 w-5.5" />
                  </div>
                  <h4 className="text-sm font-bold text-white">{feature.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-full sm:max-w-[220px]">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-11 md:grid-cols-4">

          {/* Brand */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-md shadow-orange-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="min-w-0 text-lg font-extrabold text-white tracking-tight">سانیار ارتباطات آرنا (SEA)</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              سنیار ارتباطات آرنا (SEA) پلتفرم تخصصی ارائه خدمات فروش لوازم الکترونیکی و ارتباطی است که با بهره‌گیری از کارشناسان مجرب، بهترین تجربه خرید را برای شما فراهم می‌آورد.
            </p>
          </div>

          {/* Quick links */}
          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white relative w-fit">
              دسترسی سریع
              <span className="absolute -bottom-1.5 right-0 h-0.5 w-6 rounded-full bg-orange-500" />
            </h4>
            <div className="flex flex-col gap-2.5 text-xs text-slate-400 mt-1">
              {quickLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => onNavigate(link.id)}
                  className="hover:text-orange-400 text-right transition-colors duration-200 w-fit"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>

          {/* Contact info */}
          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white relative w-fit">
              اطلاعات تماس
              <span className="absolute -bottom-1.5 right-0 h-0.5 w-6 rounded-full bg-orange-500" />
            </h4>
            <div className="flex flex-col gap-3.5 text-xs text-slate-400 mt-1">
              <div className="flex items-start gap-2.5">
                <div className="rounded-lg bg-slate-800/60 p-1.5 shrink-0">
                  <MapPin className="h-4 w-4 text-orange-400" />
                </div>
                <span className="leading-relaxed pt-1 min-w-0 flex-1">
                  شیراز, میدان ولیعصر, پل پیرنیا, روبروی درمانگاه نادر کاظمی, پاساژ سلمان, طبقه همکف واحد ۱۷
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-800/60 p-1.5 shrink-0">
                  <Phone className="h-4 w-4 text-orange-400" />
                </div>
                <span dir="ltr" className="text-right shrink-0">۰۹۱۷۸۴۸۱۷۳۸</span>
                <span className="min-w-0">(خط ویژه شبانه‌روزی)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-slate-800/60 p-1.5 shrink-0">
                  <Mail className="h-4 w-4 text-orange-400" />
                </div>
                <span dir="ltr" className="text-right min-w-0 break-all">info@seapos.ir</span>
              </div>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white relative w-fit">
              نمادهای اعتماد و مجوزها
              <span className="absolute -bottom-1.5 right-0 h-0.5 w-6 rounded-full bg-orange-500" />
            </h4>
            <div className="flex gap-3 mt-1">
              <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-slate-800/60 to-slate-900 p-3.5 border border-slate-800 h-24 w-24 text-center cursor-pointer transition-all duration-300 hover:scale-105 hover:border-amber-500/30">
                <span className="text-[10px] font-extrabold text-amber-500">نماد اعتماد</span>
                <span className="text-[9px] text-slate-500">الکترونیکی</span>
                <div className="mt-1.5 h-1.5 w-8 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
              </div>
              <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-slate-800/60 to-slate-900 p-3.5 border border-slate-800 h-24 w-24 text-center cursor-pointer transition-all duration-300 hover:scale-105 hover:border-blue-500/30">
                <span className="text-[10px] font-extrabold text-blue-400">ساماندهی</span>
                <span className="text-[9px] text-slate-500">پایگاه‌های دیجیتال</span>
                <div className="mt-1.5 h-1.5 w-8 rounded-full bg-gradient-to-r from-blue-500 to-sky-400" />
              </div>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="mt-14 border-t border-slate-800/60 pt-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="min-w-0 max-w-full">© {new Date().getFullYear()} سانیار ارتباطات آرنا (SEA). تمامی حقوق مادی و معنوی محفوظ است.</p>
          <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
            <span>طراحی شده توسط مهندس سینا دیانت</span>
            <Heart className="h-3 w-3 text-orange-500 fill-orange-500 shrink-0" />
          </div>
          <p dir="ltr" className="break-all">sina200_dianat@yahoo.com</p>
        </div>
      </div>
    </footer>
  );
}