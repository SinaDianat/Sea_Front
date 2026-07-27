import React, { useState, useEffect } from 'react';
import {
  User,
  ShoppingBag,
  Wrench,
  MessageSquare,
  Edit3,
  MapPin,
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Send,
  Plus,
  AlertCircle,
  ShieldCheck,
  Activity,
  Eye,
  X,
  Download,
  Image as ImageIcon,
  File as FileIcon,
} from 'lucide-react';
import { authApi, orderApi, repairApi, ticketApi, activationApi, notificationApi } from '../api';
import { resolveImageUrl, getApiErrorMessage } from '../api';
import type { UserProfile, Order, RepairRequest, SupportTicket, Activation, RepairStatus } from '../types';
import { DELIVERY_METHOD_LABELS } from '../types';

interface UserAccountViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  tabTrigger: number;
  onAuthChange: () => void;
}

export default function UserAccountView({ onNavigate, tabTrigger, onAuthChange }: UserAccountViewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'orders' | 'repairs' | 'tickets' | 'activations'>('profile');

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [authMobile, setAuthMobile] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [authStep, setAuthStep] = useState<'mobile' | 'code'>('mobile');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);

  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(null);
  const [showRepairModal, setShowRepairModal] = useState(false);
  const [repairDetailLoading, setRepairDetailLoading] = useState(false);

  const [loading, setLoading] = useState(true);

  const loadAllUserData = async () => {
    setLoading(true);
    try {
      const [p, ords, reps, tkts, acts] = await Promise.all([
        authApi.getProfile(),
        orderApi.getAll(),
        repairApi.getAll(),
        ticketApi.getAll(),
        activationApi.getAll(),
      ]);

      setProfile(p);
      setOrders(Array.isArray((ords as any).data) ? (ords as any).data : []);
      setRepairs(Array.isArray((reps as any).data) ? (reps as any).data : []);
      setTickets(Array.isArray((tkts as any).data) ? (tkts as any).data : []);
      setActivations(Array.isArray(acts) ? acts : []);

      if (!isEditingProfile) {
        setEditFirstName(p.first_name);
        setEditLastName(p.last_name);
        setEditEmail(p.email);
      }

      if (selectedTicket) {
        const fresh = (tkts as any).data?.find((t: SupportTicket) => t.id === selectedTicket.id);
        if (fresh) setSelectedTicket(fresh);
      }
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'برای مشاهده حساب کاربری ابتدا وارد شوید.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllUserData();
  }, [tabTrigger, activeSubTab]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setFormError(null);
      const updated = await authApi.updateProfile({
        first_name: editFirstName,
        last_name: editLastName,
        email: editEmail,
      });
      setProfile(updated);
      setIsEditingProfile(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'ذخیره پروفایل ناموفق بود.'));
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDescription.trim()) return;
    try {
      setFormError(null);
      const newTicket = await ticketApi.create({
        subject: ticketSubject,
        description: ticketDescription,
        priority: ticketPriority,
      });
      setTicketSubject('');
      setTicketDescription('');
      setIsCreatingTicket(false);
      await loadAllUserData();
      setSelectedTicket(newTicket);
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'ثبت تیکت ناموفق بود.'));
    }
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || !selectedTicket) return;
    setIsSendingMsg(true);
    try {
      await ticketApi.addMessage(selectedTicket.id, chatMessage);
      setChatMessage('');
      const updatedTicket = await ticketApi.getById(selectedTicket.id);
      setSelectedTicket(updatedTicket);
      const tkts = await ticketApi.getAll();
      setTickets(tkts.data);
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'ارسال پیام ناموفق بود.'));
    } finally {
      setIsSendingMsg(false);
    }
  };

  const REPAIR_STATUS_STYLES: Record<string, { bg: string; text: string; border: string }> = {
    submitted: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
    under_review: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    quoted: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    user_confirmed: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
    in_progress: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
    ready_for_delivery: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
    completed: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
    cancelled: { bg: 'bg-red-50', text: 'text-red-500', border: 'border-red-200' },
  };

  const REPAIR_STATUS_LABELS: Record<string, string> = {
    submitted: 'ثبت شده', under_review: 'در حال بررسی', quoted: 'قیمت اعلام شد',
    user_confirmed: 'تأیید کاربر', in_progress: 'در حال انجام', ready_for_delivery: 'آماده تحویل',
    completed: 'تکمیل شده', cancelled: 'لغو شده',
  };

  const REPAIR_TIMELINE: RepairStatus[] = ['submitted', 'under_review', 'quoted', 'user_confirmed', 'in_progress', 'ready_for_delivery', 'completed'];

  const formatRepairPrice = (price: string | null | undefined) => {
    if (!price || price === '0' || price === '0.00') return '—';
    return `${parseInt(price).toLocaleString('fa-IR')} ریال`;
  };

  const formatRepairDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('fa-IR', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const handleConfirmRepair = async (repairId: number) => {
    try {
      await repairApi.confirm(repairId);
      await loadAllUserData();
      setShowRepairModal(false);
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'خطا در تایید درخواست تعمیر.'));
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setFormError(null);
    try {
      await authApi.sendOtp(authMobile);
      setAuthStep('code');
      setAuthMessage('کد تایید ارسال شد.');
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'ارسال کد تایید ناموفق بود.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setFormError(null);
    try {
      await authApi.verifyOtp(authMobile, authCode);
      setAuthCode('');
      setAuthMessage(null);
      await loadAllUserData();
      onAuthChange();
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'کد تایید معتبر نیست.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await authApi.logout();
    setProfile(null);
    setOrders([]);
    setRepairs([]);
    setTickets([]);
    setActivations([]);
    setAuthStep('mobile');
    setFormError(null);
    onAuthChange();
    // Navigate to account view which will show the login form
    onNavigate('account');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال دریافت اطلاعات کاربری...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-100 bg-white p-6 text-right shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">ورود یا ثبت‌نام</h3>
            <p className="mt-1 text-[11px] font-medium text-slate-500">ورود با کد یکبار مصرف پیامکی</p>
          </div>
        </div>
        {formError && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-xs font-bold text-red-600">{formError}</div>}
        {authMessage && <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-bold text-emerald-700">{authMessage}</div>}
        {authStep === 'mobile' ? (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
            <label className="text-xs font-bold text-slate-700">شماره موبایل</label>
            <input
              value={authMobile}
              onChange={(e) => setAuthMobile(e.target.value)}
              placeholder="09123456789"
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-sm font-bold tracking-wider outline-none focus:border-orange-500"
              dir="ltr"
            />
            <button disabled={authLoading} className="rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-orange-600 disabled:bg-slate-300">
              {authLoading ? 'در حال ارسال...' : 'دریافت کد تایید'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
            <label className="text-xs font-bold text-slate-700">کد تایید</label>
            <input
              value={authCode}
              onChange={(e) => setAuthCode(e.target.value)}
              maxLength={6}
              placeholder="123456"
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-lg font-black tracking-[0.5em] outline-none focus:border-orange-500"
              dir="ltr"
            />
            <button disabled={authLoading} className="rounded-xl bg-orange-600 py-3 text-xs font-bold text-white hover:bg-orange-500 disabled:bg-slate-300">
              {authLoading ? 'در حال بررسی...' : 'ورود به حساب'}
            </button>
            <button type="button" onClick={() => setAuthStep('mobile')} className="text-xs font-bold text-slate-500">
              تغییر شماره موبایل
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="pb-16 animate-fade-in text-right">

      <div className="mb-8 rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-sm">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-orange-500 to-transparent pointer-events-none" />

        <div className="flex items-center gap-4">
          <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-orange-500 p-0.5 shrink-0 flex items-center justify-center bg-orange-100 text-orange-600 text-xl font-black">
            {profile.first_name?.[0] || profile.mobile?.[0]}
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black">{profile.first_name} {profile.last_name}</h1>
            <p className="text-xs text-slate-400 mt-1">{profile.mobile} • {profile.email}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md px-6 py-4 flex flex-col items-center sm:items-end gap-1.5 min-w-[180px]">
          <span className="text-[10px] text-slate-400 font-extrabold flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5" />
            وضعیت حساب
          </span>
          <span className="text-sm font-black text-amber-400">{profile.role_label}</span>
          <button onClick={handleLogout} className="mt-1 text-[10px] font-bold text-slate-300 hover:text-white">خروج از حساب</button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">

        <aside className="w-full md:w-60 rounded-2xl border border-slate-100 bg-white p-4 shrink-0 flex flex-col gap-1 shadow-sm">
          <button onClick={() => { setActiveSubTab('profile'); setSelectedTicket(null); }}
            className={`text-right text-xs font-bold py-3 px-4 rounded-xl transition-colors flex items-center gap-2.5 ${activeSubTab === 'profile' ? 'bg-orange-50 text-orange-600' : 'text-slate-600 hover:bg-slate-50'
              }`}>
            <User className="h-4.5 w-4.5" />
            <span>مشخصات پروفایل</span>
          </button>
          <button onClick={() => { setActiveSubTab('orders'); setSelectedTicket(null); }}
            className={`text-right text-xs font-bold py-3 px-4 rounded-xl transition-colors flex items-center gap-2.5 ${activeSubTab === 'orders' ? 'bg-orange-50 text-orange-600' : 'text-slate-600 hover:bg-slate-50'
              }`}>
            <ShoppingBag className="h-4.5 w-4.5" />
            <span>سفارشات</span>
            {orders.length > 0 && <span className="mr-auto rounded-full bg-orange-600 px-2 py-0.5 text-[9px] text-white font-extrabold">{orders.length}</span>}
          </button>
          <button onClick={() => { setActiveSubTab('repairs'); setSelectedTicket(null); }}
            className={`text-right text-xs font-bold py-3 px-4 rounded-xl transition-colors flex items-center gap-2.5 ${activeSubTab === 'repairs' ? 'bg-orange-50 text-orange-600' : 'text-slate-600 hover:bg-slate-50'
              }`}>
            <Wrench className="h-4.5 w-4.5" />
            <span>تعمیرات</span>
            {repairs.length > 0 && <span className="mr-auto rounded-full bg-orange-600 px-2 py-0.5 text-[9px] text-white font-extrabold">{repairs.length}</span>}
          </button>
          <button onClick={() => { setActiveSubTab('tickets'); setSelectedTicket(null); }}
            className={`text-right text-xs font-bold py-3 px-4 rounded-xl transition-colors flex items-center gap-2.5 ${activeSubTab === 'tickets' ? 'bg-orange-50 text-orange-600' : 'text-slate-600 hover:bg-slate-50'
              }`}>
            <MessageSquare className="h-4.5 w-4.5" />
            <span>تیکت‌ها</span>
            {tickets.length > 0 && <span className="mr-auto rounded-full bg-orange-600 px-2 py-0.5 text-[9px] text-white font-extrabold">{tickets.length}</span>}
          </button>
          <button onClick={() => { setActiveSubTab('activations'); setSelectedTicket(null); }}
            className={`text-right text-xs font-bold py-3 px-4 rounded-xl transition-colors flex items-center gap-2.5 ${activeSubTab === 'activations' ? 'bg-orange-50 text-orange-600' : 'text-slate-600 hover:bg-slate-50'
              }`}>
            <ShieldCheck className="h-4.5 w-4.5" />
            <span>گارانتی‌ها</span>
            {activations.length > 0 && <span className="mr-auto rounded-full bg-orange-600 px-2 py-0.5 text-[9px] text-white font-extrabold">{activations.length}</span>}
          </button>
        </aside>

        <div className="flex-1 rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 min-h-[400px] shadow-sm">

          {activeSubTab === 'profile' && (
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                <h2 className="text-sm font-extrabold text-slate-950">اطلاعات هویتی</h2>
                {!isEditingProfile && (
                  <button onClick={() => setIsEditingProfile(true)} className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer">
                    <Edit3 className="h-4 w-4" />
                    ویرایش
                  </button>
                )}
              </div>

              {saveSuccess && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-xs font-bold text-emerald-700">
                  تغییرات ذخیره شد.
                </div>
              )}
              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-100 p-4 text-xs font-bold text-red-600">
                  {formError}
                </div>
              )}

              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700">نام</label>
                      <input type="text" value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)}
                        className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700">نام خانوادگی</label>
                      <input type="text" value={editLastName} onChange={(e) => setEditLastName(e.target.value)}
                        className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700">ایمیل</label>
                    <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                      className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold" />
                  </div>
                  <div className="flex gap-3 mt-2">
                    <button type="button" onClick={() => setIsEditingProfile(false)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50">
                      انصراف
                    </button>
                    <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer">
                      ذخیره
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs mt-1">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-slate-400 font-bold">نام و نام خانوادگی</span>
                    <span className="text-slate-800 font-extrabold">{profile.first_name} {profile.last_name}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-slate-400 font-bold">تلفن همراه</span>
                    <span className="text-slate-800 font-extrabold">{profile.mobile}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-slate-400 font-bold">ایمیل</span>
                    <span className="text-slate-800 font-extrabold">{profile.email || 'ثبت نشده'}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-slate-400 font-bold">نقش کاربری</span>
                    <span className="text-slate-800 font-extrabold">{profile.role_label}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'orders' && (
            <div className="flex flex-col gap-6">
              <h2 className="text-sm font-extrabold text-slate-950 border-b border-slate-50 pb-3">سفارشات شما</h2>
              {orders.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">هیچ سفارشی ثبت نشده است.</div>
              ) : (
                <div className="flex flex-col gap-5">
                  {orders.map((order) => (
                    <div key={order.id} className="rounded-2xl border border-slate-100 p-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between border-b border-slate-50 pb-3 gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-800 bg-slate-50 px-2.5 py-1 rounded-lg">{order.order_number}</span>
                          <span className="text-[10px] text-slate-400 font-bold">{order.created_at}</span>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${order.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                          {order.status_label}
                        </span>
                      </div>

                      <div className="flex flex-col gap-3">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <span className="text-slate-600 font-medium">{item.product_name} (x{item.quantity})</span>
                            <span className="text-slate-800 font-bold">{parseInt(item.total_price).toLocaleString('fa-IR')} ریال</span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-slate-50 pt-3.5 flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-bold">مجموع:</span>
                        <span className="text-orange-600 font-black">{parseInt(order.total_amount).toLocaleString('fa-IR')} ریال</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'repairs' && (
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                <h2 className="text-sm font-extrabold text-slate-950">تعمیرات</h2>
                <button onClick={() => onNavigate('repairs')} className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer">
                  <Plus className="h-4 w-4" />
                  ثبت درخواست جدید
                </button>
              </div>

              {repairs.length === 0 ? (
                <div className="py-16 text-center">
                  <Wrench className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                  <span className="text-xs font-bold text-slate-500">هیچ درخواست تعمیری ثبت نشده است.</span>
                  <button onClick={() => onNavigate('repairs')} className="mt-3 block mx-auto text-xs font-bold text-orange-600 hover:text-orange-700">
                    ثبت اولین درخواست
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {repairs.map(req => {
                    const s = REPAIR_STATUS_STYLES[req.status] || REPAIR_STATUS_STYLES.submitted;
                    return (
                      <div key={req.id} className="rounded-2xl border border-slate-100 p-5 flex flex-col gap-3.5 hover:border-slate-200 transition-all">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-extrabold text-slate-800 bg-slate-50 px-2 py-0.5 rounded-md">#{req.id}</span>
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${s.bg} ${s.text} ${s.border}`}>
                              {req.status_label}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-bold">{formatRepairDate(req.created_at)}</span>
                        </div>

                        <div className="text-xs font-bold text-slate-700">{req.device_model}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{req.description}</div>

                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-50">
                          <span className="text-[10px] text-slate-500 font-medium bg-slate-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {DELIVERY_METHOD_LABELS[req.delivery_method]?.label || req.delivery_method}
                          </span>
                          {(req.estimated_cost || req.final_cost) && (
                            <>
                              {req.estimated_cost && (
                                <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-md">
                                  تخمینی: {formatRepairPrice(req.estimated_cost)}
                                </span>
                              )}
                              {req.final_cost && (
                                <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                                  نهایی: {formatRepairPrice(req.final_cost)}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        <button
                          onClick={async () => {
                            setSelectedRepair(req);
                            setShowRepairModal(true);
                            setRepairDetailLoading(true);
                            try {
                              const fresh = await repairApi.getById(req.id);
                              setSelectedRepair(fresh);
                            } catch {
                            } finally {
                              setRepairDetailLoading(false);
                            }
                          }}
                          className="self-start rounded-xl border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:border-orange-300 hover:text-orange-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" /> مشاهده جزئیات
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'tickets' && (
            <div className="flex flex-col gap-6">
              {!selectedTicket ? (
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                    <h2 className="text-sm font-extrabold text-slate-950">تیکت‌های پشتیبانی</h2>
                    {!isCreatingTicket && (
                      <button onClick={() => setIsCreatingTicket(true)} className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 cursor-pointer">
                        <Plus className="h-4 w-4" />
                        تیکت جدید
                      </button>
                    )}
                  </div>

                  {isCreatingTicket ? (
                    <form onSubmit={handleCreateTicket} className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-700">موضوع</label>
                        <input type="text" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)}
                          className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-700">شرح</label>
                        <textarea rows={4} value={ticketDescription} onChange={(e) => setTicketDescription(e.target.value)}
                          className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold leading-relaxed" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-700">اولویت</label>
                        <select value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value as any)}
                          className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-500 font-bold">
                          <option value="low">کم</option>
                          <option value="normal">متوسط</option>
                          <option value="high">بالا</option>
                          <option value="urgent">فوری</option>
                        </select>
                      </div>
                      <div className="flex gap-3 mt-1">
                        <button type="button" onClick={() => setIsCreatingTicket(false)} className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50">
                          انصراف
                        </button>
                        <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer">
                          ثبت تیکت
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {tickets.length === 0 ? (
                        <div className="py-12 text-center">
                          <MessageSquare className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                          <span className="text-xs font-bold text-slate-500">هیچ تیکتی ثبت نشده است.</span>
                        </div>
                      ) : tickets.map((tkt) => (
                        <div key={tkt.id} onClick={async () => {
                          setSelectedTicket(tkt);
                          try {
                            const fresh = await ticketApi.getById(tkt.id);
                            setSelectedTicket(fresh);
                          } catch {
                          }
                        }} className="rounded-xl border border-slate-100 p-4 hover:border-orange-200 hover:bg-orange-50/5 cursor-pointer flex items-center justify-between transition-all">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                              <MessageSquare className="h-5 w-5" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-slate-800 block">{tkt.subject}</span>
                              <span className="text-[10px] text-slate-400 font-semibold block mt-1">{tkt.priority_label || tkt.priority}</span>
                            </div>
                          </div>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                            tkt.status === 'answered' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                            tkt.status === 'waiting_for_user' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                            tkt.status === 'closed' ? 'bg-slate-50 text-slate-500 border-slate-200' :
                            'bg-orange-50 text-orange-600 border-orange-200'
                          }`}>
                            {tkt.status_label || tkt.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <button onClick={() => setSelectedTicket(null)} className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-orange-600 self-start transition-colors">
                    <ArrowLeft className="h-4 w-4" />
                    <span>بازگشت</span>
                  </button>

                  <div className="border-b border-slate-100 pb-3 mt-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs font-black text-slate-800">{selectedTicket.subject}</h3>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                        selectedTicket.status === 'answered' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                        selectedTicket.status === 'waiting_for_user' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                        selectedTicket.status === 'closed' ? 'bg-slate-50 text-slate-500 border-slate-200' :
                        'bg-orange-50 text-orange-600 border-orange-200'
                      }`}>
                        {selectedTicket.status_label || selectedTicket.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">{selectedTicket.priority_label || selectedTicket.priority}</p>
                  </div>

                  <div className="flex flex-col gap-5 max-h-[400px] overflow-y-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    {selectedTicket.messages.map((m) => {
                      const isCustomer = !m.is_admin;
                      const senderName = isCustomer
                        ? (selectedTicket.user ? `${selectedTicket.user.first_name} ${selectedTicket.user.last_name}` : 'شما')
                        : 'پشتیبان';
                      const senderRole = isCustomer ? 'کاربر' : 'ادمین';
                      const senderInitial = senderName.charAt(0);
                      return (
                        <div key={m.id} className={`flex flex-col max-w-[85%] ${isCustomer ? 'self-start' : 'self-end'}`}>
                          <div className={`flex items-center gap-2 mb-1.5 ${isCustomer ? 'flex-row' : 'flex-row-reverse'}`}>
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ring-2 ring-white ${
                              isCustomer ? 'bg-orange-100 text-orange-700' : 'bg-purple-100 text-purple-700'
                            }`}>
                              {senderInitial}
                            </div>
                            <div className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-slate-800">{senderName}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                  isCustomer ? 'bg-orange-100 text-orange-600' : 'bg-purple-100 text-purple-600'
                                }`}>{senderRole}</span>
                              </div>
                              <span className="text-[9px] text-slate-400 font-medium mt-0.5">{m.created_at}</span>
                            </div>
                          </div>
                          <div className={`p-3.5 rounded-2xl text-xs leading-relaxed font-medium ${
                            isCustomer
                              ? 'bg-orange-500 text-white rounded-br-md shadow-sm'
                              : 'bg-white text-slate-700 rounded-bl-md border border-slate-200 shadow-sm'
                          }`}>
                            <p className="whitespace-pre-wrap">{m.message}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSendChatMessage} className="flex gap-2.5 mt-2">
                    <input
                      id="chat-input"
                      type="text"
                      placeholder="پیام خود را بنویسید..."
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                    />
                    <button type="submit" disabled={isSendingMsg || !chatMessage.trim()}
                      className="rounded-xl bg-slate-900 px-5 py-3 text-white hover:bg-orange-600 disabled:bg-slate-300 transition-colors cursor-pointer flex items-center justify-center shrink-0">
                      <Send className="h-4.5 w-4.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {activeSubTab === 'activations' && (
            <div className="flex flex-col gap-6">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-50 pb-3">فعال‌سازی و گارانتی‌ها</h2>
              {activations.length === 0 ? (
                <div className="py-16 text-center">
                  <ShieldCheck className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                  <span className="text-xs font-bold text-slate-500">هیچ گارانتی فعالی ثبت نشده است.</span>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {activations.map((act) => (
                    <div key={act.id} className="rounded-2xl border border-slate-100 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-50/30">
                      <div className="flex items-center gap-3.5">
                        <div className={`p-3 rounded-xl ${act.status === 'approved' || act.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                          <Activity className="h-5 w-5" />
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-orange-600 block bg-orange-50/40 px-2 py-0.5 rounded-md w-max mb-1">{act.status_label}</span>
                          <h4 className="text-xs font-bold text-slate-800">محصول #{(act.product_id || '')}</h4>
                          <div className="flex items-center gap-4 text-[10px] text-slate-400 mt-1.5 font-semibold">
                            <span>وضعیت: {act.status_label}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                        {act.status === 'approved' || act.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            فعال
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                            <Clock className="h-3.5 w-3.5" />
                            {act.status_label}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {showRepairModal && selectedRepair && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm" onClick={() => setShowRepairModal(false)}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-sm font-black text-slate-900">جزئیات درخواست تعمیر #{selectedRepair.id}</h3>
                <p className="mt-1 text-[11px] text-slate-500">{selectedRepair.device_model}</p>
              </div>
              <button onClick={() => setShowRepairModal(false)} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="px-6 py-6 space-y-5">
              {repairDetailLoading && (
                <div className="flex items-center justify-center py-4">
                  <div className="h-5 w-5 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                  <span className="mr-2 text-[10px] font-bold text-slate-500">بروزرسانی اطلاعات...</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                {(() => {
                  const s = REPAIR_STATUS_STYLES[selectedRepair.status] || REPAIR_STATUS_STYLES.submitted;
                  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${s.bg} ${s.text} ${s.border}`}>{selectedRepair.status_label}</span>;
                })()}
                <span className="text-[10px] text-slate-400 font-bold">{formatRepairDate(selectedRepair.created_at)}</span>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {REPAIR_TIMELINE.map((status, idx) => {
                    const currentIdx = REPAIR_TIMELINE.indexOf(selectedRepair.status as RepairStatus);
                    const isCompleted = idx <= currentIdx && selectedRepair.status !== 'cancelled';
                    return (
                      <React.Fragment key={status}>
                        <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold whitespace-nowrap shrink-0 ${
                          isCompleted ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {isCompleted ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                          <span>{REPAIR_STATUS_LABELS[status]}</span>
                        </div>
                        {idx < REPAIR_TIMELINE.length - 1 && (
                          <div className={`h-px w-4 shrink-0 ${isCompleted ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 p-3.5 bg-slate-50/50">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">مدل دستگاه</span>
                  <p className="mt-1 text-xs font-bold text-slate-800">{selectedRepair.device_model}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3.5 bg-slate-50/50">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">سریال نامبر</span>
                  <p className="mt-1 text-xs font-bold text-slate-800">{selectedRepair.serial_number || '—'}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 p-3.5">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">شرح خرابی</span>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed font-medium">{selectedRepair.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 p-3.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> نحوه تحویل
                  </span>
                  <p className="mt-1 text-xs font-bold text-slate-800">
                    {DELIVERY_METHOD_LABELS[selectedRepair.delivery_method]?.label || selectedRepair.delivery_method}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">آدرس</span>
                  <p className="mt-1 text-xs text-slate-600 font-medium">{selectedRepair.delivery_address || '—'}</p>
                </div>
              </div>

              {selectedRepair.delivery_notes && (
                <div className="rounded-xl border border-slate-100 p-3.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">یادداشت تحویل</span>
                  <p className="mt-1 text-xs text-slate-600 font-medium">{selectedRepair.delivery_notes}</p>
                </div>
              )}

              {selectedRepair.attachments && selectedRepair.attachments.length > 0 && (
                <div className="rounded-xl border border-slate-100 p-3.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    فایل‌های پیوست ({selectedRepair.attachments.length})
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedRepair.attachments.map(att => {
                      const isImage = att.file_type?.startsWith('image/');
                      const fileUrl = resolveImageUrl(att.file_path);
                      return (
                        <a key={att.id} href={fileUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 transition-colors">
                          {isImage ? <ImageIcon className="h-3.5 w-3.5 text-blue-500" /> : <FileIcon className="h-3.5 w-3.5 text-orange-500" />}
                          <span>مشاهده فایل</span>
                          <Download className="h-3 w-3 text-slate-400" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-amber-100 p-3.5 bg-amber-50/30">
                  <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider">هزینه تخمینی</span>
                  <p className="mt-1 text-sm font-black text-amber-700">{formatRepairPrice(selectedRepair.estimated_cost)}</p>
                </div>
                <div className="rounded-xl border border-emerald-100 p-3.5 bg-emerald-50/30">
                  <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">هزینه نهایی</span>
                  <p className="mt-1 text-sm font-black text-emerald-700">{formatRepairPrice(selectedRepair.final_cost)}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 p-3.5 flex items-center justify-between">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">تایید کاربر</span>
                <span className={`text-xs font-bold ${selectedRepair.user_confirmed ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {selectedRepair.user_confirmed ? 'تایید شده' : 'در انتظار تایید'}
                </span>
              </div>

              {selectedRepair.status === 'quoted' && !selectedRepair.user_confirmed && (
                <button
                  onClick={() => handleConfirmRepair(selectedRepair.id)}
                  className="w-full rounded-xl bg-gradient-to-l from-emerald-600 to-emerald-500 py-3.5 text-xs font-bold text-white hover:from-emerald-500 hover:to-emerald-400 transition-all shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="h-4.5 w-4.5" />
                  تایید هزینه و شروع تعمیرات
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
