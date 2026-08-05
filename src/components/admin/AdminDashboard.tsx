import React from 'react';
import { TrendingUp, Wrench, MessageSquare, Users } from 'lucide-react';
import type { AdminDashboardStats } from '../../types';

interface AdminDashboardProps {
  data: AdminDashboardStats;
}

const COLOR_CLASSES: Record<string, { bg: string; text: string }> = {
  purple: { bg: 'bg-purple-50', text: 'text-purple-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-600' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600' },
};

export default function AdminDashboard({ data }: AdminDashboardProps) {
  const stats = data.stats;

  const cards = [
    {
      label: 'فروش امروز',
      value: `${parseFloat(stats.today_sales || '0').toLocaleString('fa-IR')} ریال`,
      change: `${stats.sales_change_percent || 0}٪`,
      icon: <TrendingUp className="h-5.5 w-5.5" />,
      color: 'purple',
    },
    {
      label: 'تعمیرات فعال',
      value: (stats.pending_repairs || 0).toLocaleString('fa-IR'),
      icon: <Wrench className="h-5.5 w-5.5" />,
      color: 'amber',
    },
    {
      label: 'تیکت‌های باز',
      value: (stats.pending_tickets || 0).toLocaleString('fa-IR'),
      icon: <MessageSquare className="h-5.5 w-5.5" />,
      color: 'blue',
    },
    {
      label: 'کاربران',
      value: (stats.total_users || 0).toLocaleString('fa-IR'),
      icon: <Users className="h-5.5 w-5.5" />,
      color: 'emerald',
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-100 bg-white p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 font-bold">{card.label}</span>
              <span className="text-lg font-black text-slate-900">{card.value}</span>
              {card.change && (
                <span className="text-[9px] text-emerald-600 font-extrabold">{card.change} رشد</span>
              )}
            </div>
            <div className={`h-10 w-10 rounded-xl ${COLOR_CLASSES[card.color]?.bg || 'bg-slate-50'} ${COLOR_CLASSES[card.color]?.text || 'text-slate-600'} flex items-center justify-center shrink-0`}>
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      {data.recent_orders && data.recent_orders.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">سفارشات اخیر</h3>

          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full min-w-[520px] text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold">
                  <th className="pb-3 text-right">شماره</th>
                  <th className="pb-3 text-right">گیرنده</th>
                  <th className="pb-3 text-center">مبلغ</th>
                  <th className="pb-3 text-center">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.slice(0, 5).map((order: any) => (
                  <tr key={order.id} className="border-b border-slate-50">
                    <td className="py-3 font-bold text-slate-800">{order.order_number}</td>
                    <td className="py-3 font-semibold text-slate-500">
                      {order.shipping?.first_name} {order.shipping?.last_name}
                    </td>
                    <td className="py-3 text-center font-extrabold text-orange-600">
                    {parseFloat(order.total_amount || '0').toLocaleString('fa-IR')}
                    </td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        order.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {order.status_label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {data.recent_orders.slice(0, 5).map((order: any) => (
              <div key={order.id} className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-xs text-slate-900">{order.order_number}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                    order.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {order.status_label}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    {order.shipping?.first_name} {order.shipping?.last_name}
                  </span>
                  <span className="text-xs font-extrabold text-orange-600">
                    {parseFloat(order.total_amount || '0').toLocaleString('fa-IR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Repairs */}
      {data.recent_repairs && data.recent_repairs.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">تعمیرات اخیر</h3>
          <div className="flex flex-col gap-3">
            {data.recent_repairs.slice(0, 5).map((repair: any) => (
              <div key={repair.id} className="flex items-center justify-between border-b border-slate-50 pb-2.5 last:border-0">
                <div>
                  <span className="text-xs font-bold text-slate-700">{repair.device_model}</span>
                  <span className="text-[10px] text-slate-400 mr-2">#{repair.id}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                  repair.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                }`}>
                  {repair.status_label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

