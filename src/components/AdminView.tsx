import React, { useState, useEffect } from 'react';
import { 
  Activity, TrendingUp, Settings, X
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
          const ords = await adminApi.getOrders();
          setOrders(ords.data);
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
        <div className="h-12 w-12 rounded-full border-4 border-purple-500 border-t-transparent animate-spin mb-4" />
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
          <div className="h-10 w-10 rounded-full border-4 border-purple-500 border-t-transparent animate-spin mb-4" />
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
    <div className="pb-16 text-right animate-fade-in font-sans">
      
      {/* Header Banner */}
      <div className="mb-8 rounded-3xl bg-slate-900 text-white p-6 sm:p-8 relative overflow-hidden shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-purple-500 to-transparent pointer-events-none" />
        <div>
          <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-400 border border-purple-500/20">پنل مدیریت</span>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-2">داشبورد مدیریت فروشگاه</h1>
          <p className="text-xs text-slate-400 mt-1">مدیریت محصولات، سفارشات، تعمیرات و پشتیبانی</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMobileMenu(true)}
            className="lg:hidden rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
          >
            منوی بخش‌ها
          </button>
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
          <span className="text-xs font-bold text-slate-300">فعال</span>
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
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowMobileMenu(false)} />
            <div className="relative w-72 max-w-full bg-white h-full p-6 shadow-2xl overflow-y-auto">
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

