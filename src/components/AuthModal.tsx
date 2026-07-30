import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AuthModal() {
  const { showAuthModal, intendedRoute, dismissAuthModal } = useAuth();
  const navigate = useNavigate();

  // ─── ESC key handler ──────────────────────────────────────────
  useEffect(() => {
    if (!showAuthModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissAuthModal();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [showAuthModal, dismissAuthModal]);

  // ─── Body scroll lock ─────────────────────────────────────────
  useEffect(() => {
    if (showAuthModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showAuthModal]);

  const handleBackdropClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      dismissAuthModal();
    }
  }, [dismissAuthModal]);

  const handleLogin = useCallback(() => {
    dismissAuthModal();
    // Navigate to /account which is the login page
    navigate('/account');
  }, [dismissAuthModal, navigate]);

  const handleGoHome = useCallback(() => {
    dismissAuthModal();
    navigate('/');
  }, [dismissAuthModal, navigate]);

  return (
    <AnimatePresence>
      {showAuthModal && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleBackdropClick}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            className="relative w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl shadow-slate-900/20 overflow-hidden"
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Decorative glow */}
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

            {/* ── Close icon (×) ────────────────────────────────── */}
            <button
              onClick={dismissAuthModal}
              className="absolute left-4 top-4 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 z-10"
              aria-label="بستن"
            >
              <X className="h-5 w-5" />
            </button>

            {/* ── Icon / decorative ─────────────────────────────── */}
            <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 ring-1 ring-orange-500/10 shadow-sm">
              <Lock className="h-7 w-7 text-orange-600" strokeWidth={1.75} />
            </div>

            {/* ── Title ─────────────────────────────────────────── */}
            <h2
              id="auth-modal-title"
              className="relative text-center text-lg font-black text-slate-900"
            >
              ورود به حساب کاربری
            </h2>

            {/* ── Message ───────────────────────────────────────── */}
            <p className="relative mt-3 text-center text-sm leading-relaxed text-slate-500">
              برای مشاهده این بخش ابتدا باید وارد حساب کاربری خود شوید.
            </p>

            {/* ── Buttons ───────────────────────────────────────── */}
            <div className="relative mt-6 flex flex-col gap-3">
              <button
                onClick={handleLogin}
                className="w-full rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 py-3 text-sm font-bold text-white transition-all hover:shadow-lg hover:shadow-orange-500/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
              >
                ورود
              </button>
              <button
                onClick={handleGoHome}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}