import React, { useState, useEffect } from 'react';
import {
  Activity, TrendingUp, Settings, X, LayoutDashboard, Menu
} from 'lucide-react';
import { adminApi, authApi, getApiErrorMessage } from '../api';
import type { UserProfile, Order, RepairRequest, SupportTicket, Activation, Product, Category, Banner, FAQItem } from '../types';
import { useNotification } from './NotificationProvider';
import AdminSidebar from './admin/AdminSidebar';
import AdminDashboard from './admin/AdminDashboard';
import AdminProducts from './admin/AdminProducts';
import AdminCategories from './admin/AdminCategories';
import AdminOrders from './admin/AdminOrders';
import AdminRepairs from './admin/AdminRepairs';
import AdminTickets from './admin/AdminTickets';
import AdminActivations from './admin/AdminActivations';
import AdminDiscounts from './admin/AdminDiscounts';
import AdminBanners from './admin/AdminBanners';
import AdminFAQs from './admin/AdminFAQs';
import AdminPages from './admin/AdminPages';
import AdminUsers from './admin/AdminUsers';
import AdminSettings from './admin/AdminSettings';
import AdminSMS from './admin/AdminSMS';
import AdminReports from './admin/AdminReports';
import type { AdminTab } from './admin/AdminSidebar';

interface AdminViewProps {
  onNavigate: (view: string, id?: number | string) => void;
}

export default function AdminView({ onNavigate }: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('stats');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Data states
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [pagesList, setPagesList] = useState<any[]>([]);
  const [bannersList, setBannersList] = useState<Banner[]>([]);
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({});
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [reportsData, setReportsData] = useState<any>(null);
  const [discountsList, setDiscountsList] = useState<any[]>([]);
  const [faqsList, setFaqsList] = useState<FAQItem[]>([]);

  const { addNotification } = useNotification();

  const handleError = (msg: string) => {
    setErrorMsg(msg);
    addNotification('error', msg);
  };

  const fetchProfile = async () => {
    try {
      const p = await authApi.getProfile();
      setProfile(p);
    } catch (e) {
      handleError(getApiErrorMessage(e, 'دسترسی مدیریت ندارید.'));
    } finally {
      setLoading(false);
    }
  };

  const loadTabContents = async () => {
    setTabLoading(true);
    setErrorMsg(null);
    try {
      switch (activeTab) {
        case 'stats':
          setDashboardData(await adminApi.getDashboard());
          break;
        case 'orders': {
          break;
        }
        case 'repairs': {
          const reps = await adminApi.getRepairs();
          setRepairs(Array.isArray((reps as any).data) ? (reps as any).data : []);
          break;
        }
        case 'tickets': {
          const tkts = await adminApi.getTickets();
          setTickets(Array.isArray((tkts as any).data) ? (tkts as any).data : []);
          break;
        }
        case 'activations': {
          const acts = await adminApi.getActivations();
          setActivations(acts.data);
          break;
        }
        case 'products': {
          const [prods, cats] = await Promise.all([
            adminApi.getProducts(),
            adminApi.getCategories()
          ]);
          setProductsList(prods.data);
          setCategoriesList(cats);
          break;
        }
        case 'categories':
          setCategoriesList(await adminApi.getCategories());
          break;
        case 'pages':
          setPagesList(await adminApi.getPages());
          break;
        case 'banners':
          setBannersList(await adminApi.getBanners());
          break;
        case 'settings':
          setSettingsMap(await adminApi.getSettings());
          break;
        case 'users':
          setUsersList(await adminApi.getUsers());
          break;
        case 'reports':
          setReportsData(await adminApi.getReports());
          break;
        case 'discounts':
          setDiscountsList(await adminApi.getDiscounts());
          break;
        case 'faqs':
          setFaqsList(await adminApi.getFaqs());
          break;
        case 'sms':
          // No data to preload for SMS
          break;
      }
    } catch (e) {
      console.error(e);
      handleError(getApiErrorMessage(e, 'خطا در بارگذاری اطلاعات'));
    } finally {
      setTabLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile && profile.role === 'admin') {
      loadTabContents();
    }
  }, [activeTab, profile]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="relative h-14 w-14 mb-5">
          <div className="absolute inset-0 rounded-full border-4 border-purple-100" />
          <div className="absolute inset-0 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" />
        </div>
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری داشبورد...</span>
      </div>
    );
  }

  if (!profile || profile.role !== 'admin' || errorMsg) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-100 bg-red-50 p-6 text-right">
        <h2 className="text-sm font-black text-red-700">دسترسی مدیریت</h2>
        <p className="mt-2 text-xs font-bold leading-relaxed text-red-600">
          {errorMsg || 'حساب کاربری شما دسترسی مدیریت ندارد.'}
        </p>
      </div>
    );
  }

  const renderTabContent = () => {
    if (tabLoading) {
      return (
        <div className="flex flex-col items-center justify-center p-24 text-center bg-white rounded-2xl border border-slate-100">
          <div className="relative h-11 w-11 mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-purple-100" />
            <div className="absolute inset-0 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" />
          </div>
          <span className="text-xs font-bold text-slate-500">در حال بارگذاری...</span>
        </div>
      );
    }

    switch (activeTab) {
      case 'stats':
        return dashboardData ? <AdminDashboard data={dashboardData} /> : null;
      case 'products':
        return <AdminProducts products={productsList} categories={categoriesList} onRefresh={loadTabContents} onError={handleError} />;
      case 'categories':
        return <AdminCategories categories={categoriesList} onRefresh={loadTabContents} onError={handleError} />;
      case 'orders':
        return <AdminOrders orders={orders} onRefresh={loadTabContents} onError={handleError} onNavigate={onNavigate} />;
      case 'repairs':
        return <AdminRepairs repairs={repairs} onRefresh={loadTabContents} onError={handleError} />;
      case 'tickets':
        return <AdminTickets tickets={tickets} onRefresh={loadTabContents} onError={handleError} />;
      case 'activations':
        return <AdminActivations activations={activations} onRefresh={loadTabContents} onError={handleError} />;
      case 'discounts':
        return <AdminDiscounts discounts={discountsList} onRefresh={loadTabContents} onError={handleError} />;
      case 'banners':
        return <AdminBanners banners={bannersList} onRefresh={loadTabContents} onError={handleError} />;
      case 'faqs':
        return <AdminFAQs faqs={faqsList} onRefresh={loadTabContents} onError={handleError} />;
      case 'pages':
        return <AdminPages pages={pagesList} onRefresh={loadTabContents} onError={handleError} />;
      case 'users':
        return <AdminUsers users={usersList} onRefresh={loadTabContents} onError={handleError} />;
      case 'settings':
        return <AdminSettings settings={settingsMap} onRefresh={loadTabContents} onError={handleError} />;
      case 'sms':
        return <AdminSMS onError={handleError} />;
      case 'reports':
        return <AdminReports data={reportsData} />;
      default:
        return null;
    }
  };

  return (
    <div className="pb-16 text-right font-sans">

      {/* Header Banner */}
      <div className="mb-8 rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-8 relative overflow-hidden shadow-xl shadow-slate-900/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-purple-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-48 h-48 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/10 px-3 py-1 text-[10px] font-bold text-purple-300 border border-purple-500/20">
            <LayoutDashboard className="h-3.5 w-3.5" />
            پنل مدیریت
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-3">داشبورد مدیریت فروشگاه</h1>
          <p className="text-xs text-slate-400 mt-1.5">مدیریت محصولات، سفارشات، تعمیرات و پشتیبانی</p>
        </div>
        <div className="relative z-10 flex items-center gap-3">
          <button
            onClick={() => setShowMobileMenu(true)}
            className="lg:hidden flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
          >
            <Menu className="h-3.5 w-3.5" />
            منوی بخش‌ها
          </button>
          <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-bold text-emerald-300">فعال</span>
          </div>
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        </div>

        {/* Mobile Sidebar Overlay */}
        {showMobileMenu && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowMobileMenu(false)} />
            <div className="relative w-[calc(100vw-2rem)] sm:w-72 max-w-full bg-white h-full p-6 shadow-2xl overflow-y-auto">
              <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} onClose={() => setShowMobileMenu(false)} isMobile />
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {errorMsg && (
            <div className="mb-6 rounded-xl bg-red-50 border border-red-100 p-4 text-xs font-bold text-red-600">
              {errorMsg}
            </div>
          )}
          {renderTabContent()}
        </div>
      </div>

    </div>
  );
}