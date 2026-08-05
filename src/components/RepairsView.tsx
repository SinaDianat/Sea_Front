import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  FileText,
  MapPin,
  AlertCircle,
  Upload,
  X,
  Download,
  Image as ImageIcon,
  File,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldCheck,
  Phone,
  MessageSquare,
} from 'lucide-react';
import { repairApi, setPendingAuthState, resolveImageUrl, getApiErrorMessage } from '../api';
import type { RepairRequest, RepairStatus } from '../types';
import { DELIVERY_METHOD_LABELS } from '../types';

interface RepairsViewProps {
  onNavigate: (view: string, id?: number | string) => void;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  submitted: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  under_review: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  quoted: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  user_confirmed: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  in_progress: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
  ready_for_delivery: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  completed: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  cancelled: { bg: 'bg-red-50', text: 'text-red-500', border: 'border-red-200' },
};

const STATUS_LABELS: Record<string, string> = {
  submitted: 'ثبت شده',
  under_review: 'در حال بررسی',
  quoted: 'قیمت اعلام شد',
  user_confirmed: 'تأیید کاربر',
  in_progress: 'در حال انجام',
  ready_for_delivery: 'آماده تحویل',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
};

const TIMELINE_STATUSES: RepairStatus[] = [
  'submitted',
  'under_review',
  'quoted',
  'user_confirmed',
  'in_progress',
  'ready_for_delivery',
  'completed',
];

const REPAIR_FORM_KEY = 'sea_repair_form';

export default function RepairsView({ onNavigate }: RepairsViewProps) {
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [repairsPagination, setRepairsPagination] = useState({ current_page: 1, last_page: 1, total: 0 });

  const [deviceModel, setDeviceModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [description, setDescription] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'PICKUP' | 'IN_PERSON'>('IN_PERSON');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<number, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'book' | 'history'>('book');
  const [loading, setLoading] = useState(true);
  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [repairListPage, setRepairListPage] = useState(1);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    setIsAuthenticated(Boolean(token));
  }, []);

  const readStoredForm = () => {
    try {
      const raw = localStorage.getItem(REPAIR_FORM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };

  const persistForm = () => {
    localStorage.setItem(REPAIR_FORM_KEY, JSON.stringify({
      deviceModel, serialNumber, description, deliveryAddress, deliveryMethod, deliveryNotes,
    }));
  };

  const clearForm = () => {
    localStorage.removeItem(REPAIR_FORM_KEY);
  };

  useEffect(() => {
    const saved = readStoredForm();
    if (saved) {
      setDeviceModel(saved.deviceModel || '');
      setSerialNumber(saved.serialNumber || '');
      setDescription(saved.description || '');
      setDeliveryAddress(saved.deliveryAddress || '');
      setDeliveryMethod(saved.deliveryMethod || 'IN_PERSON');
      setDeliveryNotes(saved.deliveryNotes || '');
      setActiveTab('book');
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'book') persistForm();
  }, [deviceModel, serialNumber, description, deliveryAddress, deliveryMethod, deliveryNotes, activeTab]);

  const loadRepairs = useCallback(async (page: number = 1) => {
    if (!isAuthenticated) {
      setRepairs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await repairApi.getAll({ page, per_page: 15 });
      const items = Array.isArray((result as any).data) ? (result as any).data : [];
      const pagination = (result as any).pagination || {};
      setRepairs(items);
      setRepairsPagination({
        current_page: pagination.current_page || 1,
        last_page: pagination.last_page || 1,
        total: pagination.total || items.length,
      });
    } catch (e: any) {
      if (e?.response?.status !== 401) {
        setErrorMsg(getApiErrorMessage(e, 'خطا در بارگذاری درخواست‌های تعمیر.'));
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadRepairs(repairListPage);
  }, [repairListPage, isAuthenticated, loadRepairs]);

  const filteredRepairs = repairs.filter(r => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(r.id).includes(q) ||
      r.device_model.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.serial_number?.toLowerCase().includes(q)
    );
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const maxSize = 5 * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf'];

    const validFiles = files.filter(f => {
      if (f.size > maxSize) {
        setErrorMsg(`حجم فایل ${f.name} بیش از ۵ مگابایت است.`);
        return false;
      }
      if (!allowedTypes.includes(f.type)) {
        setErrorMsg(`فرمت فایل ${f.name} پشتیبانی نمی‌شود.`);
        return false;
      }
      return true;
    });

    setAttachments(prev => [...prev, ...validFiles].slice(0, 5));
    if (e.target) e.target.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deviceModel.trim()) {
      setErrorMsg('لطفا مدل دستگاه را وارد کنید.');
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg('شرح خرابی باید حداقل ۱۰ کاراکتر باشد.');
      return;
    }
    if (!deliveryAddress.trim()) {
      setErrorMsg('لطفا آدرس خود را وارد کنید.');
      return;
    }

    setErrorMsg(null);

    if (!isAuthenticated) {
      persistForm();
      setPendingAuthState({ view: 'repairs', action: 'repair' });
      onNavigate('account');
      return;
    }

    setIsSubmitting(true);

    try {
      await repairApi.create({
        device_model: deviceModel.trim(),
        serial_number: serialNumber.trim() || undefined,
        description: description.trim(),
        delivery_method: deliveryMethod,
        delivery_address: deliveryAddress,
        delivery_notes: deliveryNotes.trim() || undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      setIsSubmitting(false);
      setShowSuccess(true);
      setDeviceModel('');
      setSerialNumber('');
      setDescription('');
      setDeliveryAddress('');
      setDeliveryNotes('');
      setAttachments([]);
      setUploadProgress({});
      clearForm();
      await loadRepairs(1);
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(getApiErrorMessage(err, 'خطایی رخ داد، لطفا مجدداً تلاش نمایید.'));
    }
  };

  const handleConfirmRepair = async (repairId: number) => {
    try {
      await repairApi.confirm(repairId);
      await loadRepairs(repairListPage);
      setShowDetailsModal(false);
    } catch (e) {
      setErrorMsg(getApiErrorMessage(e, 'خطا در تایید درخواست تعمیر.'));
    }
  };

  const getStatusBadge = (status: RepairStatus, label?: string) => {
    const s = STATUS_STYLES[status] || STATUS_STYLES.submitted;
    return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border ${s.bg} ${s.text} ${s.border}`}>
        {label || STATUS_LABELS[status] || status}
      </span>
    );
  };

  const formatPrice = (price: string | null | undefined) => {
    if (!price || price === '0' || price === '0.00') return '—';
    return `${parseInt(price).toLocaleString('fa-IR')} ریال`;
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('fa-IR', {
      year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const renderFilePreview = (file: File, index: number) => {
    const url = URL.createObjectURL(file);
    const isImage = file.type.startsWith('image/');
    return (
      <div key={index} className="relative group">
        <div className="h-20 w-20 rounded-xl border border-slate-200 overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100/50 flex items-center justify-center shadow-sm">
          {isImage ? (
            <img src={url} alt={file.name} className="h-full w-full object-cover" onLoad={() => URL.revokeObjectURL(url)} />
          ) : (
            <div className="flex flex-col items-center gap-1">
              <File className="h-6 w-6 text-orange-400" />
              <span className="text-[8px] text-slate-400 font-bold">PDF</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => removeAttachment(index)}
          className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 hover:scale-110 transition-all shadow-sm"
          aria-label="حذف فایل"
        >
          <X className="h-3 w-3" />
        </button>
        <span className="text-[8px] text-slate-500 mt-1 block text-center truncate w-20">
          {file.name.length > 12 ? file.name.substring(0, 10) + '...' : file.name}
        </span>
      </div>
    );
  };

  const renderDetailModal = () => {
    if (!selectedRepair) return null;
    const currentIdx = TIMELINE_STATUSES.indexOf(selectedRepair.status as RepairStatus);
    const isCancelled = selectedRepair.status === 'cancelled';

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm" onClick={() => setShowDetailsModal(false)}>
        <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="flex items-start justify-between border-b border-slate-100 px-4 py-4 sm:px-6 sticky top-0 bg-white/95 backdrop-blur-sm z-10">
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900">جزئیات درخواست تعمیر #{selectedRepair.id}</h3>
              <p className="mt-1 text-[11px] text-slate-500 truncate">{selectedRepair.device_model}</p>
            </div>
            <button onClick={() => setShowDetailsModal(false)} className="flex items-center justify-center rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors min-w-[44px] min-h-[44px]" aria-label="بستن">
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="px-4 py-6 sm:px-6 space-y-5">
            {detailLoading && (
              <div className="flex items-center justify-center py-4">
                <div className="h-5 w-5 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                <span className="mr-2 text-[10px] font-bold text-slate-500">بروزرسانی اطلاعات...</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              {getStatusBadge(selectedRepair.status, selectedRepair.status_label)}
              <span className="text-[10px] text-slate-400 font-bold">{formatDate(selectedRepair.created_at)}</span>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-4">
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {TIMELINE_STATUSES.map((status, idx) => {
                  const isCompleted = idx <= currentIdx && !isCancelled;
                  return (
                    <React.Fragment key={status}>
                      <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                        isCancelled && status !== 'cancelled' ? 'bg-slate-100 text-slate-400' :
                        isCompleted ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {isCompleted ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        <span>{STATUS_LABELS[status]}</span>
                      </div>
                      {idx < TIMELINE_STATUSES.length - 1 && (
                        <div className={`h-px w-4 shrink-0 ${isCompleted && !isCancelled ? 'bg-emerald-300' : 'bg-slate-200'}`} />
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
                  <Upload className="h-3 w-3" /> فایل‌های پیوست ({selectedRepair.attachments.length})
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedRepair.attachments.map(att => {
                    const isImage = att.file_type?.startsWith('image/');
                    const fileUrl = resolveImageUrl(att.file_path);
                    return (
                      <a key={att.id} href={fileUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 hover:border-orange-200 transition-colors">
                        {isImage ? <ImageIcon className="h-3.5 w-3.5 text-blue-500" /> : <File className="h-3.5 w-3.5 text-orange-500" />}
                        <span>مشاهده فایل</span>
                        <Download className="h-3 w-3 text-slate-400" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-amber-100 p-3.5 bg-gradient-to-br from-amber-50/60 to-amber-50/20">
                <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider">هزینه تخمینی</span>
                <p className="mt-1 text-sm font-black text-amber-700">{formatPrice(selectedRepair.estimated_cost)}</p>
              </div>
              <div className="rounded-xl border border-emerald-100 p-3.5 bg-gradient-to-br from-emerald-50/60 to-emerald-50/20">
                <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">هزینه نهایی</span>
                <p className="mt-1 text-sm font-black text-emerald-700">{formatPrice(selectedRepair.final_cost)}</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 p-3.5 flex items-center justify-between">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">تایید کاربر</span>
              <span className={`text-xs font-bold ${selectedRepair.user_confirmed ? 'text-emerald-600' : 'text-amber-600'}`}>
                {selectedRepair.user_confirmed ? 'تایید شده' : 'در انتظار تایید'}
              </span>
            </div>

            {selectedRepair.admin_note && (
              <div className="rounded-xl border border-purple-100 bg-purple-50/30 p-3.5">
                <span className="text-[9px] font-bold text-purple-600 uppercase tracking-wider">یادداشت مدیریت</span>
                <p className="mt-1 text-xs text-purple-700 font-medium">{selectedRepair.admin_note}</p>
              </div>
            )}

            {selectedRepair.status === 'quoted' && !selectedRepair.user_confirmed && isAuthenticated && (
              <button
                onClick={() => handleConfirmRepair(selectedRepair.id)}
                className="w-full rounded-xl bg-gradient-to-l from-emerald-600 to-emerald-500 py-3.5 text-xs font-bold text-white hover:shadow-lg hover:shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="h-4.5 w-4.5" />
                تایید هزینه و شروع تعمیرات
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pb-16">

      {showSuccess && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm overflow-y-auto" onClick={() => setShowSuccess(false)}>
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl p-6 sm:p-8 text-center" onClick={e => e.stopPropagation()}>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/25">
              <CheckCircle2 className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-base font-black text-slate-900">درخواست تعمیر ثبت شد</h3>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed font-medium">
              درخواست تعمیر شما ثبت شد. به زودی با شما تماس میگیریم.
            </p>
            <div className="flex flex-col gap-2 mt-6">
              <button
                onClick={() => { setShowSuccess(false); setActiveTab('history'); }}
                className="rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer"
              >
                مشاهده لیست تعمیرات
              </button>
              <button
                onClick={() => setShowSuccess(false)}
                className="rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 rounded-xl bg-red-50 border border-red-100 p-4 text-xs font-bold text-red-600 flex items-center gap-2 shadow-sm">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
          <span className="flex-1">{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-red-600"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="mb-8 rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-12 text-right relative overflow-hidden shadow-xl shadow-slate-900/10">
        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-52 h-52 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-[10px] font-bold text-amber-400 border border-amber-500/20">
            <Wrench className="h-3.5 w-3.5" />
            سامانه هوشمند تعمیرات
          </span>
          <h1 className="text-xl sm:text-3xl font-black text-white mt-3 leading-snug">عیب‌یابی و تعمیرات تخصصی لوازم خانگی</h1>
          <p className="mt-2 text-xs text-slate-300 max-w-xl leading-relaxed font-medium">
            با ثبت درخواست، بهترین تکنسین تخصصی برند شما در محل عیب‌یابی کرده و با ضمانت کتبی ۱۲ ماهه تعمیرات را انجام می‌دهد.
          </p>
        </div>
      </div>

      <div className="flex border-b border-slate-200 mb-8 max-w-md gap-1">
        <button
          onClick={() => { setActiveTab('book'); setErrorMsg(null); }}
          className={`flex-1 text-center font-bold text-xs pb-3 transition-colors relative ${
            activeTab === 'book' ? 'text-orange-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          ثبت درخواست جدید
          {activeTab === 'book' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-l from-orange-600 to-amber-500 rounded-full" />}
        </button>
        <button
          onClick={() => { setActiveTab('history'); setErrorMsg(null); }}
          className={`flex-1 text-center font-bold text-xs pb-3 transition-colors relative ${
            activeTab === 'history' ? 'text-orange-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          پیگیری تعمیرات قبلی
          {repairsPagination.total > 0 && (
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 mr-1">
              {repairsPagination.total.toLocaleString('fa-IR')}
            </span>
          )}
          {activeTab === 'history' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-l from-orange-600 to-amber-500 rounded-full" />}
        </button>
      </div>

      {activeTab === 'book' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-white p-6 sm:p-8 flex flex-col gap-6 text-right shadow-sm shadow-slate-100/50">
            <div>
              <h2 className="text-sm font-bold text-slate-900">فرم ثبت درخواست تعمیرات</h2>
              <p className="text-[11px] text-slate-400 mt-1">لطفا اطلاعات دستگاه و محل خود را با دقت وارد کنید.</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-right">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">مدل دستگاه <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    placeholder="مثال: WAW32660IR"
                    value={deviceModel}
                    onChange={e => setDeviceModel(e.target.value)}
                    className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">سریال شماره (اختیاری)</label>
                  <input
                    type="text"
                    placeholder="در صورت وجود"
                    value={serialNumber}
                    onChange={e => setSerialNumber(e.target.value)}
                    className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">شرح خرابی <span className="text-red-500">*</span></label>
                <textarea
                  rows={4}
                  placeholder="مثال: آب گرم نمی‌شود، ارور E01 نمایش می‌دهد..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium leading-relaxed"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">نحوه تحویل دستگاه</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setDeliveryMethod('IN_PERSON')}
                    className={`rounded-xl border-2 p-4 flex items-start gap-3 cursor-pointer transition-all ${
                      deliveryMethod === 'IN_PERSON' ? 'border-orange-500 bg-gradient-to-br from-orange-50/60 to-amber-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] shrink-0 mt-0.5 transition-colors ${
                      deliveryMethod === 'IN_PERSON' ? 'bg-orange-600 text-white' : 'border border-slate-300'
                    }`}>
                      {deliveryMethod === 'IN_PERSON' && '✓'}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{DELIVERY_METHOD_LABELS.IN_PERSON.label}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{DELIVERY_METHOD_LABELS.IN_PERSON.description}</span>
                    </div>
                  </div>
                  <div
                    onClick={() => setDeliveryMethod('PICKUP')}
                    className={`rounded-xl border-2 p-4 flex items-start gap-3 cursor-pointer transition-all ${
                      deliveryMethod === 'PICKUP' ? 'border-orange-500 bg-gradient-to-br from-orange-50/60 to-amber-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] shrink-0 mt-0.5 transition-colors ${
                      deliveryMethod === 'PICKUP' ? 'bg-orange-600 text-white' : 'border border-slate-300'
                    }`}>
                      {deliveryMethod === 'PICKUP' && '✓'}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">{DELIVERY_METHOD_LABELS.PICKUP.label}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{DELIVERY_METHOD_LABELS.PICKUP.description}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">آدرس <span className="text-red-500">*</span></label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-[15px] h-4 w-4 text-slate-400" />
                  <textarea
                    rows={2}
                    placeholder="نشانی کامل محل سکونت یا تحویل دستگاه..."
                    value={deliveryAddress}
                    onChange={e => setDeliveryAddress(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium leading-relaxed"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">یادداشت (اختیاری)</label>
                <textarea
                  rows={2}
                  placeholder="توضیحات اضافی..."
                  value={deliveryNotes}
                  onChange={e => setDeliveryNotes(e.target.value)}
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium leading-relaxed"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-700">تصاویر یا فایل‌های پیوست (حداکثر ۵ فایل، ۵ مگابایت)</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-orange-300 hover:bg-orange-50/20 transition-all"
                >
                  <div className="rounded-xl bg-white p-2.5 shadow-sm">
                    <Upload className="h-5 w-5 text-orange-500" />
                  </div>
                  <span className="text-xs font-bold text-slate-500">برای آپلود کلیک کنید</span>
                  <span className="text-[9px] text-slate-400">JPEG, PNG, WEBP, PDF</span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-3 mt-2">
                    {attachments.map((file, index) => renderFilePreview(file, index))}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 py-4 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      در حال ثبت...
                    </>
                  ) : 'تایید و ثبت درخواست تعمیر'}
                </button>
              </div>
            </form>
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-2xl bg-gradient-to-br from-amber-500/8 to-orange-500/5 border border-amber-500/10 p-6 flex flex-col gap-4 text-right">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <div className="rounded-lg bg-amber-500/10 p-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                </div>
                چرا ما؟
              </h3>
              <div className="space-y-3">
                {[
                  { icon: CheckCircle2, text: 'تضمین کیفیت تعمیرات' },
                  { icon: Clock, text: 'سرعت بالا در ارائه خدمات' },
                  { icon: Phone, text: 'پشتیبانی ۲۴ ساعته' },
                  { icon: MessageSquare, text: 'اعلام هزینه قبل از تعمیر' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <item.icon className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span className="text-[11px] text-slate-600 font-medium">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-right">
              <h3 className="text-xs font-bold text-slate-800 mb-3">راهنمای سریع</h3>
              <div className="space-y-3 text-[11px] text-slate-500 leading-relaxed font-medium">
                {['مدل دستگاه و مشکل آن را وارد کنید', 'نحوه تحویل را انتخاب کنید', 'تصاویر خرابی را آپلود کنید', 'پس از ثبت، تیم پشتیبانی تماس می‌گیرد'].map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span className="shrink-0 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-orange-100 text-orange-600 text-[9px] font-black mt-0.5">
                      {(idx + 1).toLocaleString('fa-IR')}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {!isAuthenticated ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
              <div className="h-16 w-16 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                <Wrench className="h-8 w-8 text-slate-300" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">برای مشاهده تاریخچه تعمیرات وارد شوید</h3>
              <p className="text-xs text-slate-400 mt-2 font-medium">ابتدا باید وارد حساب کاربری خود شوید.</p>
              <button
                onClick={() => onNavigate('account')}
                className="mt-4 rounded-xl bg-slate-900 px-6 py-3 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer"
              >
                ورود به حساب
              </button>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="relative h-11 w-11 mb-4">
                <div className="absolute inset-0 rounded-full border-4 border-orange-100" />
                <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
              </div>
              <span className="text-xs font-bold text-slate-500">در حال بارگذاری...</span>
            </div>
          ) : filteredRepairs.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center bg-white rounded-2xl border border-slate-100 shadow-sm">
              <div className="h-20 w-20 rounded-2xl bg-slate-50 flex items-center justify-center mb-4">
                <Wrench className="h-10 w-10 text-slate-300" />
              </div>
              <h3 className="text-base font-bold text-slate-800">هنوز هیچ درخواست تعمیری ثبت نکرده‌اید!</h3>
              <p className="text-xs text-slate-400 mt-2 font-medium max-w-sm leading-relaxed">
                پس از ثبت اولین درخواست، تاریخچه کامل تعمیرات شما در این بخش نمایش داده خواهد شد.
              </p>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="جستجو در درخواست‌ها..."
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setRepairListPage(1); }}
                  className="w-full rounded-xl border border-slate-200/80 bg-white pr-9 pl-4 py-3 text-xs outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10 transition-all font-medium shadow-sm"
                />
              </div>

              <div className="flex flex-col gap-4">
                {filteredRepairs.map(req => (
                  <div key={req.id} className="rounded-2xl border border-slate-100 bg-white p-5 flex flex-col gap-3.5 shadow-sm hover:shadow-md hover:border-slate-200 transition-all">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-slate-800 bg-slate-50 px-2.5 py-1 rounded-lg">#{req.id}</span>
                        {getStatusBadge(req.status, req.status_label)}
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold">{formatDate(req.created_at)}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-800">{req.device_model}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{req.description}</div>
                      </div>
                      <button
                        onClick={async () => {
                          setSelectedRepair(req);
                          setShowDetailsModal(true);
                          setDetailLoading(true);
                          try {
                            const fresh = await repairApi.getById(req.id);
                            setSelectedRepair(fresh);
                          } catch {
                          } finally {
                            setDetailLoading(false);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 min-h-[44px] text-[10px] font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700 hover:bg-orange-50/30 flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" /> جزئیات
                      </button>
                    </div>
                    {(req.estimated_cost || req.final_cost) && (
                      <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-50">
                        {req.estimated_cost && (
                          <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-md">
                            تخمینی: {formatPrice(req.estimated_cost)}
                          </span>
                        )}
                        {req.final_cost && (
                          <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                            نهایی: {formatPrice(req.final_cost)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {repairsPagination.last_page > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-[10px] text-slate-500 font-bold">
                    صفحه {repairsPagination.current_page} از {repairsPagination.last_page}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setRepairListPage(p => Math.max(1, p - 1))}
                      disabled={repairListPage <= 1}
                      className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors min-w-[44px] min-h-[44px]"
                      aria-label="صفحه قبل"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setRepairListPage(p => Math.min(repairsPagination.last_page, p + 1))}
                      disabled={repairListPage >= repairsPagination.last_page}
                      className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors min-w-[44px] min-h-[44px]"
                      aria-label="صفحه بعد"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {showDetailsModal && renderDetailModal()}
    </div>
  );
}