import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';

interface AdminSMSProps {
  onError: (msg: string) => void;
}

export default function AdminSMS({ onError }: AdminSMSProps) {
  const [phone, setPhone] = useState('09123456789');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setSuccess(null);
    try {
      await adminApi.sendSms(phone, message);
      setSuccess(`پیامک به ${phone} ارسال شد.`);
      setMessage('');
      setTimeout(() => setSuccess(null), 3500);
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ارسال پیامک'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm max-w-xl flex flex-col gap-4">
      <h3 className="text-xs font-black text-slate-800">ارسال پیامک</h3>
      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-xs text-emerald-700 font-bold">{success}</div>
      )}
      <form onSubmit={handleSend} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-slate-500">شماره موبایل</label>
          <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)}
            className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none text-left font-bold tracking-wider" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-slate-500">متن پیام</label>
          <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
            className="rounded-xl border border-slate-200 p-2.5 text-xs outline-none font-medium" />
        </div>
        <button type="submit" disabled={sending || !message.trim()}
          className="rounded-xl bg-purple-600 min-h-[44px] py-3 text-xs font-bold text-white hover:bg-purple-700 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
          <Send className="h-4 w-4" /> {sending ? 'در حال ارسال...' : 'ارسال پیامک'}
        </button>

      </form>
    </div>
  );
}

