import React, { useState } from 'react';
import { adminApi, getApiErrorMessage } from '../../api';

interface AdminSettingsProps {
  settings: Record<string, string>;
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminSettings({ settings, onRefresh, onError }: AdminSettingsProps) {
  const [localSettings, setLocalSettings] = useState<Record<string, string>>(settings);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    try {
      await adminApi.updateSettings(localSettings);
      setSuccess('تنظیمات با موفقیت ذخیره شد.');
      setTimeout(() => setSuccess(null), 3000);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ذخیره تنظیمات'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm max-w-2xl flex flex-col gap-4">
      <h3 className="text-xs font-black text-slate-800 border-b border-slate-50 pb-3">تنظیمات اصلی سامانه</h3>
      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-xs text-emerald-700 font-bold">{success}</div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-2">
        {Object.entries(localSettings).map(([key, val]) => (
          <div key={key} className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-600 block text-right">{key}</label>
            <input type="text" value={val}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, [key]: e.target.value }))}
              className="rounded-xl border border-slate-200 p-3 text-xs outline-none font-semibold focus:border-purple-500" />
          </div>
        ))}
        <button type="submit" disabled={saving}
          className="rounded-xl bg-purple-600 min-h-[44px] py-3 text-xs font-bold text-white hover:bg-purple-700 cursor-pointer disabled:opacity-50 shadow-md">
          {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
        </button>

      </form>
    </div>
  );
}

