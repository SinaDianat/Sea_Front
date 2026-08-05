import React, { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface DiscountItem {
  id: number;
  title: string;
  code: string;
  type: string;
  value: string;
  scope?: string;
  usage_limit?: number;
  used_count?: number;
  starts_at?: string;
  expires_at?: string;
  is_active: boolean;
  status?: string;
  status_label?: string;
  max_uses?: number;
}

interface AdminDiscountsProps {
  discounts: DiscountItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminDiscounts({ discounts, onRefresh, onError }: AdminDiscountsProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [selected, setSelected] = useState<DiscountItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DiscountItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState('');
  const [title, setTitle] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setModalType('create'); setSelected(null);
    setCode(''); setType('percentage'); setValue(''); setTitle('');
    setMaxUses(''); setExpiresAt(''); setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: DiscountItem) => {
    setModalType('edit'); setSelected(item);
    setCode(item.code); setType(item.type); setValue(item.value); setTitle(item.title);
    setMaxUses(String(item.usage_limit ?? item.max_uses ?? ''));
    setExpiresAt(item.expires_at || '');
    setIsActive(item.is_active);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data: any = {
        code,
        title,
        type,
        value: Number(value),
        scope: 'all',
        is_active: isActive,
      };
      if (!data.starts_at) {
        data.starts_at = new Date().toISOString().split('T')[0];
      }
      if (maxUses) data.usage_limit = Number(maxUses);
      if (expiresAt) data.expires_at = expiresAt;

      if (modalType === 'create') await adminApi.createDiscount(data);
      else if (selected) await adminApi.updateDiscount(selected.id, data);
      setModalOpen(false);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ثبت کوپن'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteDiscount(confirmDelete.id);
      setConfirmDelete(null);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در حذف کوپن'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-slate-800">کدهای تخفیف و کوپن‌ها</h3>
        <button onClick={openCreate} className="px-3.5 min-h-[44px] py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
          <Plus className="h-4 w-4" /> کوپن جدید
        </button>
      </div>
      <div className="overflow-x-auto mt-2">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 font-bold">
              <th className="pb-3 text-right">عنوان</th>
              <th className="pb-3 text-right">کد</th>
              <th className="pb-3 text-right">نوع</th>
              <th className="pb-3 text-right">مقدار</th>
              <th className="pb-3 text-center">وضعیت</th>
              <th className="pb-3 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {discounts.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400 text-xs font-bold">هیچ کوپنی ثبت نشده است.</td></tr>
            ) : (
              discounts.map(disc => (
                <tr key={disc.id} className="border-b border-slate-50">
                  <td className="py-3.5 font-bold text-slate-800">{disc.title}</td>
                  <td className="py-3.5 font-semibold text-purple-700" dir="ltr">{disc.code}</td>
                  <td className="py-3.5 text-slate-500">{disc.type === 'percentage' ? 'درصد' : 'مبلغ ثابت'}</td>
                  <td className="py-3.5 font-extrabold text-slate-800">{parseInt(disc.value).toLocaleString('fa-IR')}</td>
                  <td className="py-3.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${disc.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {disc.is_active ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button onClick={() => openEdit(disc)} className="px-2 py-1 rounded bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] cursor-pointer">
                        <Edit className="h-3 w-3" /> ویرایش
                      </button>
                      <button onClick={() => setConfirmDelete(disc)} className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] cursor-pointer">
                        <Trash2 className="h-3 w-3" /> حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={modalType === 'create' ? 'کوپن تخفیف جدید' : 'ویرایش کوپن تخفیف'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">کد *</label>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} required
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold text-center tracking-widest" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">عنوان *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">نوع *</label>
              <select value={type} onChange={(e) => setType(e.target.value)} required
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-bold">
                <option value="percentage">درصد</option>
                <option value="fixed_amount">مبلغ ثابت</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">مقدار *</label>
              <input type="number" value={value} onChange={(e) => setValue(e.target.value)} required
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">حداکثر استفاده</label>
              <input type="number" value={maxUses} onChange={(e) => setMaxUses(e.target.value)}
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">انقضا (YYYY-MM-DD)</label>
              <input type="text" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} placeholder="2026-12-31"
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold text-center" />
            </div>
          </div>
          <div className="flex items-center gap-2 py-1">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)}
              className="rounded text-purple-600 focus:ring-purple-500" />
            <label className="text-xs font-bold text-slate-700">فعال باشد</label>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-5 min-h-[44px] text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">انصراف</button>
            <button type="submit" disabled={submitting}
              className="rounded-xl bg-purple-600 hover:bg-purple-700 px-5 min-h-[44px] text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50">
              {submitting ? 'در حال ذخیره...' : 'ذخیره'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="حذف کوپن"
        message={`آیا از حذف "${confirmDelete?.title}" اطمینان دارید؟`}
        variant="danger"
        confirmText={isDeleting ? 'در حال حذف...' : 'حذف شود'}
        isLoading={isDeleting}
      />
    </div>
  );
}

