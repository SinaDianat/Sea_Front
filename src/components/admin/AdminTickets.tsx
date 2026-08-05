import React, { useState } from 'react';
import { Eye, Search, Send, ChevronLeft, ChevronRight, User } from 'lucide-react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { SupportTicket } from '../../types';
import Modal from './Modal';

interface AdminTicketsProps {
  tickets: SupportTicket[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

const PAGE_SIZE = 10;

export default function AdminTickets({ tickets, onRefresh, onError }: AdminTicketsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [statusInputs, setStatusInputs] = useState<Record<number, string>>({});
  const [sending, setSending] = useState(false);

  const filtered = tickets.filter(t => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return t.subject.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openDetail = async (t: SupportTicket) => {
    setSelectedTicket(t);
    setStatusInputs(prev => ({ ...prev, [t.id]: t.status }));
    setDetailOpen(true);
    setReplyText('');
    try {
      const fresh = await adminApi.getTicketById(t.id);
      setSelectedTicket(fresh);
    } catch {
    }
  };

  const handleReply = async (ticketId: number) => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await adminApi.addTicketMessage(ticketId, replyText);
      setReplyText('');
      await onRefresh();
      const fresh = await adminApi.getTicketById(ticketId);
      setSelectedTicket(fresh);
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در ارسال پاسخ'));
    } finally {
      setSending(false);
    }
  };

  const handleStatusUpdate = async (ticketId: number) => {
    const nextStatus = statusInputs[ticketId];
    if (!nextStatus) return;
    try {
      await adminApi.updateTicketStatus(ticketId, nextStatus);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در به‌روزرسانی وضعیت'));
    }
  };

  const statusBadge = (status: string, label: string) => (
    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
      status === 'answered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
      status === 'closed' ? 'bg-slate-100 text-slate-500 border-slate-200' :
      status === 'waiting_for_user' ? 'bg-amber-50 text-amber-700 border-amber-200' :
      'bg-blue-50 text-blue-700 border-blue-200'
    }`}>
      {label}
    </span>
  );

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h3 className="text-xs font-bold text-slate-800">تیکت‌های پشتیبانی</h3>
        <span className="text-[10px] font-bold text-slate-500">{filtered.length} تیکت</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input type="text" placeholder="جستجو در موضوع تیکت..." value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-2.5 text-xs outline-none focus:border-purple-500 focus:bg-white transition-all" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-purple-500">
          <option value="all">همه</option>
          <option value="open">باز</option>
          <option value="answered">پاسخ داده شده</option>
          <option value="waiting_for_user">در انتظار کاربر</option>
          <option value="closed">بسته</option>
        </select>
      </div>

      {pagedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-xs font-bold text-slate-500">
          هیچ تیکتی یافت نشد.
        </div>
      ) : (
        <div className="flex flex-col gap-3 mt-2">
          {pagedItems.map(tkt => (
            <div key={tkt.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-slate-800">{tkt.subject}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-slate-400 font-semibold">{tkt.priority_label}</span>
                    {tkt.user && (
                      <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {tkt.user.first_name} {tkt.user.last_name} • {tkt.user.mobile}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {statusBadge(tkt.status, tkt.status_label)}
                  <button onClick={() => openDetail(tkt)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-700 hover:border-purple-300 hover:text-purple-700 flex items-center gap-1.5 cursor-pointer">
                    <Eye className="h-3.5 w-3.5" /> پاسخ و بررسی
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-2 bg-white rounded-xl p-3 max-h-[100px] overflow-y-auto border border-slate-100">
                {(tkt.messages || []).slice(-2).map((m, idx) => (
                  <div key={idx} className="text-xs flex items-start gap-1.5">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 mt-0.5 ${
                      m.is_admin ? 'bg-purple-100 text-purple-600' : 'bg-orange-100 text-orange-600'
                    }`}>
                      {m.is_admin ? 'ادمین' : 'کاربر'}
                    </span>
                    <span className="text-slate-600 font-medium line-clamp-1">{m.message}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-[10px] text-slate-500 font-bold">صفحه {safePage} از {totalPages}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage <= 1}
              className="rounded-lg border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
              <ChevronRight className="h-4 w-4" />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}
              className="rounded-lg border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {selectedTicket && (
        <Modal isOpen={detailOpen} onClose={() => setDetailOpen(false)}
          title={selectedTicket.subject}
          subtitle={`اولویت: ${selectedTicket.priority_label}`}
          size="lg">
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-black text-slate-900">{selectedTicket.subject}</div>
                  <div className="mt-1 text-[11px] text-slate-500">{selectedTicket.description}</div>
                  {selectedTicket.user && (
                    <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500 font-medium">
                      <User className="h-3 w-3" />
                      <span>{selectedTicket.user.first_name} {selectedTicket.user.last_name}</span>
                      <span className="text-slate-300">|</span>
                      <span>{selectedTicket.user.mobile}</span>
                    </div>
                  )}
                </div>
                {statusBadge(selectedTicket.status, selectedTicket.status_label)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select value={statusInputs[selectedTicket.id] ?? selectedTicket.status}
                onChange={(e) => setStatusInputs(prev => ({ ...prev, [selectedTicket.id]: e.target.value }))}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold outline-none focus:border-purple-500">
                <option value="open">باز</option>
                <option value="answered">پاسخ داده شده</option>
                <option value="waiting_for_user">در انتظار کاربر</option>
                <option value="closed">بسته</option>
              </select>
              <button onClick={() => handleStatusUpdate(selectedTicket.id)}
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-purple-600 cursor-pointer">ثبت وضعیت</button>
            </div>

            <div className="flex flex-col gap-6 rounded-2xl border border-slate-100 bg-white p-5 max-h-[400px] overflow-y-auto scroll-smooth">
              {(selectedTicket.messages || []).length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-6 font-bold">هیچ پیامی وجود ندارد.</div>
              ) : (
                (selectedTicket.messages || []).map((message, idx) => {
                  const isAdmin = message.is_admin;
                  const senderName = isAdmin
                    ? 'مدیر سیستم'
                    : (selectedTicket.user ? `${selectedTicket.user.first_name} ${selectedTicket.user.last_name}` : 'کاربر');
                  const senderRole = isAdmin ? 'مدیر' : 'کاربر';
                  const time = message.created_at 
                    ? new Date(message.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
                    : '';
                  const date = message.created_at
                    ? new Date(message.created_at).toLocaleDateString('fa-IR', { month: 'long', day: 'numeric' })
                    : '';
                  return (
                    <div key={idx} className={`flex flex-col max-w-[85%] ${isAdmin ? 'self-end items-end' : 'self-start items-start'}`}>
                      {/* Sender Info */}
                      <div className={`flex items-center gap-2 mb-1.5 ${isAdmin ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 ring-2 ring-white shadow-sm ${
                          isAdmin ? 'bg-gradient-to-br from-purple-500 to-purple-700 text-white' : 'bg-gradient-to-br from-orange-400 to-orange-600 text-white'
                        }`}>
                          {isAdmin ? 'م' : 'ک'}
                        </div>
                        <div className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-slate-800">{senderName}</span>
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${
                              isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'
                            }`}>
                              {senderRole === 'مدیر' ? 'ادمین' : 'کاربر'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] text-slate-400 font-medium">{date}</span>
                            <span className="text-[9px] text-slate-400 font-mono">{time}</span>
                          </div>
                        </div>
                      </div>
                      {/* Message Bubble */}
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed font-medium shadow-sm max-w-full break-words ${
                        isAdmin
                          ? 'bg-purple-500 text-white rounded-tl-md border border-purple-600'
                          : 'bg-white text-slate-700 rounded-tr-md border border-slate-200 shadow-sm'
                      }`}>
                        <p className="whitespace-pre-wrap">{message.message}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex gap-2">
              <input type="text" placeholder="پاسخ ادمین..." value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-purple-500 font-semibold"
                onKeyDown={(e) => { if (e.key === 'Enter') handleReply(selectedTicket.id); }} />
              <button onClick={() => handleReply(selectedTicket.id)} disabled={sending || !replyText.trim()}
                className="rounded-xl bg-purple-600 px-4 min-h-[44px] text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50 cursor-pointer">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

