import React, { useState, useEffect, useCallback } from 'react';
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
  ShieldCheck,
  Activity,
  Eye,
  X,
  Download,
  Image as ImageIcon,
  File as FileIcon,
  LogOut,
} from 'lucide-react';
import {
  authApi,
  orderApi,
  repairApi,
  ticketApi,
  activationApi,
  resolveImageUrl,
  getApiErrorMessage,
} from '../api';
import { useAuth } from '../contexts/AuthContext';
import type {
  UserProfile,
  Order,
  RepairRequest,
  SupportTicket,
  Activation,
  RepairStatus,
} from '../types';
import { DELIVERY_METHOD_LABELS } from '../types';
import {
  startOtpSession,
  getOtpSession,
  clearOtpSession,
  getOtpRemainingSeconds,
  isOtpSessionFor,
} from '../lib/otpSession';

/* ─── Types & constants ───────────────────────────────────────────────────── */

type SubTab = 'profile' | 'orders' | 'repairs' | 'tickets' | 'activations';
type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

interface UserAccountViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  tabTrigger: number;
  onAuthChange: () => void;
}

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
  submitted: 'ثبت شده',
  under_review: 'در حال بررسی',
  quoted: 'قیمت اعلام شد',
  user_confirmed: 'تأیید کاربر',
  in_progress: 'در حال انجام',
  ready_for_delivery: 'آماده تحویل',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
};

const REPAIR_TIMELINE: RepairStatus[] = [
  'submitted',
  'under_review',
  'quoted',
  'user_confirmed',
  'in_progress',
  'ready_for_delivery',
  'completed',
];

const TICKET_STATUS_STYLES: Record<string, string> = {
  answered: 'bg-blue-50 text-blue-600 border-blue-200',
  waiting_for_user: 'bg-amber-50 text-amber-600 border-amber-200',
  closed: 'bg-slate-50 text-slate-500 border-slate-200',
  default: 'bg-orange-50 text-orange-600 border-orange-200',
};

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function formatPrice(price: string | null | undefined) {
  if (!price || price === '0' || price === '0.00') return '—';
  return `${parseInt(price, 10).toLocaleString('fa-IR')} ریال`;
}

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function ticketStatusClass(status: string) {
  return TICKET_STATUS_STYLES[status] ?? TICKET_STATUS_STYLES.default;
}

/** Convert Persian/Arabic digits to Latin digits for consistent input handling. */
function normalizePersianDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

const inputClass =
  'rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs font-semibold outline-none transition-all focus:border-orange-500 focus:bg-white';

/* ─── Main component ──────────────────────────────────────────────────────── */

export default function UserAccountView({
  onNavigate,
  tabTrigger,
  onAuthChange,
}: UserAccountViewProps) {
  const { logout: authLogout } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('profile');
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Profile edit
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Auth
  const [authMobile, setAuthMobile] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [authStep, setAuthStep] = useState<'mobile' | 'code'>('mobile');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [otpRemaining, setOtpRemaining] = useState(0);

  // ─── OTP session restore + countdown ───────────────────────────
  // On mount, if a valid (non-expired) OTP session exists, jump straight
  // to the code-entry step and resume the countdown from the stored
  // `expiresAt` timestamp. Only the *request* is persisted (never the code).
  const restoreOtp = useCallback(() => {
    const session = getOtpSession();
    if (!session) {
      setAuthStep('mobile');
      setOtpRemaining(0);
      return;
    }
    // Prefill the phone so the user can see which number got the code.
    setAuthMobile(session.mobile);
    const remaining = getOtpRemainingSeconds();
    if (remaining > 0) {
      setAuthStep('code');
      setOtpRemaining(remaining);
      setAuthMessage('کد تایید قبلی هنوز معتبر است. آن را وارد کنید.');
    } else {
      // Expired → clear and require a fresh request.
      clearOtpSession();
      setAuthStep('mobile');
      setOtpRemaining(0);
      setAuthMessage(null);
    }
  }, []);

  useEffect(() => {
    restoreOtp();
  }, [restoreOtp]);

  // Tick the countdown once per second. When it hits zero, expire the
  // session and switch back to the mobile step so a new OTP must be requested.
  useEffect(() => {
    if (authStep !== 'code') return;
    const interval = setInterval(() => {
      const remaining = getOtpRemainingSeconds();
      if (remaining <= 0) {
        clearOtpSession();
        setOtpRemaining(0);
        setAuthStep('mobile');
        setAuthMessage('کد تایید منقضی شده است. لطفاً دوباره درخواست دهید.');
      } else {
        setOtpRemaining(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [authStep]);

  // Tickets
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketPriority, setTicketPriority] = useState<TicketPriority>('normal');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [isSendingMsg, setIsSendingMsg] = useState(false);

  // Repair modal
  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(null);
  const [showRepairModal, setShowRepairModal] = useState(false);
  const [repairDetailLoading, setRepairDetailLoading] = useState(false);

  /* ── Data loading ─────────────────────────────────────────────────────── */

  const loadAllUserData = useCallback(async () => {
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
        const fresh = (tkts as any).data?.find(
          (t: SupportTicket) => t.id === selectedTicket.id
        );
        if (fresh) setSelectedTicket(fresh);
      }
    } catch (e) {
      setFormError(
        getApiErrorMessage(e, 'برای مشاهده حساب کاربری ابتدا وارد شوید.')
      );
    } finally {
      setLoading(false);
    }
  }, [isEditingProfile, selectedTicket]);

  useEffect(() => {
    loadAllUserData();
  }, [tabTrigger, activeSubTab]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Handlers ─────────────────────────────────────────────────────────── */

  const switchTab = (tab: SubTab) => {
    setActiveSubTab(tab);
    setSelectedTicket(null);
    setIsCreatingTicket(false);
    setFormError(null);
  };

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
      const updated = await ticketApi.getById(selectedTicket.id);
      setSelectedTicket(updated);
      const tkts = await ticketApi.getAll();
      setTickets(tkts.data);
    } catch (e) {
      setFormError(getApiErrorMessage(e, 'ارسال پیام ناموفق بود.'));
    } finally {
      setIsSendingMsg(false);
    }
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

  const openRepairDetail = async (req: RepairRequest) => {
    setSelectedRepair(req);
    setShowRepairModal(true);
    setRepairDetailLoading(true);
    try {
      const fresh = await repairApi.getById(req.id);
      setSelectedRepair(fresh);
    } catch {
      /* keep existing data */
    } finally {
      setRepairDetailLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedMobile = normalizePersianDigits(authMobile).trim();

    // Prevent duplicate OTP requests while one is already loading.
    if (authLoading) return;

    // Guard: if there is already an active session for this number, don't
    // request a new OTP — just resume the code-entry step.
    if (isOtpSessionFor(normalizedMobile)) {
      setAuthStep('code');
      setOtpRemaining(getOtpRemainingSeconds());
      setAuthMessage('کد تایید قبلی هنوز معتبر است. آن را وارد کنید.');
      return;
    }

    setAuthStep('mobile');
    setAuthMobile(normalizedMobile);
    setAuthLoading(true);
    setFormError(null);
    try {
      await authApi.sendOtp(normalizedMobile);
      startOtpSession(normalizedMobile);
      setOtpRemaining(getOtpRemainingSeconds());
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
    const normalizedMobile = normalizePersianDigits(authMobile).trim();
    const normalizedCode = normalizePersianDigits(authCode).trim();
    setAuthLoading(true);
    setFormError(null);
    try {
      await authApi.verifyOtp(normalizedMobile, normalizedCode);
      setAuthCode('');
      setAuthMessage(null);
      // OTP used successfully — the temporary session is no longer needed.
      clearOtpSession();
      setOtpRemaining(0);
      await loadAllUserData();
      onAuthChange();
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'کد تایید معتبر نیست.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    clearOtpSession();
    await authLogout();
    onNavigate('home');
  };

  const handleChangePhone = () => {
    clearOtpSession();
    setOtpRemaining(0);
    setAuthStep('mobile');
    setAuthMessage(null);
  };

  /* ── Loading ──────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        <span className="text-xs font-bold text-slate-500">
          در حال دریافت اطلاعات کاربری...
        </span>
      </div>
    );
  }

  /* ── Auth gate ────────────────────────────────────────────────────────── */

  if (!profile) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-100 bg-white p-6 text-right shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">ورود یا ثبت‌نام</h3>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              ورود با کد یکبار مصرف پیامکی
            </p>
          </div>
        </div>

        {formError && <AlertBanner type="error" message={formError} />}
        {authMessage && <AlertBanner type="success" message={authMessage} />}

        {authStep === 'mobile' ? (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
            <label className="text-xs font-bold text-slate-700">شماره موبایل</label>
            <input
              value={authMobile}
              onChange={(e) => setAuthMobile(e.target.value)}
              placeholder="09123456789"
              dir="ltr"
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-sm font-bold tracking-wider outline-none focus:border-orange-500"
            />
            <button
              disabled={authLoading}
              className="rounded-xl bg-slate-900 py-3 text-xs font-bold text-white transition-colors hover:bg-orange-600 disabled:bg-slate-300"
            >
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
              dir="ltr"
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-lg font-black tracking-[0.5em] outline-none focus:border-orange-500"
            />
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>کد تایید به {authMobile} ارسال شده است</span>
              {otpRemaining > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-600">
                  <Clock className="h-3.5 w-3.5" />
                  {otpRemaining} ثانیه
                </span>
              )}
            </div>
            <button
              disabled={authLoading}
              className="rounded-xl bg-orange-600 py-3 text-xs font-bold text-white transition-colors hover:bg-orange-500 disabled:bg-slate-300"
            >
              {authLoading ? 'در حال بررسی...' : 'ورود به حساب'}
            </button>
            <button
              type="button"
              onClick={handleChangePhone}
              className="text-xs font-bold text-slate-500"
            >
              تغییر شماره موبایل
            </button>
          </form>
        )}
      </div>
    );
  }

  /* ── Main layout ──────────────────────────────────────────────────────── */

  return (
    <div className="animate-fade-in pb-16 text-right">
      {/* Header banner */}
      <div className="relative mb-8 flex flex-col items-center justify-between gap-6 overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-sm sm:flex-row sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-orange-500/20 to-transparent opacity-60" />

        <div className="relative flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-orange-500 bg-orange-100 p-0.5 text-xl font-black text-orange-600">
            {profile.first_name?.[0] || profile.mobile?.[0]}
          </div>
          <div>
            <h1 className="text-base font-black sm:text-lg">
              {profile.first_name} {profile.last_name}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {profile.mobile}
              {profile.email ? ` • ${profile.email}` : ''}
            </p>
          </div>
        </div>

        <div className="relative flex w-full sm:w-auto sm:min-w-[180px] flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 backdrop-blur-md sm:items-end">
          <span className="flex items-center gap-1 text-[10px] font-extrabold text-slate-400">
            <CreditCard className="h-3.5 w-3.5" />
            وضعیت حساب
          </span>
          <span className="text-sm font-black text-amber-400">{profile.role_label}</span>
          <button
            onClick={handleLogout}
            className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-300 transition-colors hover:text-white"
          >
            <LogOut className="h-3 w-3" />
            خروج از حساب
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-8 md:flex-row">
        {/* Sidebar */}
        <aside className="flex w-full shrink-0 flex-col gap-1 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:w-60">
          <NavItem
            active={activeSubTab === 'profile'}
            icon={<User className="h-4.5 w-4.5" />}
            label="مشخصات پروفایل"
            onClick={() => switchTab('profile')}
          />
          <NavItem
            active={activeSubTab === 'orders'}
            icon={<ShoppingBag className="h-4.5 w-4.5" />}
            label="سفارشات"
            badge={orders.length}
            onClick={() => switchTab('orders')}
          />
          <NavItem
            active={activeSubTab === 'repairs'}
            icon={<Wrench className="h-4.5 w-4.5" />}
            label="تعمیرات"
            badge={repairs.length}
            onClick={() => switchTab('repairs')}
          />
          <NavItem
            active={activeSubTab === 'tickets'}
            icon={<MessageSquare className="h-4.5 w-4.5" />}
            label="تیکت‌ها"
            badge={tickets.length}
            onClick={() => switchTab('tickets')}
          />
          <NavItem
            active={activeSubTab === 'activations'}
            icon={<ShieldCheck className="h-4.5 w-4.5" />}
            label="گارانتی‌ها"
            badge={activations.length}
            onClick={() => switchTab('activations')}
          />
        </aside>

        {/* Content panel */}
        <div className="min-h-[400px] flex-1 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          {formError && activeSubTab !== 'tickets' && (
            <div className="mb-4">
              <AlertBanner type="error" message={formError} />
            </div>
          )}

          {activeSubTab === 'profile' && (
            <ProfileTab
              profile={profile}
              isEditing={isEditingProfile}
              setIsEditing={setIsEditingProfile}
              editFirstName={editFirstName}
              setEditFirstName={setEditFirstName}
              editLastName={editLastName}
              setEditLastName={setEditLastName}
              editEmail={editEmail}
              setEditEmail={setEditEmail}
              saveSuccess={saveSuccess}
              formError={formError}
              onSave={handleSaveProfile}
            />
          )}

          {activeSubTab === 'orders' && <OrdersTab orders={orders} />}

          {activeSubTab === 'repairs' && (
            <RepairsTab
              repairs={repairs}
              onNavigate={onNavigate}
              onOpenDetail={openRepairDetail}
            />
          )}

          {activeSubTab === 'tickets' && (
            <TicketsTab
              tickets={tickets}
              selectedTicket={selectedTicket}
              setSelectedTicket={setSelectedTicket}
              isCreating={isCreatingTicket}
              setIsCreating={setIsCreatingTicket}
              ticketSubject={ticketSubject}
              setTicketSubject={setTicketSubject}
              ticketDescription={ticketDescription}
              setTicketDescription={setTicketDescription}
              ticketPriority={ticketPriority}
              setTicketPriority={setTicketPriority}
              chatMessage={chatMessage}
              setChatMessage={setChatMessage}
              isSendingMsg={isSendingMsg}
              formError={formError}
              onCreate={handleCreateTicket}
              onSendMessage={handleSendChatMessage}
            />
          )}

          {activeSubTab === 'activations' && (
            <ActivationsTab activations={activations} />
          )}
        </div>
      </div>

      {/* Repair detail modal */}
      {showRepairModal && selectedRepair && (
        <RepairModal
          repair={selectedRepair}
          loading={repairDetailLoading}
          onClose={() => setShowRepairModal(false)}
          onConfirm={handleConfirmRepair}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Sub-components
   ═══════════════════════════════════════════════════════════════════════════ */

function AlertBanner({ type, message }: { type: 'error' | 'success'; message: string }) {
  const styles =
    type === 'error'
      ? 'border-red-100 bg-red-50 text-red-600'
      : 'border-emerald-100 bg-emerald-50 text-emerald-700';
  return (
    <div className={`mb-4 rounded-xl border p-3 text-xs font-bold ${styles}`}>
      {message}
    </div>
  );
}

function NavItem({
  active,
  icon,
  label,
  badge,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-xl px-4 min-h-[44px] text-right text-xs font-bold transition-colors ${
        active
          ? 'bg-orange-50 text-orange-600'
          : 'text-slate-600 hover:bg-slate-50'
      }`}
    >
      {icon}
      <span>{label}</span>
      {badge != null && badge > 0 && (
        <span className="mr-auto rounded-full bg-orange-600 px-2 py-0.5 text-[9px] font-extrabold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

function EmptyState({
  icon,
  message,
  action,
}: {
  icon: React.ReactNode;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-16 text-center">
      <div className="mx-auto mb-3 text-slate-200">{icon}</div>
      <span className="text-xs font-bold text-slate-500">{message}</span>
      {action}
    </div>
  );
}

/* ── Profile ──────────────────────────────────────────────────────────────── */

function ProfileTab({
  profile,
  isEditing,
  setIsEditing,
  editFirstName,
  setEditFirstName,
  editLastName,
  setEditLastName,
  editEmail,
  setEditEmail,
  saveSuccess,
  formError,
  onSave,
}: {
  profile: UserProfile;
  isEditing: boolean;
  setIsEditing: (v: boolean) => void;
  editFirstName: string;
  setEditFirstName: (v: string) => void;
  editLastName: string;
  setEditLastName: (v: string) => void;
  editEmail: string;
  setEditEmail: (v: string) => void;
  saveSuccess: boolean;
  formError: string | null;
  onSave: (e: React.FormEvent) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
        <h2 className="text-sm font-extrabold text-slate-950">اطلاعات هویتی</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex cursor-pointer items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
          >
            <Edit3 className="h-4 w-4" />
            ویرایش
          </button>
        )}
      </div>

      {saveSuccess && <AlertBanner type="success" message="تغییرات ذخیره شد." />}
      {formError && <AlertBanner type="error" message={formError} />}

      {isEditing ? (
        <form onSubmit={onSave} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="نام">
              <input
                type="text"
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="نام خانوادگی">
              <input
                type="text"
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="ایمیل">
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="rounded-xl border border-slate-200 px-5 min-h-[44px] text-xs font-bold text-slate-500 hover:bg-slate-50"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-slate-900 px-5 min-h-[44px] text-xs font-bold text-white transition-colors hover:bg-orange-600"
            >
              ذخیره
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-1 grid grid-cols-1 gap-6 text-xs sm:grid-cols-2">
          <InfoCell label="نام و نام خانوادگی" value={`${profile.first_name} ${profile.last_name}`} />
          <InfoCell label="تلفن همراه" value={profile.mobile} />
          <InfoCell label="ایمیل" value={profile.email || 'ثبت نشده'} />
          <InfoCell label="نقش کاربری" value={profile.role_label} />
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-bold text-slate-400">{label}</span>
      <span className="font-extrabold text-slate-800">{value}</span>
    </div>
  );
}

/* ── Orders ───────────────────────────────────────────────────────────────── */

function OrdersTab({ orders }: { orders: Order[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="border-b border-slate-50 pb-3 text-sm font-extrabold text-slate-950">
        سفارشات شما
      </h2>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="mx-auto h-12 w-12" />}
          message="هیچ سفارشی ثبت نشده است."
        />
      ) : (
        <div className="flex flex-col gap-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-50 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-extrabold text-slate-800">
                    {order.order_number}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {order.created_at}
                  </span>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    order.status === 'completed'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {order.status_label}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 flex-1 font-medium text-slate-600 break-words">
                      {item.product_name} (×{item.quantity})
                    </span>
                    <span className="font-bold text-slate-800 shrink-0">
                      {parseInt(item.total_price, 10).toLocaleString('fa-IR')} ریال
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-slate-50 pt-3.5 text-xs">
                <span className="font-bold text-slate-400">مجموع:</span>
                <span className="font-black text-orange-600">
                  {parseInt(order.total_amount, 10).toLocaleString('fa-IR')} ریال
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Repairs ──────────────────────────────────────────────────────────────── */

function RepairsTab({
  repairs,
  onNavigate,
  onOpenDetail,
}: {
  repairs: RepairRequest[];
  onNavigate: (view: string) => void;
  onOpenDetail: (req: RepairRequest) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
        <h2 className="text-sm font-extrabold text-slate-950">تعمیرات</h2>
        <button
          onClick={() => onNavigate('repairs')}
          className="flex cursor-pointer items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
        >
          <Plus className="h-4 w-4" />
          ثبت درخواست جدید
        </button>
      </div>

      {repairs.length === 0 ? (
        <EmptyState
          icon={<Wrench className="mx-auto h-12 w-12" />}
          message="هیچ درخواست تعمیری ثبت نشده است."
          action={
            <button
              onClick={() => onNavigate('repairs')}
              className="mx-auto mt-3 block text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              ثبت اولین درخواست
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {repairs.map((req) => {
            const s = REPAIR_STATUS_STYLES[req.status] || REPAIR_STATUS_STYLES.submitted;
            return (
              <div
                key={req.id}
                className="flex flex-col gap-3.5 rounded-2xl border border-slate-100 p-5 transition-all hover:border-slate-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-slate-50 px-2 py-0.5 text-xs font-extrabold text-slate-800">
                      #{req.id}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold ${s.bg} ${s.text} ${s.border}`}
                    >
                      {req.status_label}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">
                    {formatDate(req.created_at)}
                  </span>
                </div>

                <div className="text-xs font-bold text-slate-700">{req.device_model}</div>
                <div className="line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                  {req.description}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-50 pt-2">
                  <span className="flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {DELIVERY_METHOD_LABELS[req.delivery_method]?.label ||
                      req.delivery_method}
                  </span>
                  {req.estimated_cost && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                      تخمینی: {formatPrice(req.estimated_cost)}
                    </span>
                  )}
                  {req.final_cost && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                      نهایی: {formatPrice(req.final_cost)}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => onOpenDetail(req)}
                  className="flex cursor-pointer items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 min-h-[44px] text-[10px] font-bold text-slate-600 transition-colors hover:border-orange-300 hover:text-orange-700"
                >
                  <Eye className="h-3.5 w-3.5" />
                  مشاهده جزئیات
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Tickets ──────────────────────────────────────────────────────────────── */

function TicketsTab({
  tickets,
  selectedTicket,
  setSelectedTicket,
  isCreating,
  setIsCreating,
  ticketSubject,
  setTicketSubject,
  ticketDescription,
  setTicketDescription,
  ticketPriority,
  setTicketPriority,
  chatMessage,
  setChatMessage,
  isSendingMsg,
  formError,
  onCreate,
  onSendMessage,
}: {
  tickets: SupportTicket[];
  selectedTicket: SupportTicket | null;
  setSelectedTicket: (t: SupportTicket | null) => void;
  isCreating: boolean;
  setIsCreating: (v: boolean) => void;
  ticketSubject: string;
  setTicketSubject: (v: string) => void;
  ticketDescription: string;
  setTicketDescription: (v: string) => void;
  ticketPriority: TicketPriority;
  setTicketPriority: (v: TicketPriority) => void;
  chatMessage: string;
  setChatMessage: (v: string) => void;
  isSendingMsg: boolean;
  formError: string | null;
  onCreate: (e: React.FormEvent) => void;
  onSendMessage: (e: React.FormEvent) => void;
}) {
  if (selectedTicket) {
    return (
      <TicketChat
        ticket={selectedTicket}
        chatMessage={chatMessage}
        setChatMessage={setChatMessage}
        isSendingMsg={isSendingMsg}
        onBack={() => setSelectedTicket(null)}
        onSend={onSendMessage}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-slate-50 pb-3">
        <h2 className="text-sm font-extrabold text-slate-950">تیکت‌های پشتیبانی</h2>
        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex cursor-pointer items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
          >
            <Plus className="h-4 w-4" />
            تیکت جدید
          </button>
        )}
      </div>

      {formError && <AlertBanner type="error" message={formError} />}

      {isCreating ? (
        <form onSubmit={onCreate} className="flex flex-col gap-4">
          <Field label="موضوع">
            <input
              type="text"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="شرح">
            <textarea
              rows={4}
              value={ticketDescription}
              onChange={(e) => setTicketDescription(e.target.value)}
              className={`${inputClass} leading-relaxed`}
            />
          </Field>
          <Field label="اولویت">
            <select
              value={ticketPriority}
              onChange={(e) => setTicketPriority(e.target.value as TicketPriority)}
              className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs font-bold outline-none focus:border-orange-500"
            >
              <option value="low">کم</option>
              <option value="normal">متوسط</option>
              <option value="high">بالا</option>
              <option value="urgent">فوری</option>
            </select>
          </Field>
          <div className="mt-1 flex gap-3">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="rounded-xl border border-slate-200 px-5 min-h-[44px] text-xs font-bold text-slate-500 hover:bg-slate-50"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-slate-900 px-5 min-h-[44px] text-xs font-bold text-white transition-colors hover:bg-orange-600"
            >
              ثبت تیکت
            </button>
          </div>
        </form>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="mx-auto h-12 w-12" />}
          message="هیچ تیکتی ثبت نشده است."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {tickets.map((tkt) => (
            <div
              key={tkt.id}
              onClick={async () => {
                setSelectedTicket(tkt);
                try {
                  const fresh = await ticketApi.getById(tkt.id);
                  setSelectedTicket(fresh);
                } catch {
                  /* keep list data */
                }
              }}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 p-4 transition-all hover:border-orange-200 hover:bg-orange-50/5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-800">
                    {tkt.subject}
                  </span>
                  <span className="mt-1 block text-[10px] font-semibold text-slate-400">
                    {tkt.priority_label || tkt.priority}
                  </span>
                </div>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${ticketStatusClass(tkt.status)}`}
              >
                {tkt.status_label || tkt.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TicketChat({
  ticket,
  chatMessage,
  setChatMessage,
  isSendingMsg,
  onBack,
  onSend,
}: {
  ticket: SupportTicket;
  chatMessage: string;
  setChatMessage: (v: string) => void;
  isSendingMsg: boolean;
  onBack: () => void;
  onSend: (e: React.FormEvent) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={onBack}
        className="flex items-center gap-1 self-start text-xs font-bold text-slate-500 transition-colors hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>بازگشت</span>
      </button>

      <div className="mt-2 border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-black text-slate-800">{ticket.subject}</h3>
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${ticketStatusClass(ticket.status)}`}
          >
            {ticket.status_label || ticket.status}
          </span>
        </div>
        <p className="mt-1 text-[10px] text-slate-400">
          {ticket.priority_label || ticket.priority}
        </p>
      </div>

      <div className="flex max-h-[400px] flex-col gap-5 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50 p-4">
        {ticket.messages.map((m) => {
          const isCustomer = !m.is_admin;
          const senderName = isCustomer
            ? ticket.user
              ? `${ticket.user.first_name} ${ticket.user.last_name}`
              : 'شما'
            : 'پشتیبان';
          const senderRole = isCustomer ? 'کاربر' : 'ادمین';

          return (
            <div
              key={m.id}
              className={`flex max-w-[85%] flex-col ${isCustomer ? 'self-start' : 'self-end'}`}
            >
              <div
                className={`mb-1.5 flex items-center gap-2 ${isCustomer ? 'flex-row' : 'flex-row-reverse'}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white ${
                    isCustomer
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-purple-100 text-purple-700'
                  }`}
                >
                  {senderName.charAt(0)}
                </div>
                <div className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-800">
                      {senderName}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        isCustomer
                          ? 'bg-orange-100 text-orange-600'
                          : 'bg-purple-100 text-purple-600'
                      }`}
                    >
                      {senderRole}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[9px] font-medium text-slate-400">
                    {m.created_at}
                  </span>
                </div>
              </div>
              <div
                className={`rounded-2xl p-3.5 text-xs font-medium leading-relaxed ${
                  isCustomer
                    ? 'rounded-br-md bg-orange-500 text-white shadow-sm'
                    : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.message}</p>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={onSend} className="mt-2 flex gap-2.5">
        <input
          type="text"
          placeholder="پیام خود را بنویسید..."
          value={chatMessage}
          onChange={(e) => setChatMessage(e.target.value)}
          className="flex-1 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs font-semibold outline-none transition-all focus:border-orange-500 focus:bg-white"
        />
        <button
          type="submit"
          disabled={isSendingMsg || !chatMessage.trim()}
          className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-white transition-colors hover:bg-orange-600 disabled:bg-slate-300"
        >
          <Send className="h-4.5 w-4.5" />
        </button>
      </form>
    </div>
  );
}

/* ── Activations ──────────────────────────────────────────────────────────── */

function ActivationsTab({ activations }: { activations: Activation[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="border-b border-slate-50 pb-3 text-sm font-bold text-slate-900">
        فعال‌سازی و گارانتی‌ها
      </h2>

      {activations.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="mx-auto h-12 w-12" />}
          message="هیچ گارانتی فعالی ثبت نشده است."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {activations.map((act) => {
            const isActive =
              act.status === 'approved' || act.status === 'completed';
            return (
              <div
                key={act.id}
                className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/30 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`rounded-xl p-3 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="mb-1 block w-max rounded-md bg-orange-50/40 px-2 py-0.5 text-[9px] font-bold text-orange-600">
                      {act.status_label}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800">
                      محصول #{act.product_id || ''}
                    </h4>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 self-end sm:self-auto">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[10px] font-extrabold text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      فعال
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[10px] font-extrabold text-amber-600">
                      <Clock className="h-3.5 w-3.5" />
                      {act.status_label}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Repair Modal ─────────────────────────────────────────────────────────── */

function RepairModal({
  repair,
  loading,
  onClose,
  onConfirm,
}: {
  repair: RepairRequest;
  loading: boolean;
  onClose: () => void;
  onConfirm: (id: number) => void;
}) {
  const s = REPAIR_STATUS_STYLES[repair.status] || REPAIR_STATUS_STYLES.submitted;
  const currentIdx = REPAIR_TIMELINE.indexOf(repair.status as RepairStatus);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900">
              جزئیات درخواست تعمیر #{repair.id}
            </h3>
            <p className="mt-1 truncate text-[11px] text-slate-500">{repair.device_model}</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 min-w-[44px] min-h-[44px]"
            aria-label="بستن"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-5 px-4 py-6 sm:px-6">
          {loading && (
            <div className="flex items-center justify-center py-4">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
              <span className="mr-2 text-[10px] font-bold text-slate-500">
                بروزرسانی اطلاعات...
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold ${s.bg} ${s.text} ${s.border}`}
            >
              {repair.status_label}
            </span>
            <span className="text-[10px] font-bold text-slate-400">
              {formatDate(repair.created_at)}
            </span>
          </div>

          {/* Timeline */}
          <div className="rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4">
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {REPAIR_TIMELINE.map((status, idx) => {
                const isCompleted =
                  idx <= currentIdx && repair.status !== 'cancelled';
                return (
                  <React.Fragment key={status}>
                    <div
                      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-bold ${
                        isCompleted
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      <span>{REPAIR_STATUS_LABELS[status]}</span>
                    </div>
                    {idx < REPAIR_TIMELINE.length - 1 && (
                      <div
                        className={`h-px w-4 shrink-0 ${isCompleted ? 'bg-emerald-300' : 'bg-slate-200'}`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Device info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailCard label="مدل دستگاه" value={repair.device_model} />
            <DetailCard label="سریال نامبر" value={repair.serial_number || '—'} />
          </div>

          <DetailCard label="شرح خرابی" value={repair.description} muted />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailCard
              label="نحوه تحویل"
              value={
                DELIVERY_METHOD_LABELS[repair.delivery_method]?.label ||
                repair.delivery_method
              }
              icon={<MapPin className="h-3 w-3" />}
            />
            <DetailCard label="آدرس" value={repair.delivery_address || '—'} muted />
          </div>

          {repair.delivery_notes && (
            <DetailCard label="یادداشت تحویل" value={repair.delivery_notes} muted />
          )}

          {/* Attachments */}
          {repair.attachments && repair.attachments.length > 0 && (
            <div className="rounded-xl border border-slate-100 p-3.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                فایل‌های پیوست ({repair.attachments.length})
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {repair.attachments.map((att) => {
                  const isImage = att.file_type?.startsWith('image/');
                  const fileUrl = resolveImageUrl(att.file_path);
                  return (
                    <a
                      key={att.id}
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100"
                    >
                      {isImage ? (
                        <ImageIcon className="h-3.5 w-3.5 text-blue-500" />
                      ) : (
                        <FileIcon className="h-3.5 w-3.5 text-orange-500" />
                      )}
                      <span>مشاهده فایل</span>
                      <Download className="h-3 w-3 text-slate-400" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Costs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-100 bg-amber-50/30 p-3.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600">
                هزینه تخمینی
              </span>
              <p className="mt-1 text-sm font-black text-amber-700">
                {formatPrice(repair.estimated_cost)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600">
                هزینه نهایی
              </span>
              <p className="mt-1 text-sm font-black text-emerald-700">
                {formatPrice(repair.final_cost)}
              </p>
            </div>
          </div>

          {/* Confirmation */}
          <div className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              تایید کاربر
            </span>
            <span
              className={`text-xs font-bold ${
                repair.user_confirmed ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {repair.user_confirmed ? 'تایید شده' : 'در انتظار تایید'}
            </span>
          </div>

          {repair.status === 'quoted' && !repair.user_confirmed && (
            <button
              onClick={() => onConfirm(repair.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-emerald-500 py-3.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/10 transition-all hover:from-emerald-500 hover:to-emerald-400"
            >
              <CheckCircle2 className="h-4.5 w-4.5" />
              تایید هزینه و شروع تعمیرات
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailCard({
  label,
  value,
  muted,
  icon,
}: {
  label: string;
  value: string;
  muted?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-100 p-3.5 ${
        muted ? '' : 'bg-slate-50/50'
      }`}
    >
      <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
        {icon}
        {label}
      </span>
      <p
        className={`mt-1 text-xs font-bold leading-relaxed ${
          muted ? 'font-medium text-slate-600' : 'text-slate-800'
        }`}
      >
        {value}
      </p>
    </div>
  );
}