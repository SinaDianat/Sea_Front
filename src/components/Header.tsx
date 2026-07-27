import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Bell,
  User,
  Menu,
  X,
  Wrench,
  Settings
} from 'lucide-react';
import { authApi, notificationApi, cartApi, handleImageError } from '../api';
import type { AppNotification, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, id?: number | string) => void;
  cartCount: number;
  setCartCount: React.Dispatch<React.SetStateAction<number>>;
  cartTrigger: number;
}

export default function Header({ currentView, onNavigate, cartCount, setCartCount, cartTrigger }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchHeaderData = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setProfile(null);
        setNotifications([]);
        setUnreadCount(0);
        setCartCount(0);
        return;
      }

      const [u, notifs, unread] = await Promise.all([
        authApi.getProfile(),
        notificationApi.getAll(),
        notificationApi.getUnreadCount(),
      ]);
      setProfile(u);
      setNotifications(notifs);
      setUnreadCount(unread);

      // Fetch cart count
      try {
        const cart = await cartApi.getCart();
        setCartCount(cart.items_count);
      } catch { /* cart may be empty or unauthenticated */ }
    } catch (e) {
      // User not logged in - that's fine
    }
  };

  useEffect(() => {
    fetchHeaderData();
    const interval = setInterval(fetchHeaderData, 30000);
    return () => clearInterval(interval);
  }, [currentView, cartTrigger]);

  const handleMarkAsRead = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await notificationApi.markAsRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleMarkAllRead = async () => {
    await notificationApi.markAllAsRead();
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        <div className="flex items-center gap-2 md:hidden">
          <button
            id="mobile-menu-btn"
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <div className="flex items-center gap-8">
          <div
            onClick={() => onNavigate('home')}
            className="flex cursor-pointer items-center gap-2"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/20">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                SEA
              </span>
              <span className="mr-1.5 hidden rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 sm:inline-block">
                سنیار ارتباطات آرنا
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              id="nav-home"
              onClick={() => onNavigate('home')}
              className={`transition-colors duration-200 hover:text-orange-500 py-1.5 ${currentView === 'home' ? 'text-orange-600 font-bold border-b-2 border-orange-500' : 'text-slate-600'
                }`}
            >
              صفحه اصلی
            </button>
            <button
              id="nav-shop"
              onClick={() => onNavigate('shop')}
              className={`transition-colors duration-200 hover:text-orange-500 py-1.5 ${currentView === 'shop' || currentView === 'product-detail'
                  ? 'text-orange-600 font-bold border-b-2 border-orange-500'
                  : 'text-slate-600'
                }`}
            >
              خرید کالا
            </button>
            <button
              id="nav-repairs"
              onClick={() => onNavigate('repairs')}
              className={`transition-colors duration-200 hover:text-orange-500 py-1.5 ${currentView === 'repairs' ? 'text-orange-600 font-bold border-b-2 border-orange-500' : 'text-slate-600'
                }`}
            >
              درخواست تعمیر لوازم
            </button>
            <button
              id="nav-about"
              onClick={() => onNavigate('about')}
              className={`transition-colors duration-200 hover:text-orange-500 py-1.5 ${currentView === 'about' ? 'text-orange-600 font-bold border-b-2 border-orange-500' : 'text-slate-600'
                }`}
            >
              درباره ما
            </button>
            <button
              id="nav-contact"
              onClick={() => onNavigate('contact')}
              className={`transition-colors duration-200 hover:text-orange-500 py-1.5 ${currentView === 'contact' ? 'text-orange-600 font-bold border-b-2 border-orange-500' : 'text-slate-600'
                }`}
            >
              تماس با ما
            </button>
            {profile?.role === 'admin' && (
              <button
                id="nav-admin"
                onClick={() => onNavigate('admin')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all duration-200 ${currentView === 'admin'
                    ? 'bg-purple-50 text-purple-700 border-purple-200 shadow-sm'
                    : 'text-purple-600 border-purple-200/50 hover:bg-purple-50/50'
                  }`}
              >
                <Settings className="h-3.5 w-3.5" />
                مدیریت سیستم
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">

          <div className="relative">
            <button
              id="btn-notifications"
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="relative rounded-xl p-2.5 text-slate-500 transition-colors duration-200 hover:bg-slate-50 hover:text-slate-800"
            >
              <Bell className="h-5.5 w-5.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowNotifDropdown(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute left-0 mt-2 w-80 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-200/50 z-20"
                  >
                    <div className="flex items-center justify-between border-b border-slate-50 px-3 py-2 text-xs">
                      <span className="font-bold text-slate-800">اعلان‌های اخیر ({unreadCount} خوانده نشده)</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-orange-600 hover:text-orange-700 font-semibold"
                        >
                          خواندم همه
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto py-1">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">هیچ اعلانی یافت نشد.</div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => setShowNotifDropdown(false)}
                            className={`flex flex-col gap-1 border-b border-slate-50 px-3 py-2.5 transition-colors hover:bg-slate-50 cursor-pointer ${!notif.is_read ? 'bg-orange-50/20' : ''
                              }`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span className={`text-xs font-bold ${!notif.is_read ? 'text-orange-900' : 'text-slate-700'}`}>
                                {notif.title}
                              </span>
                              {!notif.is_read && (
                                <button
                                  onClick={(e) => handleMarkAsRead(notif.id, e)}
                                  className="text-[10px] text-orange-600 hover:underline shrink-0"
                                >
                                  علامت خوانده شده
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 leading-relaxed">{notif.message}</p>
                            <span className="text-[9px] text-slate-400 self-end mt-1">{notif.created_at}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button
            id="btn-cart"
            onClick={() => onNavigate('cart')}
            className="relative flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-orange-600 transition-colors duration-200 hover:bg-orange-100"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="hidden text-xs font-bold sm:inline">سبد خرید</span>
            {cartCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-600 text-[11px] font-extrabold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <button
            id="btn-account"
            onClick={() => onNavigate('account')}
            className="flex items-center gap-2 rounded-xl border border-slate-200/80 px-2 sm:px-3 py-2 transition-all duration-200 hover:border-orange-200 hover:bg-orange-50/10 cursor-pointer"
          >
            <div className="h-6 w-6 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-100 shrink-0">
              {profile ? (
                <div className="h-full w-full flex items-center justify-center bg-orange-100 text-orange-600 text-xs font-bold">
                  {profile.first_name?.[0] || profile.mobile?.slice(-2)}
                </div>
              ) : (
                <User className="h-full w-full p-1 text-slate-400" />
              )}
            </div>
            <span className="hidden text-xs font-bold text-slate-700 md:inline max-w-[90px] truncate">
              {profile ? `${profile.first_name} ${profile.last_name}` : 'ورود / ثبت‌نام'}
            </span>
          </button>

        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 z-50 h-full w-72 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <span className="text-base font-extrabold text-slate-800">منوی SEA</span>
                <button onClick={() => setIsOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col gap-4 py-6">
                <button onClick={() => { onNavigate('home'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'home' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>صفحه اصلی</button>
                <button onClick={() => { onNavigate('shop'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'shop' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>خرید کالا (فروشگاه ویژه)</button>
                <button onClick={() => { onNavigate('repairs'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'repairs' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>درخواست تعمیرات لوازم خانگی</button>
                <button onClick={() => { onNavigate('about'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'about' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>درباره ما</button>
                <button onClick={() => { onNavigate('contact'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'contact' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>تماس با ما</button>
                <button onClick={() => { onNavigate('account'); setIsOpen(false); }}
                  className={`flex items-center gap-2 text-right font-medium text-sm p-2 rounded-lg transition-colors ${currentView === 'account' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}>حساب کاربری من</button>
                {profile?.role === 'admin' && (
                  <button onClick={() => { onNavigate('admin'); setIsOpen(false); }}
                    className="flex items-center gap-2 text-right font-bold text-sm p-2 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors mt-6">
                    <Settings className="h-4 w-4 text-purple-600" />
                    پنل مدیریت سیستم
                  </button>
                )}
              </div>

              {profile && (
                <div className="absolute bottom-6 left-6 right-6 border-t border-slate-100 pt-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                    {profile.first_name?.[0] || profile.mobile?.slice(-2)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-slate-800">{profile.first_name} {profile.last_name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{profile.mobile}</p>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
