import React, { useState, useMemo, useRef } from 'react';
import {
  Eye, Search, ChevronLeft, ChevronRight, X, Download,
  Image as ImageIcon, File, MapPin, Clock, CheckCircle2,
  ArrowUpDown, ArrowUp, ArrowDown, Filter, Wrench, AlertCircle,
  Edit3, Save, RotateCcw, ChevronDown, Upload,
} from 'lucide-react';
import { adminApi, getApiErrorMessage, resolveImageUrl } from '../../api';
import type { RepairRequest, RepairStatus } from '../../types';
import { DELIVERY_METHOD_LABELS } from '../../types';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface AdminRepairsProps {
  repairs: RepairRequest[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

const PAGE_SIZE = 10;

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
  submitted: 'ثبت شده', under_review: 'در حال بررسی', quoted: 'قیمت اعلام شد',
  user_confirmed: 'تأیید کاربر', in_progress: 'در حال انجام', ready_for_delivery: 'آماده تحویل',
  completed: 'تکمیل شده', cancelled: 'لغو شده',
};

const TIMELINE_STATUSES: RepairStatus[] = ['submitted', 'under_review', 'quoted', 'user_confirmed', 'in_progress', 'ready_for_delivery', 'completed'];

type SortField = 'id' | 'device_model' | 'status' | 'created_at' | 'final_cost' | 'estimated_cost';
type SortDir = 'asc' | 'desc';

export default function AdminRepairs({ repairs, onRefresh, onError }: AdminRepairsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editStatus, setEditStatus] = useState('');
  const [editFinalCost, setEditFinalCost] = useState('');
  const [editEstimatedCost, setEditEstimatedCost] = useState('');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [confirmModal, setConfirmModal] = useState<{ open: boolean; status: string }>({ open: false, status: '' });
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadFile = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedRepair) return;
    setUploading(true);
    try {
      await adminApi.addRepairMedia(selectedRepair.id, file);
      const updated = await adminApi.getRepairById(selectedRepair.id);
      setSelectedRepair(updated);
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'خطا در آپلود فایل'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filtered = useMemo(() => {
    let items = repairs.filter(r => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(r.id).includes(q) ||
          r.device_model.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.serial_number?.toLowerCase().includes(q) ||
          r.user?.first_name?.toLowerCase().includes(q) ||
          r.user?.last_name?.toLowerCase().includes(q) ||
          r.user?.mobile?.includes(q)
        );
      }
      return true;
    });

    items.sort((a, b) => {
      let aVal: any, bVal: any;
      switch (sortField) {
        case 'id': aVal = a.id; bVal = b.id; break;
        case 'device_model': aVal = a.device_model; bVal = b.device_model; break;
        case 'status': aVal = a.status; bVal = b.status; break;
        case 'created_at': aVal = a.created_at; bVal = b.created_at; break;
        case 'final_cost': aVal = parseFloat(a.final_cost || '0'); bVal = parseFloat(b.final_cost || '0'); break;
        case 'estimated_cost': aVal = parseFloat(a.estimated_cost || '0'); bVal = parseFloat(b.estimated_cost || '0'); break;
        default: aVal = a.id; bVal = b.id;
      }
      if (typeof aVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    });

    return items;
  }, [repairs, searchQuery, statusFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 text-slate-300" />;
    return sortDir === 'asc' ? <ArrowUp className="h-3 w-3 text-orange-600" /> : <ArrowDown className="h-3 w-3 text-orange-600" />;
  };

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      await adminApi.updateRepairStatus(id, status);
      await onRefresh();
      if (selectedRepair?.id === id) {
        const updated = await adminApi.getRepairById(id);
        setSelectedRepair(updated);
      }
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در به‌روزرسانی وضعیت'));
    }
  };

  const handleSaveEdits = async () => {
    if (!selectedRepair) return;
    setSaving(true);
    try {
      const costVal = parseFloat(editFinalCost);
      const safeCost = !isNaN(costVal) && costVal >= 0 ? costVal : parseFloat(selectedRepair.final_cost || '0');
      const costChanged = String(safeCost) !== (selectedRepair.final_cost || '');
      const noteChanged = (editAdminNote || '') !== (selectedRepair.admin_note || '');
      const statusChanged = editStatus && editStatus !== selectedRepair.status;

      if (costChanged || noteChanged) {
        await adminApi.updateRepairCost(selectedRepair.id, safeCost, editAdminNote || undefined);
      }
      if (statusChanged) {
        const costUpdateHandledStatus = (costChanged || noteChanged) && editStatus === 'quoted';
        if (!costUpdateHandledStatus) {
          await adminApi.updateRepairStatus(selectedRepair.id, editStatus);
        }
      }
      await onRefresh();
      const updated = await adminApi.getRepairById(selectedRepair.id);
      setSelectedRepair(updated);
      setEditMode(false);
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ذخیره تغییرات'));
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (r: RepairRequest) => {
    try {
      const full = await adminApi.getRepairById(r.id);
      setSelectedRepair(full);
      setEditStatus(full.status);
      setEditFinalCost(full.final_cost || '');
      setEditEstimatedCost(full.estimated_cost || '');
      setEditAdminNote(full.admin_note || '');
      setEditMode(false);
      setDetailOpen(true);
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در دریافت جزئیات'));
    }
  };

  const formatPrice = (price: string | null | undefined) => {
    if (!price || price === '0' || price === '0.00') return '—';
    return `${parseInt(price).toLocaleString('fa-IR')} ریال`;
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('fa-IR', { year: 'numeric', month: 'numeric', day: 'numeric' });
  };

  const statusBadge = (status: string, label?: string) => {
    const s = STATUS_STYLES[status] || STATUS_STYLES.submitted;
    return (
      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border ${s.bg} ${s.text} ${s.border}`}>
        {label || STATUS_LABELS[status] || status}
      </span>
    );
  };

  const imageAttachments = selectedRepair?.attachments?.filter(a => a.file_type?.startsWith('image/')) || [];
  const allAttachments = selectedRepair?.attachments || [];

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h3 className="text-xs font-bold text-slate-800">مدیریت تعمیرات</h3>
        <span className="text-[10px] font-bold text-slate-500">{filtered.length} درخواست</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="جستجو در مدل، شناسه، نام کاربر..." value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-2.5 text-xs outline-none focus:border-purple-500 focus:bg-white transition-all" />
        </div>
        <div className="relative w-full sm:w-auto">
          <Filter className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-8 py-2.5 text-xs font-bold outline-none focus:border-purple-500 appearance-none cursor-pointer">
            <option value="all">همه وضعیت‌ها</option>
            <option value="submitted">ثبت شده</option>
            <option value="under_review">در حال بررسی</option>
            <option value="quoted">قیمت اعلام شد</option>
            <option value="user_confirmed">تأیید کاربر</option>
            <option value="in_progress">در حال انجام</option>
            <option value="ready_for_delivery">آماده تحویل</option>
            <option value="completed">تکمیل شده</option>
            <option value="cancelled">لغو شده</option>
          </select>
          <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {pagedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-xs font-bold text-slate-500">
          <Wrench className="h-8 w-8 text-slate-300 mx-auto mb-2" />
          در این بخش هنوز درخواستی ثبت نشده است.
        </div>
      ) : (
        <>
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  {[
                    { field: 'id' as SortField, label: 'شناسه' },
                    { field: 'device_model' as SortField, label: 'مدل دستگاه' },
                    { field: null, label: 'مشتری' },
                    { field: null, label: 'نحوه ارسال' },
                    { field: 'status' as SortField, label: 'وضعیت' },
                    { field: 'estimated_cost' as SortField, label: 'تخمینی' },
                    { field: 'final_cost' as SortField, label: 'نهایی' },
                    { field: 'created_at' as SortField, label: 'تاریخ' },
                    { field: null, label: 'عملیات' },
                  ].map((col, idx) => (
                    <th key={idx} className={`py-3 px-3 text-right font-bold text-slate-500 ${col.field ? 'cursor-pointer hover:text-slate-800 select-none' : ''}`}
                      onClick={() => col.field && handleSort(col.field)}>
                      <div className="flex items-center gap-1">
                        {col.label}
                        {col.field && <SortIcon field={col.field} />}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedItems.map(r => (
                  <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-800">#{r.id}</td>
                    <td className="py-3 px-3 font-bold text-slate-700">{r.device_model}</td>
                    <td className="py-3 px-3">
                      <div className="text-slate-600 font-medium">
                        {r.user ? `${r.user.first_name || ''} ${r.user.last_name || ''}`.trim() || '—' : '—'}
                      </div>
                      <div className="text-[10px] text-slate-400">{r.user?.mobile || ''}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] text-slate-500 font-medium">
                        {DELIVERY_METHOD_LABELS[r.delivery_method]?.label || r.delivery_method}
                      </span>
                    </td>
                    <td className="py-3 px-3">{statusBadge(r.status, r.status_label)}</td>
                    <td className="py-3 px-3 text-amber-600 font-bold">{formatPrice(r.estimated_cost)}</td>
                    <td className="py-3 px-3 text-emerald-600 font-bold">{formatPrice(r.final_cost)}</td>
                    <td className="py-3 px-3 text-slate-500 font-medium">{formatDate(r.created_at)}</td>
                    <td className="py-3 px-3">
                      <button onClick={() => openDetail(r)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-700 hover:border-purple-300 hover:text-purple-700 flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Eye className="h-3.5 w-3.5" /> جزئیات
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:hidden flex flex-col gap-3">
            {pagedItems.map(r => (
              <div key={r.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-slate-800">{r.device_model}</div>
                    <div className="mt-1 text-[10px] text-slate-500">شناسه: #{r.id}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {statusBadge(r.status, r.status_label)}
                    <button onClick={() => openDetail(r)}
                      className="rounded-xl border border-slate-200 bg-white px-3 min-h-[44px] text-[10px] font-bold text-slate-700 hover:border-purple-300 hover:text-purple-700 flex items-center gap-1.5 cursor-pointer">
                      <Eye className="h-3.5 w-3.5" /> جزئیات
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-[10px]">
                  {r.estimated_cost && <span className="text-amber-600 font-bold">تخمینی: {formatPrice(r.estimated_cost)}</span>}
                  {r.final_cost && <span className="text-emerald-600 font-bold">نهایی: {formatPrice(r.final_cost)}</span>}
                  <span className="text-slate-400 font-medium">{formatDate(r.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-[10px] text-slate-500 font-bold">صفحه {safePage} از {totalPages} • مجموع {filtered.length} نتیجه</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage <= 1}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
              <ChevronRight className="h-4 w-4" />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {selectedRepair && (
        <Modal isOpen={detailOpen} onClose={() => { setDetailOpen(false); setEditMode(false); }}
          title={`جزئیات تعمیر #${selectedRepair.id}`}
          subtitle={selectedRepair.device_model}
          size="lg">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {statusBadge(selectedRepair.status, selectedRepair.status_label)}
                {selectedRepair.user && (
                  <span className="text-[10px] text-slate-500 font-medium">
                    {selectedRepair.user.first_name} {selectedRepair.user.last_name} • {selectedRepair.user.mobile}
                  </span>
                )}
              </div>
              <button onClick={() => setEditMode(!editMode)}
                className={`rounded-xl border px-3 py-1.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  editMode ? 'border-orange-200 bg-orange-50 text-orange-700' : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-700'
                }`}>
                {editMode ? <><X className="h-3.5 w-3.5" /> انصراف</> : <><Edit3 className="h-3.5 w-3.5" /> ویرایش</>}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="text-[11px] font-black text-slate-800 mb-3">اطلاعات دستگاه</div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between"><span className="text-slate-500 font-medium">مدل:</span><span className="font-bold text-slate-800">{selectedRepair.device_model}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500 font-medium">سریال:</span><span className="font-bold text-slate-800">{selectedRepair.serial_number || '—'}</span></div>
                  <div className="pt-2 border-t border-slate-50">
                    <span className="text-slate-500 font-medium block mb-1">شرح خرابی:</span>
                    <p className="text-slate-700 font-medium leading-relaxed">{selectedRepair.description}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="text-[11px] font-black text-slate-800 mb-3">اطلاعات ارسال</div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between"><span className="text-slate-500 font-medium">روش:</span><span className="font-bold text-slate-800">{DELIVERY_METHOD_LABELS[selectedRepair.delivery_method]?.label || selectedRepair.delivery_method}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500 font-medium">آدرس:</span><span className="font-bold text-slate-800 text-left max-w-[200px]">{selectedRepair.delivery_address || '—'}</span></div>
                  {selectedRepair.delivery_notes && <div className="flex justify-between"><span className="text-slate-500 font-medium">یادداشت:</span><span className="font-bold text-slate-800">{selectedRepair.delivery_notes}</span></div>}
                </div>
              </div>
            </div>

            {editMode ? (
              <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/30 p-4 space-y-4">
                <div className="text-[11px] font-black text-orange-800">ویرایش اطلاعات تعمیر</div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-600">وضعیت جدید</label>
                    <select value={editStatus} onChange={e => setEditStatus(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold outline-none focus:border-orange-500">
                      {Object.entries(STATUS_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-600">هزینه نهایی (ریال)</label>
                    <input type="number" value={editFinalCost} onChange={e => setEditFinalCost(e.target.value)}
                      placeholder="0" min="0"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold outline-none focus:border-orange-500" />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-600">یادداشت مدیریت</label>
                  <textarea rows={2} value={editAdminNote} onChange={e => setEditAdminNote(e.target.value)}
                    placeholder="توضیحات اضافی..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold outline-none focus:border-orange-500 leading-relaxed" />
                </div>
                <button onClick={handleSaveEdits} disabled={saving}
                  className="rounded-xl bg-slate-900 px-5 min-h-[44px] text-[10px] font-bold text-white hover:bg-purple-600 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors">
                  {saving ? <div className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  ذخیره تغییرات
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 p-4">
                  <div className="text-[11px] font-black text-slate-800 mb-3">هزینه‌ها</div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">تخمینی:</span>
                      <span className="font-bold text-amber-600">{formatPrice(selectedRepair.estimated_cost)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-medium">نهایی:</span>
                      <span className="font-bold text-emerald-600">{formatPrice(selectedRepair.final_cost)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                      <span className="text-slate-500 font-medium">تأیید کاربر:</span>
                      <span className={`font-bold ${selectedRepair.user_confirmed ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {selectedRepair.user_confirmed ? 'بله' : 'خیر'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 p-4">
                  <div className="text-[11px] font-black text-slate-800 mb-3">اطلاعات تکمیلی</div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500 font-medium">تاریخ ثبت:</span><span className="font-bold text-slate-800">{formatDate(selectedRepair.created_at)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500 font-medium">آخرین بروزرسانی:</span><span className="font-bold text-slate-800">{formatDate(selectedRepair.updated_at)}</span></div>
                    {selectedRepair.confirmed_at && <div className="flex justify-between"><span className="text-slate-500 font-medium">تاریخ تأیید:</span><span className="font-bold text-slate-800">{formatDate(selectedRepair.confirmed_at)}</span></div>}
                    {selectedRepair.admin_note && (
                      <div className="pt-2 border-t border-slate-50">
                        <span className="text-slate-500 font-medium block mb-1">یادداشت مدیریت:</span>
                        <p className="text-slate-700 font-medium">{selectedRepair.admin_note}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {allAttachments.length > 0 && (
              <div className="rounded-2xl border border-slate-100 p-4">
                <div className="text-[11px] font-black text-slate-800 mb-3 flex items-center gap-2">
                  فایل‌های پیوست ({allAttachments.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {allAttachments.map((att, idx) => {
                    const isImage = att.file_type?.startsWith('image/');
                    const fileUrl = resolveImageUrl(att.file_path);
                    return (
                      <button key={att.id}
                        onClick={() => {
                          if (isImage) {
                            setCurrentImageIndex(imageAttachments.findIndex(a => a.id === att.id));
                            setImageModalOpen(true);
                          } else {
                            handleDownloadFile(fileUrl, `فایل_${selectedRepair.id}_${idx + 1}`);
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10px] font-medium text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer">
                        {isImage ? <ImageIcon className="h-3.5 w-3.5 text-blue-500" /> : <File className="h-3.5 w-3.5 text-orange-500" />}
                        <span>فایل {idx + 1}</span>
                        <Download className="h-3 w-3 text-slate-400" />
                      </button>
                    );
                  })}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-2 text-[10px] font-medium text-slate-500 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50/50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? (
                      <div className="h-3.5 w-3.5 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? 'در حال آپلود...' : 'افزودن فایل'}</span>
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleUploadFile} className="hidden" />
                </div>
              </div>
            )}

            {allAttachments.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-[10px] font-medium text-slate-500 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50/50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? (
                      <div className="h-3.5 w-3.5 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? 'در حال آپلود...' : 'افزودن فایل پیوست'}</span>
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={handleUploadFile} className="hidden" />
                  <span className="text-[10px] text-slate-400 font-medium">JPEG, PNG, WEBP, PDF — حداکثر ۵ مگابایت</span>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-100 p-4">
              <div className="text-[11px] font-black text-slate-800 mb-3">تغییر سریع وضعیت</div>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const VALID_TRANSITIONS: Record<string, string[]> = {
                    submitted: ['under_review', 'quoted', 'cancelled'],
                    under_review: ['quoted', 'cancelled'],
                    quoted: ['cancelled'],
                    user_confirmed: ['in_progress', 'cancelled'],
                    in_progress: ['ready_for_delivery', 'cancelled'],
                    ready_for_delivery: ['completed', 'cancelled'],
                    completed: [],
                    cancelled: [],
                  };
                  const STATUS_BUTTON_STYLES: Record<string, { label: string; color: string }> = {
                    under_review: { label: 'بررسی', color: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
                    quoted: { label: 'قیمت\u200cدهی', color: 'bg-purple-50 text-purple-700 hover:bg-purple-100' },
                    in_progress: { label: 'شروع تعمیر', color: 'bg-orange-50 text-orange-700 hover:bg-orange-100' },
                    ready_for_delivery: { label: 'آماده تحویل', color: 'bg-teal-50 text-teal-700 hover:bg-teal-100' },
                    completed: { label: 'تکمیل', color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
                    cancelled: { label: 'لغو', color: 'bg-red-50 text-red-700 hover:bg-red-100' },
                  };
                  const allowed = VALID_TRANSITIONS[selectedRepair.status] || [];
                  if (allowed.length === 0) {
                    return <span className="text-[10px] text-slate-400 font-medium">تغییر وضعیت از این حالت مقدور نیست</span>;
                  }
                  return allowed.map(status => {
                    const btn = STATUS_BUTTON_STYLES[status];
                    return (
                      <button key={status}
                        onClick={() => handleStatusUpdate(selectedRepair.id, status)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-[10px] cursor-pointer transition-colors ${btn.color}`}>
                        {btn.label}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {imageModalOpen && imageAttachments.length > 0 && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/90 px-4 py-6" onClick={() => setImageModalOpen(false)}>
          <button onClick={() => setImageModalOpen(false)} className="absolute top-4 left-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 z-10">
            <X className="h-5 w-5" />
          </button>

          {imageAttachments.length > 1 && (
            <>
              <button onClick={e => { e.stopPropagation(); setCurrentImageIndex(i => (i - 1 + imageAttachments.length) % imageAttachments.length); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20">
                <ChevronRight className="h-5 w-5" />
              </button>
              <button onClick={e => { e.stopPropagation(); setCurrentImageIndex(i => (i + 1) % imageAttachments.length); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20">
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="max-w-4xl max-h-[85vh] flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <img
              src={resolveImageUrl(imageAttachments[currentImageIndex]?.file_path)}
              alt={`فایل ${currentImageIndex + 1}`}
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <span className="text-xs font-bold text-white/70">{currentImageIndex + 1} / {imageAttachments.length}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadFile(
                  resolveImageUrl(imageAttachments[currentImageIndex]?.file_path),
                  `تصویر_${selectedRepair.id}_${currentImageIndex + 1}`
                );
              }}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-white/20 flex items-center gap-1 cursor-pointer"
            >
              <Download className="h-3 w-3" /> دانلود
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
