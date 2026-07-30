import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi, getToken, setToken, clearToken, setAuthErrorHandler } from '../api';
import type { UserProfile } from '../types';

// ─── Types ───────────────────────────────────────────────────────
export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  profile: UserProfile | null;
  showAuthModal: boolean;
  intendedRoute: string;
}

interface AuthContextValue extends AuthState {
  /** Called after successful login (token already set in localStorage) */
  refreshAuth: () => Promise<void>;
  /** Logout: clear token, clear state, redirect */
  logout: () => Promise<void>;
  /** Called by ProtectedRoute when an unauthenticated user accesses a protected page */
  requireAuth: (route: string) => void;
  /** Dismiss the auth modal */
  dismissAuthModal: () => void;
}

// ─── Context ─────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

// ─── Provider ────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    profile: null,
    showAuthModal: false,
    intendedRoute: '/',
  });

  // ─── Refs ─────────────────────────────────────────────────────
  // Prevent duplicate modal triggers from simultaneous 401s
  const authModalShownRef = useRef(false);
  // Track whether we've seen a token (to avoid re-triggering modal on 401)
  const hasTokenRef = useRef(!!getToken());
  // Track if the initial auth check has completed
  const initialCheckDoneRef = useRef(false);

  // ─── Check auth: fetch profile if token exists ────────────────
  const checkAuth = useCallback(async (isInitial = false) => {
    const token = getToken();
    if (!token) {
      hasTokenRef.current = false;
      setState(prev => ({
        ...prev,
        isAuthenticated: false,
        isLoading: isInitial ? false : prev.isLoading,
        profile: null,
      }));
      if (isInitial) initialCheckDoneRef.current = true;
      return;
    }

    try {
      const profile = await authApi.getProfile();
      hasTokenRef.current = true;
      setState(prev => ({
        ...prev,
        isAuthenticated: true,
        isLoading: false,
        profile,
        // Don't show modal if we're now authenticated
        showAuthModal: false,
      }));
      if (isInitial) initialCheckDoneRef.current = true;
    } catch {
      // Token is invalid/expired — clear it
      clearToken();
      hasTokenRef.current = false;
      setState(prev => ({
        ...prev,
        isAuthenticated: false,
        isLoading: isInitial ? false : prev.isLoading,
        profile: null,
      }));
      if (isInitial) initialCheckDoneRef.current = true;
    }
  }, []);

  // ─── Initial auth check on mount ──────────────────────────────
  useEffect(() => {
    checkAuth(true);
  }, [checkAuth]);

  // ─── Wire up the auth error handler from the axios interceptor ─
  // This is called when a 401 response is received.
  // It does NOT show the modal — that's the ProtectedRoute's job.
  // It only clears in-memory auth state.
  useEffect(() => {
    setAuthErrorHandler(() => {
      hasTokenRef.current = false;
      setState(prev => ({
        ...prev,
        isAuthenticated: false,
        profile: null,
        // Don't show modal here — ProtectedRoute handles that
      }));
    });
  }, []);

  // ─── Refresh auth (called after login) ─────────────────────────
  const refreshAuth = useCallback(async () => {
    await checkAuth(false);
    // Clear the modal flag so the user can navigate freely
    authModalShownRef.current = false;
  }, [checkAuth]);

  // ─── Logout ────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if logout API fails, clear local state
    } finally {
      clearToken();
      hasTokenRef.current = false;
      authModalShownRef.current = false;
      setState({
        isAuthenticated: false,
        isLoading: false,
        profile: null,
        showAuthModal: false,
        intendedRoute: '/',
      });
    }
  }, []);

  // ─── Require auth (called by ProtectedRoute) ───────────────────
  const requireAuth = useCallback((route: string) => {
    // If already authenticated, do nothing
    if (state.isAuthenticated) return;

    // Prevent duplicate modals from simultaneous renders
    if (authModalShownRef.current) return;
    authModalShownRef.current = true;

    setState(prev => ({
      ...prev,
      showAuthModal: true,
      intendedRoute: route,
    }));
  }, [state.isAuthenticated]);

  // ─── Dismiss modal ─────────────────────────────────────────────
  const dismissAuthModal = useCallback(() => {
    authModalShownRef.current = false;
    setState(prev => ({
      ...prev,
      showAuthModal: false,
    }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    refreshAuth,
    logout,
    requireAuth,
    dismissAuthModal,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
