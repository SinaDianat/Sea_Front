import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeView from './components/HomeView';
import ShopView from './components/ShopView';
import ProductDetailView from './components/ProductDetailView';
import RepairsView from './components/RepairsView';
import CartCheckoutView from './components/CartCheckoutView';
import UserAccountView from './components/UserAccountView';
import AdminView from './components/AdminView';
import AboutView from './components/AboutView';
import ContactView from './components/ContactView';
import OrderSuccessView from './components/OrderSuccessView';
import AuthModal from './components/AuthModal';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider, useNotification } from './components/NotificationProvider';
import { cartApi, getApiErrorMessage, setAuthErrorHandler, addGuestCartItem, getGuestCartCount, getPendingAuthState, setPendingAuthState } from './api';

// ─── View Name ↔ URL Path Mapping ─────────────────────────────────
const VIEW_TO_PATH: Record<string, string> = {
  home: '/',
  shop: '/shop',
  'product-detail': '/product/',
  repairs: '/repairs',
  cart: '/cart',
  account: '/account',
  admin: '/admin',
  about: '/about',
  contact: '/contact',
  'order-success': '/order-success',
};

function viewToPath(view: string, id?: number | string): string {
  const base = VIEW_TO_PATH[view];
  if (!base) return '/';
  if (view === 'product-detail' && id != null) {
    return `/product/${id}`;
  }
  return base;
}

function getViewFromPath(pathname: string): string {
  if (pathname.startsWith('/product/')) return 'product-detail';
  const path = pathname.split('?')[0];
  const reverse: Record<string, string> = {
    '/': 'home',
    '/shop': 'shop',
    '/repairs': 'repairs',
    '/cart': 'cart',
    '/account': 'account',
    '/admin': 'admin',
    '/about': 'about',
    '/contact': 'contact',
    '/order-success': 'order-success',
  };
  return reverse[path] || 'home';
}

// ─── Product Detail Route Wrapper reads :id from URL ───────────────
function ProductDetailPage({
  onNavigate,
  onAddToCart,
}: {
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number, quantity: number) => void;
}) {
  const { id } = useParams<{ id: string }>();
  return <ProductDetailView productId={Number(id)} onNavigate={onNavigate} onAddToCart={onAddToCart} />;
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isLoading, refreshAuth, logout } = useAuth();
  const { addNotification } = useNotification();

  const [completedOrder, setCompletedOrder] = useState<any>(() => {
    try {
      const stored = sessionStorage.getItem('last_order');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [cartCount, setCartCount] = useState<number>(0);
  const [cartTrigger, setCartTrigger] = useState<number>(0);
  const [tabTrigger, setTabTrigger] = useState<number>(0);

  // Derive currentView from the browser URL path
  const currentView = getViewFromPath(location.pathname);

  const syncCartCount = useCallback((nextCount?: number) => {
    setCartCount(typeof nextCount === 'number' ? nextCount : getGuestCartCount());
  }, []);

  const handleNavigate = useCallback((view: string, id?: number | string) => {
    // Load order data into state before navigating to order-success
    if (view === 'order-success') {
      try {
        const stored = sessionStorage.getItem('last_order');
        if (stored) setCompletedOrder(JSON.parse(stored));
      } catch {}
    }
    navigate(viewToPath(view, id));
    setCartTrigger(prev => prev + 1);
    setTabTrigger(prev => prev + 1);
    window.scrollTo(0, 0);
  }, [navigate]);

  // ─── Register the auth error handler (thin: only syncs cart) ──
  useEffect(() => {
    syncCartCount(getGuestCartCount());
    setAuthErrorHandler(() => {
      // The interceptor already clears the token.
      // AuthContext handles updating isAuthenticated.
      // Just sync the guest cart count.
      setCartCount(getGuestCartCount());
    });
  }, [syncCartCount]);

  // ─── Handle login success from UserAccountView ─────────────────
  const handleAuthChange = useCallback(() => {
    // Refresh auth state after successful login
    refreshAuth();

    // Check for pending redirect
    const pending = getPendingAuthState();
    setCartTrigger(prev => prev + 1);
    setTabTrigger(prev => prev + 1);
    syncCartCount(getGuestCartCount());

    if (pending?.view) {
      const targetView = pending.view;
      setPendingAuthState(null);
      handleNavigate(targetView);
    }
  }, [refreshAuth, syncCartCount, handleNavigate]);

  const handleAddToCart = useCallback(async (productId: number, quantity = 1) => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      addGuestCartItem(productId, quantity);
      syncCartCount(getGuestCartCount());
      setCartTrigger((prev: number) => prev + 1);
      addNotification('success', 'محصول به سبد خرید اضافه شد.');
      return;
    }

    try {
      await cartApi.addToCart(productId, quantity);
      setCartTrigger((prev: number) => prev + 1);
      addNotification('success', 'محصول به سبد خرید اضافه شد.');
    } catch (e) {
      addNotification('error', getApiErrorMessage(e, 'برای افزودن به سبد خرید ابتدا وارد شوید.'));
      if ((e as any)?.response?.status === 401) {
        addGuestCartItem(productId, quantity);
        syncCartCount(getGuestCartCount());
        setPendingAuthState({ view: 'cart', action: 'checkout' });
        handleNavigate('account');
      }
    }
  }, [syncCartCount, addNotification, handleNavigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafb]">

      <Header
        currentView={currentView}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        setCartCount={setCartCount}
        cartTrigger={cartTrigger}
      />

      <main className="flex-grow mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          {/* ── Public Routes (no auth required) ───────────────── */}
          <Route
            path="/"
            element={<HomeView onNavigate={handleNavigate} onAddToCart={(id) => handleAddToCart(id)} />}
          />
          <Route
            path="/shop"
            element={<ShopView onNavigate={handleNavigate} onAddToCart={(id) => handleAddToCart(id)} />}
          />
          <Route
            path="/product/:id"
            element={<ProductDetailPage onNavigate={handleNavigate} onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/repairs"
            element={<RepairsView onNavigate={handleNavigate} />}
          />
          <Route
            path="/cart"
            element={
              <CartCheckoutView
                onNavigate={handleNavigate}
                cartTrigger={cartTrigger}
                onUpdateCartTrigger={() => setCartTrigger(prev => prev + 1)}
              />
            }
          />
          <Route
            path="/account"
            element={
              <UserAccountView
                onNavigate={handleNavigate}
                tabTrigger={tabTrigger}
                onAuthChange={handleAuthChange}
              />
            }
          />
          <Route
            path="/about"
            element={<AboutView onNavigate={handleNavigate} />}
          />
          <Route
            path="/contact"
            element={<ContactView onNavigate={handleNavigate} />}
          />
          <Route
            path="/order-success"
            element={
              <OrderSuccessView
                orderNumber={completedOrder?.order_number}
                totalAmount={completedOrder?.total_amount}
                onNavigate={handleNavigate}
              />
            }
          />

          {/* ── Protected Routes (auth required) ──────────────── */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminView onNavigate={handleNavigate} />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>

      {/* ─── Auth Modal (rendered at root level, above everything) ── */}
      <AuthModal />

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </NotificationProvider>
  );
}
