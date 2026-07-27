import React from 'react';
import { BarChart2 } from 'lucide-react';

interface AdminReportsProps {
  data: {
    dashboard: any;
    sales: any;
    repairs: any;
  } | null;
}

export default function AdminReports({ data }: AdminReportsProps) {
  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <p className="text-xs text-slate-500 font-bold text-center py-8">داده‌ای برای نمایش وجود ندارد.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <BarChart2 className="h-4.5 w-4.5 text-purple-600" /> گزارشات فروشگاه
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تعداد کل سفارشات</span>
            <span className="text-xl font-black text-slate-900">
              {(data.sales?.total_orders || 0).toLocaleString('fa-IR')}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <span className="text-[10px] text-slate-400 font-bold block mb-1">درآمد کل (ریال)</span>
            <span className="text-xl font-black text-orange-600">
              {parseInt(data.sales?.total_revenue || '0').toLocaleString('fa-IR')}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
            <span className="text-[10px] text-slate-400 font-bold block mb-1">تعمیرات ثبت‌شده</span>
            <span className="text-xl font-black text-slate-900">
              {(data.repairs?.total_repairs || 0).toLocaleString('fa-IR')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

