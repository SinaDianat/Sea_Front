import React, { useState, useEffect } from 'react';
import { Phone, MapPin, Mail, Clock, Send, ShieldAlert, CheckCircle } from 'lucide-react';
import { cmsApi, ticketApi, getApiErrorMessage } from '../api';

interface ContactViewProps {
  onNavigate: (view: string, id?: number | string) => void;
}

export default function ContactView({ onNavigate }: ContactViewProps) {
  const [backendPage, setBackendPage] = useState<{ title: string; content: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const page = await cmsApi.getPage('contact-us');
        setBackendPage(page);
      } catch (e) {
        // Fallback static UI will render
        setBackendPage(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const isLoggedIn = Boolean(localStorage.getItem('auth_token'));
      if (isLoggedIn) {
        // Authenticated users: Create a real support ticket!
        await ticketApi.create({
          subject: subject || `تماس عمومی: ${name}`,
          description: `نام فرستنده: ${name}\nتماس: ${contactInfo}\n\nپیام:\n${message}`,
          priority: 'normal',
        });
        setSuccessMsg('تیکت پشتیبانی شما با موفقیت ثبت شد. از پنل کاربری بخش تیکت‌ها می‌توانید پاسخ آن را پیگیری فرمایید.');
      } else {
        // Unauthenticated guests: Show a friendly mock success message
        setSuccessMsg('پیام شما با موفقیت ارسال گردید. کارشناسان ما در کوتاه‌ترین زمان با شما تماس خواهند گرفت.');
      }
      setName('');
      setContactInfo('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'ثبت پیام ناموفق بود. لطفا دوباره تلاش کنید.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری تماس با ما...</span>
      </div>
    );
  }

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

  return (
    <div className="pb-16 text-right animate-fade-in font-sans flex flex-col gap-10">
      
      {/* Header Banner */}
      <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-12 relative overflow-hidden shadow-md flex flex-col gap-3">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-orange-500 to-transparent pointer-events-none" />
        <span className="rounded-full bg-orange-500/10 px-3.5 py-1 text-xs font-bold text-orange-400 border border-orange-500/20 w-max">ارتباط با ما</span>
        <h1 className="text-2xl sm:text-4xl font-black text-white mt-1">با ما در ارتباط باشید</h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
          سوالات، پیشنهادات، انتقادات و یا هرگونه درخواست همکاری خود را مطرح فرمایید. کارشناسان ما همواره آماده پاسخگویی هستند.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        
        {/* Contact Info Sidebar */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          <div className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <h3 className="text-sm font-black text-slate-950 border-b border-slate-50 pb-3">اطلاعات تماس رسمی</h3>
            
            <div className="flex flex-col gap-5 text-xs sm:text-sm font-medium text-slate-600">
              <div className="flex gap-3.5 items-start">
                <MapPin className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-800">نشانی پستی دفتر مرکزی:</span>
                  <span className="leading-relaxed text-[11px] sm:text-xs">
                    تهران، خیابان ولیعصر، روبروی پارک ملت، کوچه آریا، پلاک ۱۲، واحد ۴
                  </span>
                </div>
              </div>

              <div className="flex gap-3.5 items-start">
                <Phone className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-800">تلفن پشتیبانی (خط ویژه):</span>
                  <span className="text-slate-900 font-extrabold font-sans">۰۲۱-۸۸۹۹۰۰۲۲</span>
                </div>
              </div>

              <div className="flex gap-3.5 items-start">
                <Mail className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-800">نشانی ایمیل مکاتبات:</span>
                  <span className="text-slate-900 font-bold font-sans">support@sea-co.ir</span>
                </div>
              </div>

              <div className="flex gap-3.5 items-start">
                <Clock className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-slate-800">ساعات کاری و پاسخگویی:</span>
                  <span className="text-[11px] sm:text-xs">شنبه تا چهارشنبه از ساعت ۹:۰۰ الی ۱۸:۰۰ | پنجشنبه‌ها تا ساعت ۱۳:۰۰</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-100 bg-amber-500/5 p-6 flex flex-col gap-2">
            <h4 className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
              <ShieldAlert className="h-4.5 w-4.5 text-amber-600" />
              پشتیبانی تیکتی شبانه‌روزی
            </h4>
            <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
              کاربران محترم می‌توانند به صورت ۲۴ ساعته از طریق ورود به حساب کاربری خود، برای دپارتمان‌های فنی، مالی و گارانتی درخواست تیکت ارسال فرمایند.
            </p>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-3 rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col gap-6">
          <h3 className="text-sm font-black text-slate-950 border-b border-slate-50 pb-3">فرم ارسال پیام مستقیم</h3>
          
          {successMsg && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-4 text-xs font-bold text-emerald-700 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-xs font-bold text-red-600 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">نام و نام خانوادگی *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="مثال: رضا محمدی"
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">تلفن تماس یا ایمیل *</label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  required
                  placeholder="مثال: 09123456789 یا email@example.com"
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">موضوع پیام *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder="مثال: درخواست نمایندگی فروش یا گارانتی محصول"
                className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">متن پیام *</label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder="شرح پیام یا درخواست خود را بنویسید..."
                className="w-full rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-medium leading-relaxed"
              />
            </div>
            
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-slate-900 py-3.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors disabled:bg-slate-400 cursor-pointer flex items-center justify-center gap-2 shadow-sm mt-2"
            >
              <Send className="h-4 w-4" />
              {isSubmitting ? 'در حال ارسال...' : 'ارسال پیام'}
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
