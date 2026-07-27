import React from 'react';
import { CheckCircle, ShoppingBag, Home } from 'lucide-react';

interface OrderSuccessViewProps {
  orderNumber?: string;
  totalAmount?: string;
  onNavigate?: (view: string, id?: number | string) => void;
}

export default function OrderSuccessView({ orderNumber, totalAmount, onNavigate }: OrderSuccessViewProps) {
  const navigate = (view: string) => {
    if (onNavigate) onNavigate(view);
  };

  return (
    <div className="mx-auto max-w-xl animate-fade-in">
      <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm flex flex-col items-center gap-6 text-center">

        {/* Success Animation */}
        <div className="relative">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 shadow-lg shadow-emerald-500/10">
            <CheckCircle className="h-10 w-10 text-emerald-500" />
          </div>
          <div className="absolute -inset-2 rounded-full border-2 border-emerald-100 animate-ping opacity-30" />
        </div>

        {/* Success Message */}
        <div className="flex flex-col gap-2">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            از انتخاب شما متشکریم
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed max-w-md whitespace-pre-line">
            سفارش شما با موفقیت ثبت شد.
            {'\n'}
            تیم ما در اسرع وقت با شما تماس خواهد گرفت.
          </p>
        </div>

        {/* Order Details */}
        <div className="w-full border border-slate-100 rounded-2xl p-5 bg-slate-50 text-right flex flex-col gap-3 text-xs">
          {orderNumber && (
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-slate-400 font-bold">شماره سفارش</span>
              <span className="text-slate-900 font-extrabold">{orderNumber}</span>
            </div>
          )}
          {totalAmount && (
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold">مبلغ نهایی</span>
              <span className="text-orange-600 font-extrabold">
                {parseInt(totalAmount).toLocaleString('fa-IR')} ریال
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
          <button
            onClick={() => navigate('account')}
            className="flex-1 rounded-xl bg-slate-900 py-3.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            مشاهده در پنل کاربری
          </button>
          <button
            onClick={() => navigate('shop')}
            className="flex-1 rounded-xl border border-slate-200 py-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Home className="h-4 w-4" />
            ادامه خرید
          </button>
        </div>
      </div>
    </div>
  );
}

