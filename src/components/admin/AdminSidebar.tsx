import React from 'react';
import {
  Activity, ShoppingBag, Wrench, MessageSquare, ShieldCheck, Tag,
  FileText, HelpCircle, Image, Users, BarChart2, Smartphone, Settings, X
} from 'lucide-react';

export type AdminTab =
  | 'stats' | 'orders' | 'repairs' | 'tickets' | 'sms' | 'activations'
  | 'products' | 'categories' | 'pages' | 'banners' | 'settings' | 'users'
  | 'reports' | 'discounts' | 'faqs';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onClose?: () => void;
  isMobile?: boolean;
}

const tabs: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
  { key: 'stats', label: 'داشبورد', icon: <Activity className="h-4 w-4" /> },
  { key: 'products', label: 'محصولات', icon: <ShoppingBag className="h-4 w-4" /> },
  { key: 'categories', label: 'دسته‌بندی‌ها', icon: <Activity className="h-4 w-4" /> },
  { key: 'orders', label: 'سفارشات', icon: <ShoppingBag className="h-4 w-4" /> },
  { key: 'repairs', label: 'تعمیرات', icon: <Wrench className="h-4 w-4" /> },
  { key: 'tickets', label: 'تیکت‌ها', icon: <MessageSquare className="h-4 w-4" /> },
  { key: 'activations', label: 'گارانتی‌ها', icon: <ShieldCheck className="h-4 w-4" /> },
  { key: 'discounts', label: 'تخفیف‌ها', icon: <Tag className="h-4 w-4" /> },
  { key: 'pages', label: 'صفحات CMS', icon: <FileText className="h-4 w-4" /> },
  { key: 'faqs', label: 'سوالات متداول', icon: <HelpCircle className="h-4 w-4" /> },
  { key: 'banners', label: 'بنرها', icon: <Image className="h-4 w-4" /> },
  { key: 'users', label: 'کاربران', icon: <Users className="h-4 w-4" /> },
  { key: 'reports', label: 'گزارشات', icon: <BarChart2 className="h-4 w-4" /> },
  { key: 'sms', label: 'پیامک', icon: <Smartphone className="h-4 w-4" /> },
  { key: 'settings', label: 'تنظیمات', icon: <Settings className="h-4 w-4" /> },
];

export default function AdminSidebar({ activeTab, onTabChange, onClose, isMobile }: AdminSidebarProps) {
  return (
    <aside className={`${isMobile ? 'w-full' : 'w-56 shrink-0'} flex flex-col gap-0.5`}>
      {isMobile && onClose && (
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-xs font-bold text-slate-800">بخش‌های مدیریت</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className={`flex ${isMobile ? 'flex-row flex-wrap gap-1' : 'flex-col gap-0.5'}`}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { onTabChange(tab.key); onClose?.(); }}
            className={`text-right text-xs font-bold py-2.5 px-3 rounded-xl transition-all flex items-center gap-2.5 whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-purple-50 text-purple-700 shadow-sm border border-purple-100'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
            }`}
          >
            <span className="shrink-0">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

