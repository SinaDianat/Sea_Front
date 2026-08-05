import React, { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { Category } from '../../types';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface AdminCategoriesProps {
  categories: Category[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminCategories({ categories, onRefresh, onError }: AdminCategoriesProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [selected, setSelected] = useState<Category | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [desc, setDesc] = useState('');
  const [status, setStatus] = useState('active');
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => {
    setModalType('create'); setSelected(null);
    setName(''); setSlug(''); setDesc(''); setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (item: Category) => {
    setModalType('edit'); setSelected(item);
    setName(item.name); setSlug(item.slug); setDesc(item.description || ''); setStatus(item.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = { name, slug, description: desc, status };
      if (modalType === 'create') await adminApi.createCategory(data);
      else if (selected) await adminApi.updateCategory(selected.id, data);
      setModalOpen(false);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ثبت دسته‌بندی'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteCategory(confirmDelete.id);
      setConfirmDelete(null);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در حذف دسته‌بندی'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-slate-800">مدیریت دسته‌بندی‌ها</h3>
        <button onClick={openCreate} className="px-3.5 min-h-[44px] py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
          <Plus className="h-4 w-4" /> دسته‌بندی جدید
        </button>
      </div>
      <div className="overflow-x-auto mt-2">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 font-bold">
              <th className="pb-3 text-right">شناسه</th>
              <th className="pb-3 text-right">نام</th>
              <th className="pb-3 text-right">اسلاگ</th>
              <th className="pb-3 text-center">وضعیت</th>
              <th className="pb-3 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat.id} className="border-b border-slate-50">
                <td className="py-3.5 font-bold text-slate-800">{cat.id}</td>
                <td className="py-3.5 font-semibold text-slate-600">{cat.name}</td>
                <td className="py-3.5 font-medium text-slate-500" dir="ltr">{cat.slug}</td>
                <td className="py-3.5 text-center">
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${cat.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {cat.status_label || cat.status}
                  </span>
                </td>
                <td className="py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <button onClick={() => openEdit(cat)} className="px-2 py-1 rounded bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] cursor-pointer">
                      <Edit className="h-3 w-3" /> ویرایش
                    </button>
                    <button onClick={() => setConfirmDelete(cat)} className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] cursor-pointer">
                      <Trash2 className="h-3 w-3" /> حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        title={modalType === 'create' ? 'دسته‌بندی جدید' : 'ویرایش دسته‌بندی'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">نام *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">اسلاگ (Slug) *</label>
            <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold text-left" dir="ltr" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">توضیحات</label>
            <textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)}
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-medium" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">وضعیت *</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-bold">
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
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
        title="حذف دسته‌بندی"
        message={`آیا از حذف "${confirmDelete?.name}" اطمینان دارید؟`}
        variant="danger"
        confirmText={isDeleting ? 'در حال حذف...' : 'حذف شود'}
        isLoading={isDeleting}
      />
    </div>
  );
}

