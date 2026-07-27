import React, { useState, useEffect } from 'react';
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
import { NotificationProvider, useNotification } from './components/NotificationProvider';
import { cartApi, getApiErrorMessage, setAuthErrorHandler, addGuestCartItem, getGuestCartCount, getPendingAuthState, setPendingAuthState, clearGuestCart } from './api';

function AppContent() {
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [completedOrder, setCompletedOrder] = useState<any>(() => {
    try {
      const stored = sessionStorage.getItem('last_order');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [cartCount, setCartCount] = useState<number>(0);
  const [cartTrigger, setCartTrigger] = useState<number>(0);
  const [tabTrigger, setTabTrigger] = useState<number>(0);
  const { addNotification } = useNotification();

  const syncCartCount = (nextCount?: number) => {
    setCartCount(typeof nextCount === 'number' ? nextCount : getGuestCartCount());
  };

  const handleNavigate = (view: string, id?: number | string) => {
    setCurrentView(view);
    if (view === 'product-detail' && typeof id === 'number') {
      setSelectedProductId(id);
    }
    if (view === 'order-success' && id) {
      try {
        const stored = sessionStorage.getItem('last_order');
        if (stored) setCompletedOrder(JSON.parse(stored));
      } catch {}
    }
    setCartTrigger(prev => prev + 1);
    setTabTrigger(prev => prev + 1);
    window.scrollTo(0, 0);
  };

  // Register global 401 auth error handler
  useEffect(() => {
    syncCartCount(getGuestCartCount());
    setAuthErrorHandler(() => {
      setCartCount(getGuestCartCount());
      addNotification('error', 'ابتدا وارد شوید.');
      setCurrentView('account');
      window.scrollTo(0, 0);
    });
  }, []);

  const handleAddToCart = async (productId: number, quantity = 1) => {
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
  };

  const handleAuthChange = () => {
    const pending = getPendingAuthState();
    setCartTrigger(prev => prev + 1);
    setTabTrigger(prev => prev + 1);
    syncCartCount(getGuestCartCount());

    if (pending?.view) {
      const targetView = pending.view;
      setPendingAuthState(null);
      handleNavigate(targetView);
    }
  };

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

        {currentView === 'home' && (
          <HomeView
            onNavigate={handleNavigate}
            onAddToCart={(id) => handleAddToCart(id)}
          />
        )}

        {currentView === 'shop' && (
          <ShopView
            onNavigate={handleNavigate}
            onAddToCart={(id) => handleAddToCart(id)}
          />
        )}

        {currentView === 'product-detail' && selectedProductId !== null && (
          <ProductDetailView
            productId={selectedProductId}
            onNavigate={handleNavigate}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentView === 'repairs' && (
          <RepairsView
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'cart' && (
          <CartCheckoutView
            onNavigate={handleNavigate}
            cartTrigger={cartTrigger}
            onUpdateCartTrigger={() => setCartTrigger(prev => prev + 1)}
          />
        )}

        {currentView === 'account' && (
          <UserAccountView
            onNavigate={handleNavigate}
            tabTrigger={tabTrigger}
            onAuthChange={handleAuthChange}
          />
        )}

        {currentView === 'admin' && (
          <AdminView onNavigate={handleNavigate} />
        )}

        {currentView === 'about' && (
          <AboutView onNavigate={handleNavigate} />
        )}

        {currentView === 'contact' && (
          <ContactView onNavigate={handleNavigate} />
        )}

        {currentView === 'order-success' && (
          <OrderSuccessView
            orderNumber={completedOrder?.order_number}
            totalAmount={completedOrder?.total_amount}
            onNavigate={handleNavigate}
          />
        )}

      </main>

      <Footer onNavigate={handleNavigate} />

    </div>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <AppContent />
    </NotificationProvider>
  );
}
