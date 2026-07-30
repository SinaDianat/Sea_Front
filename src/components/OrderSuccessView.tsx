import React, { useEffect, useState } from 'react';
import { CheckCircle, ShoppingBag, Home, Package, Sparkles } from 'lucide-react';

interface OrderSuccessViewProps {
  orderNumber?: string;
  totalAmount?: string;
  onNavigate?: (view: string, id?: number | string) => void;
}

export default function OrderSuccessView({
  orderNumber,
  totalAmount,
  onNavigate,
}: OrderSuccessViewProps) {
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 80);
    return () => clearTimeout(timer);
  }, []);

  const navigate = (view: string) => {
    onNavigate?.(view);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-14">
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-xl shadow-slate-200/60 transition-all duration-500 ${
          showContent ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        {/* Top accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-l from-emerald-400 via-emerald-500 to-teal-500" />

        <div className="flex flex-col items-center gap-7 px-6 py-10 text-center sm:px-10 sm:py-12">
          {/* Success icon with soft rings */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-full bg-emerald-100/60 blur-xl" />
            <div className="absolute -inset-1 animate-ping rounded-full border-2 border-emerald-200 opacity-40" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-50 to-teal-50 shadow-lg shadow-emerald-500/15 ring-4 ring-white">
              <CheckCircle className="h-12 w-12 text-emerald-500" strokeWidth={1.75} />
            </div>
            <div className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            </div>
          </div>

          {/* Title & message */}
          <div className="flex flex-col gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-[1.7rem]">
              سفارش شما ثبت شد
            </h1>
            <p className="mx-auto max-w-sm text-sm leading-7 text-slate-500">
              از اعتماد شما سپاسگزاریم.
              <br />
              تیم ما در اسرع وقت برای هماهنگی ارسال با شما تماس می‌گیرد.
            </p>
          </div>

          {/* Order details card */}
          {(orderNumber || totalAmount) && (
            <div className="w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/80 text-right">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-white/60 px-5 py-3">
                <Package className="h-4 w-4 text-slate-400" />
                <span className="text-[11px] font-bold text-slate-500">جزئیات سفارش</span>
              </div>

              <div className="flex flex-col gap-0 px-5 py-1">
                {orderNumber && (
                  <div className="flex items-center justify-between border-b border-slate-100/80 py-3.5 last:border-0">
                    <span className="text-xs font-medium text-slate-400">شماره سفارش</span>
                    <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-black tracking-wide text-slate-900 shadow-sm ring-1 ring-slate-100">
                      {orderNumber}
                    </span>
                  </div>
                )}

                {totalAmount && (
                  <div className="flex items-center justify-between py-3.5">
                    <span className="text-xs font-medium text-slate-400">مبلغ نهایی</span>
                    <span className="text-base font-black text-orange-600">
                      {parseInt(totalAmount, 10).toLocaleString('fa-IR')}
                      <span className="mr-1 text-xs font-bold text-orange-400">ریال</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-1 flex w-full flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate('account')}
              className="group flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-900 py-4 text-xs font-bold text-white shadow-lg shadow-slate-900/10 transition-all hover:bg-slate-800 hover:shadow-xl active:scale-[0.98]"
            >
              <ShoppingBag className="h-4 w-4 transition-transform group-hover:scale-110" />
              مشاهده در پنل کاربری
            </button>

            <button
              onClick={() => navigate('shop')}
              className="group flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-4 text-xs font-bold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
            >
              <Home className="h-4 w-4 transition-transform group-hover:scale-110" />
              ادامه خرید
            </button>
          </div>
        </div>
      </div>

      {/* Subtle footer note */}
      <p className="mt-6 text-center text-[11px] text-slate-400">
        در صورت نیاز به پشتیبانی، از طریق پنل کاربری با ما در ارتباط باشید
      </p>
    </div>
  );
}