import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search, Eye, ChevronLeft, ChevronRight, Package, User, MapPin, CreditCard,
  ShoppingBag, Clock, CheckCircle2, XCircle, AlertTriangle, TrendingUp,
  CalendarDays, Filter, RefreshCw, Phone, Mail, Hash, ExternalLink,
  ImageIcon, ChevronUp, ChevronDown,
} from 'lucide-react';
import { adminApi, getApiErrorMessage, resolveImageUrl, handleImageError } from '../../api';
import type { Order, OrderStatus } from '../../types';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface AdminOrdersProps {
  orders: Order[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
  onNavigate?: (view: string, id?: number | string) => void;
}

const PAGE_SIZE = 10;

// ─── Status helpers ──────────────────────────────────────────────
const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const STATUS_FLOW = [
  { key: 'pending_payment', label: 'در انتظار پرداخت' },
  { key: 'paid', label: 'پرداخت شده' },
  { key: 'processing', label: 'در حال پردازش' },
  { key: 'completed', label: 'تکمیل شده' },
];

const getStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    pending_payment: 'bg-amber-50 text-amber-700 border-amber-200',
    paid: 'bg-blue-50 text-blue-700 border-blue-200',
    processing: 'bg-purple-50 text-purple-700 border-purple-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
  };
  return styles[status] || 'bg-slate-50 text-slate-700 border-slate-200';
};

const getPaymentStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    cancelled: 'bg-slate-50 text-slate-700 border-slate-200',
  };
  return styles[status] || 'bg-slate-50 text-slate-700 border-slate-200';
};

// ─── Helpers ─────────────────────────────────────────────────────
const formatPrice = (value: string | number) => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return Number(num || 0).toLocaleString('fa-IR');
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fa-IR', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

const getInitials = (firstName?: string, lastName?: string) => {
  const f = (firstName || '')[0] || '?';
  const l = (lastName || '')[0] || '';
  return (f + l).toUpperCase();
};

const getAvatarColor = (id?: number) => {
  const colors = [
    'bg-purple-500', 'bg-blue-500', 'bg-emerald-500', 'bg-amber-500',
    'bg-pink-500', 'bg-indigo-500', 'bg-teal-500', 'bg-orange-500',
  ];
  return colors[(id || 0) % colors.length];
};

export default function AdminOrders({ orders, onRefresh, onError, onNavigate }: AdminOrdersProps) {
  // ─── State ─────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Server pagination
  const [serverPage, setServerPage] = useState(1);
  const [totalServerPages, setTotalServerPages] = useState(1);
  const [serverTotal, setServerTotal] = useState(0);
  const [serverOrders, setServerOrders] = useState<Order[]>([]);
  const [serverLoading, setServerLoading] = useState(false);

  // Stats
  const [orderStats, setOrderStats] = useState<{
    total_orders: number;
    pending_orders: number;
    processing_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    total_revenue: string;
    today_orders: number;
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // Detail modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Status update confirm modal
  const [confirmAction, setConfirmAction] = useState<{
    orderId: number;
    newStatus: string;
    label: string;
  } | null>(null);

  // Status updating loading
  const [updatingStatus, setUpdatingStatus] = useState<number | null>(null);

  // Store orders in a ref to avoid stale closure issues
  const ordersRef = useRef(orders);
  ordersRef.current = orders;

  // ─── Fetch orders ──────────────────────────────────────────────
  const fetchServerOrders = useCallback(async () => {
    setServerLoading(true);
    try {
      const params: Record<string, string | number> = {
        page: serverPage,
        per_page: PAGE_SIZE,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (paymentStatusFilter !== 'all') params.payment_status = paymentStatusFilter;
      if (paymentMethodFilter !== 'all') params.payment_method = paymentMethodFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const result = await adminApi.getOrders(params);
      setServerOrders(result.data);
      setTotalServerPages(result.last_page);
      setServerTotal(result.total);
    } catch (e) {
      // Fallback to client-side filtering using ref
      const localOrders = ordersRef.current;
      const filtered = localOrders.filter(order => {
        if (statusFilter !== 'all' && order.status !== statusFilter) return false;
        if (paymentStatusFilter !== 'all' && order.payment_status !== paymentStatusFilter) return false;
        if (paymentMethodFilter !== 'all' && order.payment_method !== paymentMethodFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const shippingName = `${order.shipping?.first_name || ''} ${order.shipping?.last_name || ''}`.toLowerCase();
          const orderNum = (order.order_number || '').toLowerCase();
          const mobile = (order.shipping?.phone || '').toLowerCase();
          if (!shippingName.includes(q) && !orderNum.includes(q) && !mobile.includes(q)) return false;
        }
        if (dateFrom && order.created_at && order.created_at.split(' ')[0] < dateFrom) return false;
        if (dateTo && order.created_at && order.created_at.split(' ')[0] > dateTo) return false;
        return true;
      });
      setServerOrders(filtered);
      setTotalServerPages(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
      setServerTotal(filtered.length);
    } finally {
      setServerLoading(false);
    }
  }, [serverPage, statusFilter, paymentStatusFilter, paymentMethodFilter, searchQuery, dateFrom, dateTo]);

  useEffect(() => {
    fetchServerOrders();
  }, [fetchServerOrders]);

  // ─── Fetch stats ───────────────────────────────────────────────
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const stats = await adminApi.getOrderStats();
        setOrderStats(stats);
      } catch {
        // Stats are optional; silently fail
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, []);

  // ─── Handlers ──────────────────────────────────────────────────
  const handleUpdateStatus = async (orderId: number, status: string) => {
    setUpdatingStatus(orderId);
    try {
      await adminApi.updateOrderStatus(orderId, status);
      setConfirmAction(null);
      // Refetch orders to get updated data
      await fetchServerOrders();
      // Refresh parent
      await onRefresh();
      // Update local selected order
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, status: status as OrderStatus } : null);
      }
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در به‌روزرسانی وضعیت'));
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openDetail = async (order: Order) => {
    // Fetch fresh order details from server for full data
    try {
      const freshOrder = await adminApi.getOrderById(order.id);
      setSelectedOrder(freshOrder);
    } catch {
      // Fallback to passed order data
      setSelectedOrder(order);
    }
    setDetailOpen(true);
  };

  const handleCustomerClick = (userId?: number) => {
    if (onNavigate && userId) {
      onNavigate('users', userId);
    }
  };

  // Reset page when filters change
  useEffect(() => {
    setServerPage(1);
  }, [statusFilter, paymentStatusFilter, paymentMethodFilter, searchQuery, dateFrom, dateTo]);

  // ─── Stats Cards ───────────────────────────────────────────────
  const statsCards = orderStats ? [
    {
      label: 'کل سفارشات',
      value: formatPrice(orderStats.total_orders),
      icon: <ShoppingBag className="h-4.5 w-4.5" />,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'در انتظار پرداخت',
      value: formatPrice(orderStats.pending_orders),
      icon: <Clock className="h-4.5 w-4.5" />,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'در حال پردازش',
      value: formatPrice(orderStats.processing_orders),
      icon: <Package className="h-4.5 w-4.5" />,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'تکمیل شده',
      value: formatPrice(orderStats.completed_orders),
      icon: <CheckCircle2 className="h-4.5 w-4.5" />,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'لغو شده',
      value: formatPrice(orderStats.cancelled_orders),
      icon: <XCircle className="h-4.5 w-4.5" />,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'سفارشات امروز',
      value: formatPrice(orderStats.today_orders),
      icon: <CalendarDays className="h-4.5 w-4.5" />,
      color: 'bg-cyan-50 text-cyan-600',
    },
    {
      label: 'درآمد کل',
      value: `${formatPrice(orderStats.total_revenue)} ریال`,
      icon: <TrendingUp className="h-4.5 w-4.5" />,
      color: 'bg-orange-50 text-orange-600',
    },
  ] : [];

  // ─── Timeline calculation ──────────────────────────────────────
  const getTimelineEvents = (order: Order) => {
    const events: { key: string; label: string; date: string | null; done: boolean }[] = [
      { key: 'pending_payment', label: 'ثبت سفارش', date: order.created_at, done: true },
      { key: 'paid', label: 'پرداخت انجام شد', date: null, done: order.status !== 'pending_payment' },
      { key: 'processing', label: 'در حال پردازش', date: null, done: order.status === 'processing' || order.status === 'completed' },
      { key: 'completed', label: 'تکمیل شده', date: null, done: order.status === 'completed' },
    ];

    // Only show cancelled if order is cancelled
    if (order.status === 'cancelled') {
      events.push({ key: 'cancelled', label: 'لغو شده', date: order.updated_at, done: true });
    }

    return events.filter(e => e.done || e.key !== 'cancelled');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* ─── Stats Cards ─────────────────────────────────────────── */}
      {statsLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-slate-100 bg-white p-4 animate-pulse">
              <div className="h-3 bg-slate-200 rounded w-2/3 mb-2" />
              <div className="h-5 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : statsCards.length > 0 ? (
<div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {statsCards.map((card, idx) => (
            <div key={idx} className="rounded-xl border border-slate-100 bg-white p-4 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
              <div className={`h-9 w-9 rounded-lg ${card.color} flex items-center justify-center shrink-0`}>
                {card.icon}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[9px] text-slate-400 font-bold truncate">{card.label}</span>
                <span className="text-xs font-black text-slate-900 truncate">{card.value}</span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* ─── Main Panel ──────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-xs font-bold text-slate-800">مدیریت سفارشات</h3>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full">
              {serverTotal} سفارش
            </span>
          </div>
          <button
            onClick={() => { setShowFilters(!showFilters); setServerPage(1); }}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 min-h-[44px] text-[10px] font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <Filter className="h-3 w-3" />
            فیلترها
            {showFilters ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {/* ─── Search & Filters ───────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو در شماره سفارش، نام یا تلفن..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setServerPage(1); }}
                className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-2.5 text-xs outline-none focus:border-purple-500 focus:bg-white transition-all"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setServerPage(1); }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-purple-500 min-w-[130px]"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="pending_payment">در انتظار پرداخت</option>
              <option value="paid">پرداخت شده</option>
              <option value="processing">در حال پردازش</option>
              <option value="completed">تکمیل شده</option>
              <option value="cancelled">لغو شده</option>
            </select>
          </div>

          {showFilters && (
            <div className="flex flex-col sm:flex-row gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex-1">
                <label className="block text-[9px] font-bold text-slate-400 mb-1">وضعیت پرداخت</label>
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => { setPaymentStatusFilter(e.target.value); setServerPage(1); }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-purple-500"
                >
                  <option value="all">همه وضعیت‌های پرداخت</option>
                  <option value="pending">در انتظار</option>
                  <option value="paid">پرداخت شده</option>
                  <option value="failed">ناموفق</option>
                  <option value="cancelled">لغو شده</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-[9px] font-bold text-slate-400 mb-1">روش پرداخت</label>
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => { setPaymentMethodFilter(e.target.value); setServerPage(1); }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-purple-500"
                >
                  <option value="all">همه روش‌ها</option>
                  <option value="online">آنلاین</option>
                  <option value="cash">نقدی</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-[9px] font-bold text-slate-400 mb-1">از تاریخ</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setServerPage(1); }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-[9px] font-bold text-slate-400 mb-1">تا تاریخ</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setServerPage(1); }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-purple-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* ─── Loading State ────────────────────────────────────── */}
        {serverLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-10 w-10 rounded-full border-[3px] border-purple-500 border-t-transparent animate-spin" />
          </div>
        ) : serverOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-12 text-center">
            <ShoppingBag className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500">هیچ سفارشی یافت نشد.</p>
          </div>
        ) : (
          <>
            {/* ─── Orders Table ─────────────────────────────────── */}
            <div className="overflow-x-auto mt-1">
              <table className="w-full min-w-[900px] text-xs text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold">
                    <th className="pb-3 text-right">شماره سفارش</th>
                    <th className="pb-3 text-right">مشتری</th>
                    <th className="pb-3 text-center">تعداد</th>
                    <th className="pb-3 text-center">مبلغ کل</th>
                    <th className="pb-3 text-center">روش پرداخت</th>
                    <th className="pb-3 text-center">وضعیت پرداخت</th>
                    <th className="pb-3 text-center">وضعیت</th>
                    <th className="pb-3 text-center">تاریخ</th>
                    <th className="pb-3 text-center">آخرین بروزرسانی</th>
                    <th className="pb-3 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {serverOrders.map(order => (
                    <tr key={order.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      {/* Order Number */}
                      <td className="py-3 font-bold text-slate-800 whitespace-nowrap">
                        {order.order_number}
                      </td>

                      {/* Customer */}
                      <td className="py-3">
                        <button
                          onClick={() => handleCustomerClick(order.customer?.id)}
                          className="flex items-center gap-2 group"
                        >
                          <div className={`h-7 w-7 rounded-full ${getAvatarColor(order.customer?.id)} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                            {getInitials(order.customer?.first_name || order.shipping?.first_name, order.customer?.last_name || order.shipping?.last_name)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-slate-700 group-hover:text-purple-600 transition-colors truncate max-w-[120px]">
                              {order.customer?.first_name || order.shipping?.first_name} {order.customer?.last_name || order.shipping?.last_name}
                            </span>
                            <span className="text-[9px] text-slate-400 flex items-center gap-1" dir="ltr">
                              <Phone className="h-2.5 w-2.5" />
                              {order.customer?.mobile || order.shipping?.phone}
                            </span>
                            {order.customer?.email && (
                              <span className="text-[9px] text-slate-400 flex items-center gap-1 truncate max-w-[130px]">
                                <Mail className="h-2.5 w-2.5 shrink-0" />
                                {order.customer.email}
                              </span>
                            )}
                          </div>
                        </button>
                      </td>

                      {/* Items Count */}
                      <td className="py-3 text-center">
                        <span className="font-bold text-slate-600">
                          {order.items_count || order.items?.length || 0}
                        </span>
                      </td>

                      {/* Total */}
                      <td className="py-3 text-center font-extrabold text-orange-600 whitespace-nowrap">
                        {formatPrice(order.total_amount)}
                      </td>

                      {/* Payment Method */}
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                          order.payment_method === 'online'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}>
                          {order.payment_method === 'online' ? 'آنلاین' : 'نقدی'}
                        </span>
                      </td>

                      {/* Payment Status */}
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${getPaymentStatusBadge(order.payment_status)}`}>
                          {order.payment_status_label || order.payment_status}
                        </span>
                      </td>

                      {/* Order Status */}
                      <td className="py-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] border flex items-center gap-1 justify-center ${getStatusBadge(order.status)}`}>
                          {order.status === 'completed' ? <CheckCircle2 className="h-3 w-3" /> :
                           order.status === 'cancelled' ? <XCircle className="h-3 w-3" /> :
                           order.status === 'processing' ? <Package className="h-3 w-3" /> :
                           order.status === 'paid' ? <CreditCard className="h-3 w-3" /> :
                           <Clock className="h-3 w-3" />}
                          {order.status_label}
                        </span>
                      </td>

                      {/* Created Date */}
                      <td className="py-3 text-center text-slate-500 font-medium whitespace-nowrap text-[10px]">
                        {formatDate(order.created_at)}
                      </td>

                      {/* Last Update */}
                      <td className="py-3 text-center text-slate-500 font-medium whitespace-nowrap text-[10px]">
                        {formatDate(order.updated_at)}
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openDetail(order)}
                            className="px-2 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold hover:bg-purple-100 text-[10px] flex items-center gap-0.5 cursor-pointer transition-colors"
                            title="جزئیات سفارش"
                          >
                            <Eye className="h-3 w-3" /> جزئیات
                          </button>
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                const newStatus = e.target.value;
                                const labels: Record<string, string> = {
                                  paid: 'پرداخت شده',
                                  processing: 'در حال پردازش',
                                  completed: 'تکمیل شده',
                                  cancelled: 'لغو شده',
                                };
                                if (newStatus === 'cancelled' || newStatus === 'completed') {
                                  setConfirmAction({
                                    orderId: order.id,
                                    newStatus,
                                    label: labels[newStatus] || newStatus,
                                  });
                                } else {
                                  handleUpdateStatus(order.id, newStatus);
                                }
                              }
                            }}
                            className="rounded-lg border border-slate-200 px-1.5 py-1 text-[10px] font-bold outline-none focus:border-purple-500 bg-white cursor-pointer"
                            disabled={updatingStatus === order.id}
                          >
                            <option value="">تغییر وضعیت</option>
                            {STATUS_TRANSITIONS[order.status]?.map(s => (
                              <option key={s} value={s}>
                                {s === 'paid' ? 'پرداخت شده' :
                                 s === 'processing' ? 'در حال پردازش' :
                                 s === 'completed' ? 'تکمیل' :
                                 s === 'cancelled' ? 'لغو' : s}
                              </option>
                            ))}
                          </select>
                          {updatingStatus === order.id && (
                            <div className="h-4 w-4 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ─── Pagination ──────────────────────────────────── */}
            {totalServerPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-2">
                <span className="text-[10px] text-slate-500 font-bold">
                  صفحه {serverPage} از {totalServerPages} (کل: {serverTotal})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setServerPage(p => Math.max(1, p - 1))}
                    disabled={serverPage <= 1}
                    className="rounded-lg border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setServerPage(p => Math.min(totalServerPages, p + 1))}
                    disabled={serverPage >= totalServerPages}
                    className="rounded-lg border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ─── Detail Modal ────────────────────────────────────────── */}
      {selectedOrder && (
        <Modal
          isOpen={detailOpen}
          onClose={() => setDetailOpen(false)}
          title={`جزئیات سفارش ${selectedOrder.order_number}`}
          subtitle={`تاریخ ثبت: ${formatDate(selectedOrder.created_at)}`}
          size="lg"
        >
          <div className="flex flex-col gap-6">
            {/* ─── Customer Information ──────────────────────────── */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-2 mb-4">
                <User className="h-4 w-4 text-purple-600" />
                <span className="text-[11px] font-black text-slate-800">
                  اطلاعات مشتری
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-full ${getAvatarColor(selectedOrder.customer?.id)} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                      {getInitials(
                        selectedOrder.customer?.first_name || selectedOrder.shipping?.first_name,
                        selectedOrder.customer?.last_name || selectedOrder.shipping?.last_name
                      )}
                    </div>
                    <div>
                      <button
                        onClick={() => handleCustomerClick(selectedOrder.customer?.id)}
                        className="font-bold text-sm text-slate-800 hover:text-purple-600 transition-colors"
                      >
                        {selectedOrder.customer?.first_name || selectedOrder.shipping?.first_name} {selectedOrder.customer?.last_name || selectedOrder.shipping?.last_name}
                      </button>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                      {selectedOrder.customer?.id && (
                        <span className="flex items-center gap-1">
                          <Hash className="h-2.5 w-2.5" />
                          {selectedOrder.customer.id}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                  <div className="space-y-1.5 text-[10px]">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="h-3 w-3 text-slate-400" />
                      <span dir="ltr">{selectedOrder.customer?.mobile || selectedOrder.shipping?.phone}</span>
                    </div>
                  {selectedOrder.customer?.email && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span>{selectedOrder.customer.email}</span>
                    </div>
                  )}
                  {selectedOrder.customer?.registration_date && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <CalendarDays className="h-3 w-3 text-slate-400" />
                      <span>تاریخ ثبت‌نام: {formatDate(selectedOrder.customer.registration_date)}</span>
                    </div>
                  )}
                  {selectedOrder.customer && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <ShoppingBag className="h-3 w-3 text-slate-400" />
                      <span>
                        {selectedOrder.customer.completed_orders_count} سفارش تکمیل شده
                        {' | '}
                        {formatPrice(selectedOrder.customer.total_spent)} ریال خرید
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ─── Order Information ─────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <ShoppingBag className="h-4 w-4 text-purple-600" />
                  <span className="text-[11px] font-black text-slate-800">اطلاعات سفارش</span>
                </div>
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">شماره:</span>
                    <span className="font-bold">{selectedOrder.order_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">تاریخ ثبت:</span>
                    <span className="font-bold">{formatDate(selectedOrder.created_at)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">روش پرداخت:</span>
                    <span className="font-bold">{selectedOrder.payment_method === 'online' ? 'آنلاین' : 'نقدی'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">وضعیت پرداخت:</span>
                    <span className={`font-bold ${selectedOrder.payment_status === 'paid' || selectedOrder.payment_status === 'success' ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {selectedOrder.payment_status_label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">وضعیت سفارش:</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${getStatusBadge(selectedOrder.status)}`}>
                      {selectedOrder.status_label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                  <span className="text-[11px] font-black text-slate-800">صورتحساب</span>
                </div>
                <div className="space-y-2 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">جمع کل:</span>
                    <span className="font-bold">{formatPrice(selectedOrder.subtotal)} ریال</span>
                  </div>
                  {parseFloat(selectedOrder.discount_amount || '0') > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">تخفیف:</span>
                      <span className="font-bold text-emerald-600">-{formatPrice(selectedOrder.discount_amount)} ریال</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-100 pt-2">
                    <span className="font-black text-slate-800">قابل پرداخت:</span>
                    <span className="font-extrabold text-orange-600 text-sm">
                      {formatPrice(selectedOrder.total_amount)} ریال
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ─── Shipping Information ───────────────────────────── */}
            <div className="rounded-2xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-purple-600" />
                <span className="text-[11px] font-black text-slate-800">آدرس تحویل</span>
              </div>
              <div className="text-xs text-slate-600 font-medium leading-relaxed">
                {selectedOrder.shipping?.address || '—'}
                {selectedOrder.shipping?.notes && (
                  <div className="mt-2 text-slate-400 flex items-start gap-1">
                    <span className="font-bold text-slate-500">یادداشت:</span>
                    {selectedOrder.shipping.notes}
                  </div>
                )}
              </div>
            </div>

            {/* ─── Purchased Products ────────────────────────────── */}
            <div className="rounded-2xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Package className="h-4 w-4 text-purple-600" />
                <span className="text-[11px] font-black text-slate-800">محصولات خریداری شده</span>
                <span className="text-[10px] text-slate-400 font-bold mr-auto">
                  {selectedOrder.items?.length || 0} کالا
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 border-b border-slate-50 pb-2.5 last:border-0">
                    {/* Product Image */}
                    <div className="h-12 w-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.product_image ? (
                        <img
                          src={resolveImageUrl(item.product_image)}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                          onError={handleImageError}
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700 text-xs truncate">{item.product_name}</span>
                        <span className="font-extrabold text-orange-600 text-[11px] whitespace-nowrap mr-2">
                          {formatPrice(item.total_price)} ریال
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-[10px] text-slate-400">
                        <span>تعداد: {item.quantity}</span>
                        <span>قیمت واحد: {formatPrice(item.product_price)} ریال</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 mt-2 text-xs font-black">
                <span className="text-slate-800">مجموع اقلام:</span>
                <span className="text-orange-600">{formatPrice(selectedOrder.total_amount)} ریال</span>
              </div>
            </div>

            {/* ─── Timeline ──────────────────────────────────────── */}
            <div className="rounded-2xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-4 w-4 text-purple-600" />
                <span className="text-[11px] font-black text-slate-800">زمان‌بندی سفارش</span>
              </div>
              <div className="flex flex-col gap-0">
                {getTimelineEvents(selectedOrder).map((event, idx) => (
                  <div key={event.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`h-6 w-6 rounded-full flex items-center justify-center ${
                        event.done
                          ? event.key === 'cancelled'
                            ? 'bg-red-100 text-red-600'
                            : 'bg-emerald-100 text-emerald-600'
                          : 'bg-slate-100 text-slate-300'
                      }`}>
                        {event.key === 'cancelled' ? (
                          <XCircle className="h-3.5 w-3.5" />
                        ) : event.done ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-slate-300" />
                        )}
                      </div>
                      {idx < getTimelineEvents(selectedOrder).length - 1 && (
                        <div className={`w-0.5 h-8 ${
                          event.done ? 'bg-emerald-200' : 'bg-slate-200'
                        }`} />
                      )}
                    </div>
                    <div className="pb-4">
                      <div className={`text-xs font-bold ${
                        event.done ? 'text-slate-800' : 'text-slate-400'
                      }`}>
                        {event.label}
                      </div>
                      {event.date && (
                        <div className="text-[9px] text-slate-400 mt-0.5">{formatDate(event.date)}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ─── Status Management ─────────────────────────────── */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <RefreshCw className="h-4 w-4 text-purple-600" />
                <span className="text-[11px] font-black text-slate-800">مدیریت وضعیت</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] text-slate-500 font-bold">وضعیت فعلی:</span>
                <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${getStatusBadge(selectedOrder.status)}`}>
                  {selectedOrder.status === 'completed' ? <CheckCircle2 className="h-3 w-3" /> :
                   selectedOrder.status === 'cancelled' ? <XCircle className="h-3 w-3" /> :
                   selectedOrder.status === 'processing' ? <Package className="h-3 w-3" /> :
                   selectedOrder.status === 'paid' ? <CreditCard className="h-3 w-3" /> :
                   <Clock className="h-3 w-3" />}
                  {selectedOrder.status_label}
                </span>
                <span className="text-[10px] text-slate-300 mx-1">|</span>
                <span className="text-[10px] text-slate-400 font-bold">تغییر به:</span>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_TRANSITIONS[selectedOrder.status]?.map(s => (
                    <button
                      key={s}
                      onClick={() => {
                        const labels: Record<string, string> = {
                          paid: 'پرداخت شده',
                          processing: 'در حال پردازش',
                          completed: 'تکمیل شده',
                          cancelled: 'لغو شده',
                        };
                        if (s === 'cancelled' || s === 'completed') {
                          setConfirmAction({
                            orderId: selectedOrder.id,
                            newStatus: s,
                            label: labels[s] || s,
                          });
                        } else {
                          handleUpdateStatus(selectedOrder.id, s);
                        }
                      }}
                      disabled={updatingStatus === selectedOrder.id}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold border cursor-pointer transition-all hover:shadow-sm ${
                        s === 'cancelled'
                          ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          : s === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : s === 'processing'
                          ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                          : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      {s === 'paid' ? 'پرداخت شده' :
                       s === 'processing' ? 'در حال پردازش' :
                       s === 'completed' ? 'تکمیل' :
                       s === 'cancelled' ? 'لغو' : s}
                    </button>
                  ))}
                  {(!STATUS_TRANSITIONS[selectedOrder.status] || STATUS_TRANSITIONS[selectedOrder.status].length === 0) && (
                    <span className="text-[10px] text-slate-400">هیچ تغییری امکان‌پذیر نیست</span>
                  )}
                </div>
                {updatingStatus === selectedOrder.id && (
                  <div className="h-4 w-4 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ─── Confirm Modal for Status Change ────────────────────── */}
      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction) {
            handleUpdateStatus(confirmAction.orderId, confirmAction.newStatus);
          }
        }}
        title="تغییر وضعیت سفارش"
        message={`آیا از تغییر وضعیت این سفارش به "${confirmAction?.label}" اطمینان دارید؟`}
        confirmText="تغییر وضعیت"
        cancelText="انصراف"
        variant={confirmAction?.newStatus === 'cancelled' ? 'danger' : 'warning'}
        isLoading={updatingStatus === confirmAction?.orderId}
      />
    </div>
  );
}

