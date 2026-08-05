import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ShoppingBag,
  Bell,
  User,
  Menu,
  X,
  Wrench,
  Settings,
  Home,
  Info,
  Phone,
  ChevronLeft
} from 'lucide-react';
import { notificationApi, cartApi, handleImageError } from '../api';
import { useAuth } from '../contexts/AuthContext';
import type { AppNotification } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, id?: number | string) => void;
  cartCount: number;
  setCartCount: React.Dispatch<React.SetStateAction<number>>;
  cartTrigger: number;
}

export default function Header({ currentView, onNavigate, cartCount, setCartCount, cartTrigger }: HeaderProps) {
  const { profile, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // ─── Mobile menu: body scroll-lock ─────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // ─── Mobile menu: ESC to close ─────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen]);

  // ─── Mobile menu: auto-close when resized up to desktop ────────
  useEffect(() => {
    if (!isOpen) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [isOpen]);

  // ─── Mobile menu: auto-close on route change ───────────────────
  const routeKey = React.useMemo(() => currentView, [currentView]);
  useEffect(() => {
    setIsOpen(false);
  }, [routeKey]);

  const fetchHeaderNotifications = async () => {
    if (!isAuthenticated || !profile) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const [notifs, unread] = await Promise.all([
        notificationApi.getAll(),
        notificationApi.getUnreadCount(),
      ]);
      setNotifications(notifs);
      setUnreadCount(unread);

      try {
        const cart = await cartApi.getCart();
        setCartCount(cart.items_count);
      } catch { /* cart may be empty */ }
    } catch (e) {
      // Silently ignore notification fetch errors
    }
  };

  useEffect(() => {
    fetchHeaderNotifications();
    const interval = setInterval(fetchHeaderNotifications, 30000);
    return () => clearInterval(interval);
  }, [currentView, cartTrigger, isAuthenticated, profile]);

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

  const navItems = [
    { id: 'home', label: 'صفحه اصلی', icon: Home, match: (v: string) => v === 'home' },
    { id: 'shop', label: 'خرید کالا', icon: ShoppingBag, match: (v: string) => v === 'shop' || v === 'product-detail' },
    { id: 'repairs', label: 'درخواست تعمیر لوازم', icon: Wrench, match: (v: string) => v === 'repairs' },
    { id: 'about', label: 'درباره ما', icon: Info, match: (v: string) => v === 'about' },
    { id: 'contact', label: 'تماس با ما', icon: Phone, match: (v: string) => v === 'contact' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-100/80 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">

        <div className="flex items-center gap-2 md:hidden">
          <button
            id="mobile-menu-btn"
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100/80 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <div className="flex items-center gap-9">
          <div
            onClick={() => onNavigate('home')}
            className="flex cursor-pointer items-center gap-2.5 group"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/25 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Wrench className="h-5 w-5" />
            </div>
            <div className="flex min-w-0 flex-col leading-none">
              <span className="truncate text-lg font-extrabold tracking-tight bg-gradient-to-l from-slate-900 to-slate-600 bg-clip-text text-transparent">
                SEA
              </span>
              <span className="mt-1 hidden truncate rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 sm:inline-block w-fit">
                سانیار ارتباطات آرنا
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {navItems.map((item) => {
              const active = item.match(currentView);
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => onNavigate(item.id)}
                  className={`relative px-3.5 py-2 rounded-xl transition-all duration-200 ${
                    active ? 'text-orange-600 font-bold' : 'text-slate-600 hover:text-orange-500'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 rounded-xl bg-orange-50 border border-orange-100"
                      transition={{ type: 'spring', duration: 0.5 }}
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </button>
              );
            })}
            {profile?.role === 'admin' && (
              <button
                id="nav-admin"
                onClick={() => onNavigate('admin')}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 mr-1 text-xs font-bold border transition-all duration-200 ${
                  currentView === 'admin'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/25'
                    : 'text-purple-600 border-purple-200/60 hover:bg-purple-50'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                مدیریت سیستم
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">

          <div className="relative">
            <button
              id="btn-notifications"
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="relative rounded-xl p-2.5 text-slate-500 transition-colors duration-200 hover:bg-slate-100/80 hover:text-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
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
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="absolute left-0 sm:left-auto right-0 mt-2.5 w-[calc(100vw-2rem)] max-w-[calc(100vw-1rem)] sm:max-w-none sm:w-80 rounded-2xl border border-slate-100 bg-white/95 backdrop-blur-xl p-2 shadow-2xl shadow-slate-900/10 z-20"
                  >
                    <div className="flex items-center justify-between border-b border-slate-50 px-3 py-2.5 text-xs">
                      <span className="font-bold text-slate-800">اعلان‌های اخیر {unreadCount > 0 && (
                        <span className="text-orange-600">({unreadCount} خوانده نشده)</span>
                      )}</span>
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
                        <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                          <Bell className="h-6 w-6 text-slate-200" />
                          هیچ اعلانی یافت نشد.
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => setShowNotifDropdown(false)}
                            className={`flex flex-col gap-1 border-b border-slate-50 px-3 py-2.5 rounded-lg transition-colors hover:bg-slate-50 cursor-pointer ${
                              !notif.is_read ? 'bg-orange-50/30' : ''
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
            className="relative flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-2.5 text-orange-600 transition-all duration-200 hover:shadow-sm hover:shadow-orange-500/10 border border-orange-100/50 min-h-[44px]"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="hidden text-xs font-bold sm:inline">سبد خرید</span>
            {cartCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-600 text-[11px] font-extrabold text-white shadow-sm">
                {cartCount}
              </span>
            )}
          </button>

          <button
            id="btn-account"
            onClick={() => onNavigate('account')}
            className="flex items-center gap-2 rounded-xl border border-slate-200/70 px-2 sm:px-3 py-2 transition-all duration-200 hover:border-orange-200 hover:bg-orange-50/30 cursor-pointer min-h-[44px]"
          >
            <div className="h-6.5 w-6.5 overflow-hidden rounded-full bg-slate-100 ring-2 ring-white shadow-sm shrink-0">
              {profile ? (
                <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-orange-400 to-orange-600 text-white text-xs font-bold">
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

{/* ── Mobile menu (portaled to <body> to escape the header's
             `backdrop-filter` containing block, which would otherwise
             collapse `position: fixed` heights/insets to the 68px header) ── */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setIsOpen(false)}
                  className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                  role="dialog"
                  aria-modal="true"
                  aria-label="منوی موبایل"
                  className="fixed top-0 right-0 z-[80] h-dvh max-h-dvh w-[calc(100vw-2rem)] sm:w-80 bg-white p-6 shadow-2xl flex flex-col md:hidden"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-5 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 text-white">
                        <Wrench className="h-4 w-4" />
                      </div>
                      <span className="text-base font-extrabold text-slate-800">منوی SEA</span>
                    </div>
                    <button onClick={() => setIsOpen(false)} aria-label="بستن منو" className="flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 min-w-[44px] min-h-[44px]">
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 py-6 flex-1 overflow-y-auto overscroll-contain min-h-0">
                    {navItems.map((item) => {
                      const active = item.match(currentView);
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => { onNavigate(item.id); setIsOpen(false); }}
                          className={`flex items-center justify-between text-right font-medium text-sm p-3 rounded-xl transition-colors ${
                            active ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4" />
                            {item.label}
                          </span>
                          <ChevronLeft className="h-3.5 w-3.5 opacity-40" />
                        </button>
                      );
                    })}
                    <button onClick={() => { onNavigate('account'); setIsOpen(false); }}
                      className={`flex items-center justify-between text-right font-medium text-sm p-3 rounded-xl transition-colors ${
                        currentView === 'account' ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}>
                      <span className="flex items-center gap-2.5">
                        <User className="h-4 w-4" />
                        حساب کاربری من
                      </span>
                      <ChevronLeft className="h-3.5 w-3.5 opacity-40" />
                    </button>
                    {profile?.role === 'admin' && (
                      <button onClick={() => { onNavigate('admin'); setIsOpen(false); }}
                        className="flex items-center gap-2.5 text-right font-bold text-sm p-3 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors mt-4">
                        <Settings className="h-4 w-4 text-purple-600" />
                        پنل مدیریت سیستم
                      </button>
                    )}
                  </div>

                  {profile && (
                    <div className="border-t border-slate-100 pt-4 flex items-center gap-3 shrink-0">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold shadow-sm">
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
          </AnimatePresence>,
          document.body
        )}
    </header>
  );
}
