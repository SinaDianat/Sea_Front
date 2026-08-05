import React from 'react';
import { adminApi, getApiErrorMessage } from '../../api';
import type { UserProfile } from '../../types';

interface AdminUsersProps {
  users: UserProfile[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export default function AdminUsers({ users, onRefresh, onError }: AdminUsersProps) {
  const handleStatusToggle = async (userId: number, currentStatus: string) => {
    try {
      await adminApi.updateUserStatus(userId, currentStatus === 'active' ? 'inactive' : 'active');
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در به‌روزرسانی وضعیت'));
    }
  };

  const handleBlock = async (userId: number) => {
    try {
      await adminApi.blockUser(userId);
      await onRefresh();
    } catch (e) {
      onError(getApiErrorMessage(e, 'خطا در بلاک کاربر'));
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <h3 className="text-xs font-bold text-slate-800">مدیریت کاربران</h3>
      {users.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs font-bold">هیچ کاربری یافت نشد.</div>
      ) : (
        <>
          <div className="hidden lg:block overflow-x-auto mt-2">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold">
                  <th className="pb-3 text-right">شناسه</th>
                  <th className="pb-3 text-right">نام</th>
                  <th className="pb-3 text-right">موبایل</th>
                  <th className="pb-3 text-right">نقش</th>
                  <th className="pb-3 text-center">وضعیت</th>
                  <th className="pb-3 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id} className="border-b border-slate-50">
                    <td className="py-3.5 font-bold text-slate-800">{user.id}</td>
                    <td className="py-3.5 font-semibold text-slate-600">{user.first_name} {user.last_name}</td>
                    <td className="py-3.5 font-bold text-slate-500" dir="ltr">{user.mobile}</td>
                    <td className="py-3.5 text-slate-600">{user.role_label}</td>
                    <td className="py-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${user.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                        {user.status_label || user.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => handleStatusToggle(user.id, user.status)}
                          className="px-2 py-1 rounded bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] cursor-pointer">
                          {user.status === 'active' ? 'غیرفعال' : 'فعال'}
                        </button>
                        <button onClick={() => handleBlock(user.id)}
                          className="px-2 py-1 rounded bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] cursor-pointer">بلاک</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:hidden flex flex-col gap-3 mt-2">
            {users.map(user => (
              <div key={user.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-black text-xs text-slate-900 shrink-0">#{user.id}</span>
                    <span className="font-bold text-xs text-slate-700 truncate">
                      {user.first_name} {user.last_name}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] shrink-0 ${
                    user.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {user.status_label || user.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="font-bold text-slate-500" dir="ltr">{user.mobile}</span>
                  <span className="text-slate-600">{user.role_label}</span>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button onClick={() => handleStatusToggle(user.id, user.status)}
                    className="px-3 min-h-[44px] rounded-xl bg-amber-50 text-amber-700 font-bold hover:bg-amber-100 text-[10px] cursor-pointer flex items-center gap-1">
                    {user.status === 'active' ? 'غیرفعال' : 'فعال'}
                  </button>
                  <button onClick={() => handleBlock(user.id)}
                    className="px-3 min-h-[44px] rounded-xl bg-red-50 text-red-700 font-bold hover:bg-red-100 text-[10px] cursor-pointer flex items-center gap-1">بلاک</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

