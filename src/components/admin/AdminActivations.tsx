import React, { useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { Activation } from '../../types';

interface AdminActivationsProps {
  activations: Activation[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminActivations({ activations, onRefresh, onError }: AdminActivationsProps) {
  const handleApprove = async (id: number) => {
    try {
      await adminApi.updateActivationStatus(id, 'approved');
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در تایید گارانتی'));
    }
  };

  const handleReject = async (id: number) => {
    try {
      await adminApi.updateActivationStatus(id, 'rejected');
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در رد گارانتی'));
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <h3 className="text-xs font-black text-slate-800">بررسی و تایید گارانتی‌ها</h3>
      {activations.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs font-bold">هیچ درخواست فعال‌سازی ثبت نشده است.</div>
      ) : (
        <div className="flex flex-col gap-5 mt-2">
          {activations.map(act => (
            <div key={act.id} className="rounded-xl border border-slate-100 p-5 flex flex-col gap-4 hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-black text-xs text-slate-900">گارانتی #{act.id}</span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                    act.status === 'approved' || act.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {act.status_label || act.status}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block font-semibold">متقاضی: <span className="text-slate-800">{act.first_name} {act.last_name}</span></span>
                  <span className="text-slate-500 block mt-1 font-semibold">کد ملی: <span className="text-slate-800">{act.national_code}</span></span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">موبایل: <span className="text-slate-800" dir="ltr">{act.mobile}</span></span>
                  <span className="text-slate-500 block mt-1 font-semibold">محصول: <span className="text-slate-800">{act.product?.name || `#${act.product_id}` || '—'}</span></span>
                </div>
              </div>
              {(act.status === 'pending' || act.status === 'submitted' || act.status === 'under_review') && (
                <div className="flex flex-wrap gap-2 justify-start sm:justify-end border-t border-slate-100 pt-3">
                  <button onClick={() => handleApprove(act.id)}
                    className="px-4 min-h-[44px] rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition-colors cursor-pointer flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" /> تایید
                  </button>
                  <button onClick={() => handleReject(act.id)}
                    className="px-4 min-h-[44px] rounded-xl bg-red-50 text-red-600 font-bold text-xs hover:bg-red-100 transition-colors cursor-pointer flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5" /> رد
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

