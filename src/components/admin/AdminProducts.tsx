import React, { useState } from 'react';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { Product, Category } from '../../types';
import Modal from './Modal';
import ConfirmModal from './ConfirmModal';

interface AdminProductsProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminProducts({ products, categories, onRefresh, onError }: AdminProductsProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'create' | 'edit'>('create');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [catId, setCatId] = useState<number>(0);
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [requiresActivation, setRequiresActivation] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive' | 'out_of_stock'>('active');
  const [shortDesc, setShortDesc] = useState('');
  const [desc, setDesc] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => {
    setModalType('create');
    setSelectedProduct(null);
    setName(''); setSlug(''); setCatId(0); setPrice(''); setDiscountPrice('');
    setStock('10'); setRequiresActivation(false); setStatus('active');
    setShortDesc(''); setDesc(''); setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setModalType('edit');
    setSelectedProduct(p);
    setName(p.name); setSlug(p.slug);
    setCatId(p.category?.id || 0); setPrice(p.price);
    setDiscountPrice(p.discount_price || '');
    setStock(String(p.stock)); setRequiresActivation(p.requires_activation);
    setStatus(p.status as any); setShortDesc(p.short_description || '');
    setDesc(''); setImageFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('slug', slug);
      formData.append('category_id', String(catId));
      formData.append('price', price);
      if (discountPrice) formData.append('discount_price', discountPrice);
      formData.append('stock', stock);
      formData.append('requires_activation', requiresActivation ? '1' : '0');
      formData.append('status', status);
      formData.append('short_description', shortDesc);
      formData.append('description', desc);
      if (imageFile) formData.append('primary_image', imageFile);

      if (modalType === 'create') {
        await adminApi.createProduct(formData);
      } else if (selectedProduct) {
        await adminApi.updateProduct(selectedProduct.id, formData);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ثبت محصول'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteProduct(confirmDelete.id);
      setConfirmDelete(null);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در حذف محصول'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-slate-800">مدیریت محصولات</h3>
        <button onClick={openCreate} className="px-3.5 min-h-[44px] py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors">
          <Plus className="h-4 w-4" /> محصول جدید
        </button>
      </div>
      <div className="overflow-x-auto mt-2">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 font-bold">
              <th className="pb-3 text-right">شناسه</th>
              <th className="pb-3 text-right">عنوان</th>
              <th className="pb-3 text-right">قیمت (ریال)</th>
              <th className="pb-3 text-right">موجودی</th>
              <th className="pb-3 text-center">گارانتی</th>
              <th className="pb-3 text-center">وضعیت</th>
              <th className="pb-3 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map(prod => (
              <tr key={prod.id} className="border-b border-slate-50">
                <td className="py-3.5 font-bold text-slate-800">{prod.id}</td>
                <td className="py-3.5 font-semibold text-slate-600">{prod.name}</td>
                <td className="py-3.5 font-bold text-slate-800">{parseInt(prod.price).toLocaleString('fa-IR')}</td>
                <td className="py-3.5 font-bold text-slate-500">{prod.stock.toLocaleString('fa-IR')}</td>
                <td className="py-3.5 text-center font-bold text-slate-600">{prod.requires_activation ? 'بله' : 'خیر'}</td>
                <td className="py-3.5 text-center">
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${prod.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {prod.status_label}
                  </span>
                </td>
                <td className="py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <button onClick={() => openEdit(prod)} className="px-2 py-1 rounded bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] flex items-center gap-0.5 cursor-pointer">
                      <Edit className="h-3 w-3" /> ویرایش
                    </button>
                    <button onClick={() => setConfirmDelete(prod)} className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] flex items-center gap-0.5 cursor-pointer">
                      <Trash2 className="h-3 w-3" /> حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}
          title={modalType === 'create' ? 'ایجاد محصول جدید' : 'ویرایش محصول'}
          subtitle={`پر کردن فیلدهای اجباری (*)`}
          size="lg">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">نام محصول *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">اسلاگ (Slug) *</label>
                <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} required
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold text-left" dir="ltr" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">دسته‌بندی *</label>
                <select value={catId} onChange={(e) => setCatId(Number(e.target.value))} required
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-bold">
                  <option value={0}>انتخاب کنید</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">موجودی *</label>
                <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} required
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">قیمت (ریال) *</label>
                <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500">قیمت با تخفیف (ریال)</label>
                <input type="number" value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-semibold" />
              </div>
            </div>
            <div className="flex items-center gap-2 py-1">
              <input type="checkbox" checked={requiresActivation} onChange={(e) => setRequiresActivation(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500" />
              <label className="text-xs font-bold text-slate-700">فعال‌سازی گارانتی الزامی است</label>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">وضعیت *</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} required
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-bold">
                <option value="active">فعال</option>
                <option value="inactive">غیرفعال</option>
                <option value="out_of_stock">ناموجود</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">تصویر</label>
              <input type="file" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="text-xs font-medium" accept="image/*" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">شرح کوتاه</label>
              <input type="text" value={shortDesc} onChange={(e) => setShortDesc(e.target.value)}
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-medium" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-500">شرح تفصیلی</label>
              <textarea rows={4} value={desc} onChange={(e) => setDesc(e.target.value)}
                className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-purple-500 font-medium" />
            </div>
            <div className="flex flex-wrap gap-3 mt-4 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-5 min-h-[44px] text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">انصراف</button>
              <button type="submit" disabled={submitting}
                className="rounded-xl bg-purple-600 hover:bg-purple-700 px-5 min-h-[44px] text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50">
                {submitting ? 'در حال ذخیره...' : 'تایید و ذخیره'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="حذف محصول"
        message={`آیا از حذف محصول "${confirmDelete?.name}" اطمینان دارید؟ این اقدام قابل بازگشت نیست.`}
        variant="danger"
        confirmText={isDeleting ? 'در حال حذف...' : 'حذف شود'}
        isLoading={isDeleting}
      />
    </div>
  );
}

