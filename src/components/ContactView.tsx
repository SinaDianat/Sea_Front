import React, { useState, useEffect } from 'react';
import { Phone, MapPin, Mail, Clock, ShieldAlert, MessageCircle, ArrowUpLeft } from 'lucide-react';
import { cmsApi } from '../api';

interface ContactViewProps {
  onNavigate: (view: string, id?: number | string) => void;
}

// Custom brand icons (lucide-react doesn't ship social/brand marks)
const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12.017 2C6.502 2 2.03 6.472 2.03 11.987c0 1.996.523 3.847 1.436 5.457L2 22l4.694-1.432a9.936 9.936 0 0 0 5.323 1.533c5.514 0 9.987-4.472 9.987-9.987C22.004 6.472 17.531 2 12.017 2zm0 18.164a8.15 8.15 0 0 1-4.156-1.14l-.298-.177-3.09.943.94-3.014-.194-.31a8.144 8.144 0 0 1-1.256-4.48c0-4.508 3.667-8.175 8.176-8.175 4.508 0 8.175 3.667 8.175 8.175 0 4.51-3.667 8.178-8.297 8.178z" />
  </svg>
);

const TelegramIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M21.94 3.36c-.31-.26-.79-.31-1.32-.13h-.01L2.68 9.9c-.64.25-1.05.6-1.08.99-.03.45.35.79.86.99l4.72 1.52 1.83 5.72c.14.42.36.72.75.72.24 0 .45-.11.66-.34l2.35-2.27 4.6 3.4c.28.21.53.31.75.31.24 0 .43-.1.56-.28.13-.17.22-.4.27-.68l3.35-15.53c.14-.66.03-1.14-.3-1.4z" />
  </svg>
);

const BaleIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12c0 4.418-4.03 8-9 8-1.06 0-2.077-.163-3.02-.463L3 21l1.606-4.286C3.594 15.478 3 13.805 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    <circle cx="8.5" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="12" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const RubikaIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <rect x="3" y="4" width="18" height="13" rx="4" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 20l3.2-3h1.6L16 20" />
  </svg>
);

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

const SOCIAL_LINKS = [
  {
    name: 'واتساپ',
    desc: 'گفتگوی سریع و ارسال تصویر',
    href: 'https://wa.me/message/ANXY3QCZ5RS6F1',
    Icon: WhatsAppIcon,
    color: 'from-emerald-400 to-emerald-600',
    ring: 'ring-emerald-500/15',
    text: 'text-emerald-600',
  },
  {
    name: 'اینستاگرام',
    desc: 'جدیدترین محصولات و آفرها',
    href: 'https://instagram.com/sea_arenaa',
    Icon: InstagramIcon,
    color: 'from-fuchsia-500 via-rose-500 to-amber-400',
    ring: 'ring-fuchsia-500/15',
    text: 'text-fuchsia-600',
  },
  {
    name: 'تلگرام',
    desc: 'کانال اطلاع‌رسانی و پشتیبانی',
    href: '#',
    Icon: TelegramIcon,
    color: 'from-sky-400 to-sky-600',
    ring: 'ring-sky-500/15',
    text: 'text-sky-600',
  },
  {
    name: 'بله',
    desc: 'پیام‌رسان داخلی پشتیبانی',
    href: 'https://web.bale.ai/sea-arena',
    Icon: BaleIcon,
    color: 'from-orange-400 to-orange-600',
    ring: 'ring-orange-500/15',
    text: 'text-orange-600',
  },
  {
    name: 'روبیکا',
    desc: 'محتوای ویدیویی و آموزشی',
    href: '#',
    Icon: RubikaIcon,
    color: 'from-violet-500 to-purple-600',
    ring: 'ring-violet-500/15',
    text: 'text-violet-600',
  },
];

export default function ContactView({ onNavigate }: ContactViewProps) {
  const [backendPage, setBackendPage] = useState<{ title: string; content: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const page = await cmsApi.getPage('contact-us');
        setBackendPage(page);
      } catch {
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
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری تماس با ما...</span>
      </div>
    );
  }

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

  return (
    <div className="pb-16 text-right font-sans flex flex-col gap-10">
      {/* Header Banner */}
      <div className="rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-12 relative overflow-hidden shadow-xl shadow-slate-900/10 flex flex-col gap-3">
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-10 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3.5 py-1 text-xs font-bold text-orange-300 border border-orange-500/20 w-max">
          <MessageCircle className="h-3.5 w-3.5" />
          ارتباط با ما
        </span>
        <h1 className="relative text-2xl sm:text-4xl font-black text-white mt-1">با ما در ارتباط باشید</h1>
        <p className="relative text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          از طریق شبکه‌های اجتماعی زیر همیشه در دسترس ما هستید؛ سوالات، سفارش‌ها و پیگیری‌های خود را از هر کدام که راحت‌ترید ارسال کنید.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Contact Info Sidebar */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="rounded-[28px] border border-slate-100 bg-white p-6 sm:p-8 shadow-sm shadow-slate-100/50 flex flex-col gap-6">
            <h3 className="text-sm font-black text-slate-950 border-b border-slate-50 pb-3 relative w-fit">
              اطلاعات تماس رسمی
              <span className="absolute -bottom-px right-0 h-0.5 w-9 rounded-full bg-orange-500" />
            </h3>

            <div className="flex flex-col gap-5 text-xs sm:text-sm font-medium text-slate-600">
              {[
                {
                  icon: MapPin,
                  label: 'نشانی پستی دفتر مرکزی:',
                  value: 'شیراز - میدان ولیعصر - پل پیرنیا - روبروی درمانگاه نادر کاظمی - مجتمع تجاری سلمان - طبقه همکف - واحد 17',
                  small: true,
                },
                {
                  icon: Phone,
                  label: 'تلفن پشتیبانی (خط ویژه):',
                  value: '09178481738',
                  bold: true,
                },
                {
                  icon: Mail,
                  label: 'نشانی ایمیل مکاتبات:',
                  value: 'info@seapos.ir',
                  bold: true,
                },
                {
                  icon: Clock,
                  label: 'ساعات کاری و پاسخگویی:',
                  value: 'شنبه تا پنجشنبه از ساعت 8:۰۰ الی ۱۸:۰۰ | پنجشنبه‌ها تا ساعت 16:۰۰',
                  small: true,
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="flex gap-3.5 items-start group">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 text-orange-600 ring-1 ring-orange-500/10 shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col gap-1 pt-0.5">
                      <span className="text-xs font-bold text-slate-800">{item.label}</span>
                      <span
                        className={`leading-relaxed ${
                          item.small
                            ? 'text-[11px] sm:text-xs'
                            : 'text-slate-900 font-extrabold font-sans'
                        }`}
                      >
                        {item.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[28px] border border-amber-100 bg-gradient-to-br from-amber-500/8 to-orange-500/5 p-6 flex flex-col gap-2">
            <h4 className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
              <ShieldAlert className="h-4.5 w-4.5 text-amber-600" />
              پشتیبانی تیکتی شبانه‌روزی
            </h4>
            <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
              کاربران محترم می‌توانند به صورت ۲۴ ساعته از طریق ورود به حساب کاربری خود، برای دپارتمان‌های فنی، مالی و گارانتی درخواست تیکت ارسال فرمایند.
            </p>
          </div>
        </div>

        {/* Social Links */}
        <div className="lg:col-span-3 rounded-[28px] border border-slate-100 bg-white p-6 sm:p-8 shadow-sm shadow-slate-100/50 flex flex-col gap-6">
          <div>
            <h3 className="text-sm font-black text-slate-950 border-b border-slate-50 pb-3 relative w-fit">
              ما را در شبکه‌های اجتماعی دنبال کنید
              <span className="absolute -bottom-px right-0 h-0.5 w-9 rounded-full bg-orange-500" />
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SOCIAL_LINKS.map((social) => {
              const { Icon } = social;
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-lg hover:shadow-slate-200/60 hover:-translate-y-0.5 hover:border-slate-200 transition-all duration-300"
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${social.color} text-white shadow-sm ring-1 ${social.ring} group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300`}
                  >
                    <Icon className="h-5.5 w-5.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold text-slate-900 block">{social.name}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                      {social.desc}
                    </span>
                  </div>
                  <ArrowUpLeft
                    className={`h-4 w-4 shrink-0 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 ${social.text}`}
                  />
                </a>
              );
            })}
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-center gap-3 mt-1">
            <div className="rounded-lg bg-white p-2 shadow-sm shrink-0">
              <MessageCircle className="h-4 w-4 text-slate-400" />
            </div>
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
              برای پیگیری رسمی سفارش‌ها و درخواست‌های تعمیر، از طریق پنل کاربری و بخش تیکت‌های پشتیبانی اقدام فرمایید.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}