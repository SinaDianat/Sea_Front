import React from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'success' | 'warning';
  isLoading?: boolean;
}

const variantStyles = {
  danger: {
    icon: AlertCircle,
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    buttonBg: 'bg-red-600 hover:bg-red-700',
  },
  success: {
    icon: CheckCircle2,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700',
  },
  warning: {
    icon: AlertTriangle,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    buttonBg: 'bg-amber-600 hover:bg-amber-700',
  },
};

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'تایید',
  cancelText = 'انصراف',
  variant = 'danger',
  isLoading = false,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const Icon = variantStyles[variant].icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm" onClick={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/10"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
          <h3 className="min-w-0 text-sm font-black text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center justify-center rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 min-w-[44px] min-h-[44px]"
            aria-label="بستن"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="px-4 py-6 text-center sm:px-5">
          <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${variantStyles[variant].iconBg}`}>
            <Icon className={`h-7 w-7 ${variantStyles[variant].iconColor}`} />
          </div>
          <p className="text-xs font-medium text-slate-600 leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:px-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 rounded-xl px-5 py-3 text-xs font-bold text-white transition-colors shadow-md disabled:opacity-50 ${variantStyles[variant].buttonBg}`}
          >
            {isLoading ? 'در حال اجرا...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
