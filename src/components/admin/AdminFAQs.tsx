import React, { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { FAQItem } from '../../types';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface AdminFAQsProps {
  faqs: FAQItem[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminFAQs({ faqs, onRefresh, onError }: AdminFAQsProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [selected, setSelected] = useState<FAQItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<FAQItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [status, setStatus] = useState(true);

  const openCreate = () => {
    setModalType('create'); setSelected(null);
    setQuestion(''); setAnswer(''); setSortOrder('0'); setStatus(true);
    setModalOpen(true);
  };

  const openEdit = (item: FAQItem) => {
    setModalType('edit'); setSelected(item);
    setQuestion(item.question); setAnswer(item.answer);
    setSortOrder(String(item.sort_order)); setStatus(Boolean(item.status));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = { question, answer, sort_order: Number(sortOrder), status };
      if (modalType === 'create') await adminApi.createFaq(data);
      else if (selected) await adminApi.updateFaq(selected.id, data);
      setModalOpen(false);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ثبت سوال'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteFaq(confirmDelete.id);
      setConfirmDelete(null);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در حذف سوال'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-slate-800">مدیریت سوالات متداول</h3>
        <button onClick={openCreate} className="px-3.5 min-h-[44px] py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
          <Plus className="h-4 w-4" /> سوال جدید
        </button>
      </div>
      <div className="overflow-x-auto mt-2">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 font-bold">
              <th className="pb-3 text-right">پرسش</th>
              <th className="pb-3 text-right">ترتیب</th>
              <th className="pb-3 text-center">وضعیت</th>
              <th className="pb-3 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {faqs.length === 0 ? (
              <tr><td colSpan={4} className="py-10 text-center text-slate-400 text-xs font-bold">هیچ سوالی ثبت نشده است.</td></tr>
            ) : (
              faqs.map(faq => (
                <tr key={faq.id} className="border-b border-slate-50">
                  <td className="py-3.5 font-semibold text-slate-700 max-w-[300px] truncate">{faq.question}</td>
                  <td className="py-3.5 font-bold text-slate-500">{faq.sort_order.toLocaleString('fa-IR')}</td>
                  <td className="py-3.5 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${faq.status ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {faq.status ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button onClick={() => openEdit(faq)} className="px-2 py-1 rounded bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] cursor-pointer">
                        <Edit className="h-3 w-3" /> ویرایش
                      </button>
                      <button onClick={() => setConfirmDelete(faq)} className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] cursor-pointer">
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
        title={modalType === 'create' ? 'سوال جدید' : 'ویرایش سوال'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">پرسش *</label>
            <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">پاسخ *</label>
            <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-medium leading-relaxed" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500">ترتیب *</label>
            <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} required
              className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
          </div>
          <div className="flex items-center gap-2 py-1">
            <input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)}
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
        title="حذف سوال"
        message={`آیا از حذف این سوال اطمینان دارید؟`}
        variant="danger"
        confirmText={isDeleting ? 'در حال حذف...' : 'حذف شود'}
        isLoading={isDeleting}
      />
    </div>
  );
}

