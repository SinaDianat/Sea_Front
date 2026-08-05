import React, { useState, useEffect } from 'react';
import { ShoppingBag, Trash2, Plus, Minus, MapPin, AlertCircle, Tag, CreditCard, Banknote, Check } from 'lucide-react';
import { cartApi, orderApi, discountApi, authApi, resolveImageUrl, handleImageError, getGuestCartItems, updateGuestCartItem, removeGuestCartItem, clearGuestCart, setPendingAuthState, getApiErrorMessage } from '../api';
import type { Cart } from '../types';

interface CartCheckoutViewProps {
  onNavigate: (view: string, id?: number | string) => void;
  cartTrigger: number;
  onUpdateCartTrigger: () => void;
}

const CHECKOUT_FORM_STORAGE_KEY = 'sea_checkout_form';

export default function CartCheckoutView({ onNavigate, cartTrigger, onUpdateCartTrigger }: CartCheckoutViewProps) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [step, setStep] = useState<'cart' | 'shipping' | 'success'>('cart');

  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingFirstName, setShippingFirstName] = useState('');
  const [shippingLastName, setShippingLastName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('online');
  const [discountCode, setDiscountCode] = useState('');
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [discountSuccess, setDiscountSuccess] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const readStoredCheckoutForm = () => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(CHECKOUT_FORM_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  const persistCheckoutForm = () => {
    if (typeof window === 'undefined') return;
    const payload = {
      shippingAddress,
      shippingFirstName,
      shippingLastName,
      shippingPhone,
      paymentMethod,
      discountCode,
    };
    window.localStorage.setItem(CHECKOUT_FORM_STORAGE_KEY, JSON.stringify(payload));
  };

  const clearCheckoutForm = () => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(CHECKOUT_FORM_STORAGE_KEY);
  };

  useEffect(() => {
    const saved = readStoredCheckoutForm();
    if (saved) {
      setShippingAddress(saved.shippingAddress || '');
      setShippingFirstName(saved.shippingFirstName || '');
      setShippingLastName(saved.shippingLastName || '');
      setShippingPhone(saved.shippingPhone || '');
      setPaymentMethod(saved.paymentMethod || 'online');
      setDiscountCode(saved.discountCode || '');
    }
  }, []);

  useEffect(() => {
    persistCheckoutForm();
  }, [shippingAddress, shippingFirstName, shippingLastName, shippingPhone, paymentMethod, discountCode]);

  const fetchCartData = async () => {
    setLoading(true);
    const token = localStorage.getItem('auth_token');

    if (!token) {
      const guestItems = getGuestCartItems();
      const mappedItems = guestItems.map((item, index) => ({
        id: index + 1,
        product_id: item.product_id,
        product_name: `محصول ${item.product_id}`,
        product_price: '0',
        quantity: item.quantity,
        total_price: '0',
        requires_activation: false,
        product: undefined,
      }));
      setCart({ items: mappedItems, total: '0', items_count: mappedItems.reduce((sum, item) => sum + item.quantity, 0) });
      setLoading(false);
      return;
    }

    try {
      const c = await cartApi.getCart();
      setCart(c);

      try {
        const u = await authApi.getProfile();
        setShippingFirstName(u.first_name);
        setShippingLastName(u.last_name);
        setShippingPhone(u.mobile);
      } catch { /* not logged in */ }
    } catch (e) {
      setValidationError(getApiErrorMessage(e, 'برای مشاهده سبد خرید ابتدا وارد شوید.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCartData();
  }, [cartTrigger]);

  const handleUpdateQuantity = async (productId: number, qty: number) => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      if (qty <= 0) {
        removeGuestCartItem(productId);
      } else {
        updateGuestCartItem(productId, qty);
      }
      await fetchCartData();
      onUpdateCartTrigger();
      return;
    }

    try {
      if (qty <= 0) {
        await cartApi.removeItem(productId);
      } else {
        await cartApi.updateItem(productId, qty);
      }
      await fetchCartData();
      onUpdateCartTrigger();
    } catch (e) {
      setValidationError(getApiErrorMessage(e, 'به‌روزرسانی سبد خرید ناموفق بود.'));
    }
  };

  const handleRemoveItem = async (productId: number) => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      removeGuestCartItem(productId);
      await fetchCartData();
      onUpdateCartTrigger();
      return;
    }

    try {
      await cartApi.removeItem(productId);
      await fetchCartData();
      onUpdateCartTrigger();
    } catch (e) {
      setValidationError(getApiErrorMessage(e, 'حذف کالا ناموفق بود.'));
    }
  };

  const handleValidateDiscount = async () => {
    if (!discountCode.trim()) return;
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setDiscountError('برای استفاده از کد تخفیف ابتدا وارد حساب خود شوید.');
      return;
    }
    try {
      setDiscountError(null);
      const currentTotal = cart ? cart.items.reduce((sum, item) => sum + parseInt(item.total_price), 0) : 0;
      const res = await discountApi.validate(discountCode, currentTotal);
      setDiscountAmount(res.discount_amount);
      setDiscountSuccess(`کد تخفیف ${res.discount.code} معتبر است! مبلغ ${res.discount_amount.toLocaleString('fa-IR')} ریال کسر گردید.`);
    } catch (error) {
      setDiscountSuccess(null);
      setDiscountAmount(0);
      setDiscountError(getApiErrorMessage(error, 'کد تخفیف وارد شده معتبر نیست.'));
    }
  };

  const handleProceedToShipping = () => {
    if (!cart || cart.items.length === 0) return;
    setValidationError(null);
    setStep('shipping');
  };

  const handlePlaceOrder = async () => {
    if (isSubmitting || orderSubmitted) return;

    const token = localStorage.getItem('auth_token');
    if (!token) {
      persistCheckoutForm();
      setPendingAuthState({ view: 'cart', action: 'checkout' });
      setValidationError('برای ثبت نهایی سفارش باید وارد حساب خود شوید. اطلاعات شما ذخیره شد.');
      onNavigate('account');
      return;
    }

    if (!shippingAddress.trim()) {
      setValidationError('لطفا آدرس تحویل را وارد کنید.');
      return;
    }
    if (!shippingFirstName.trim() || !shippingLastName.trim()) {
      setValidationError('لطفا نام و نام خانوادگی را وارد کنید.');
      return;
    }
    if (!/^09\d{9}$/.test(shippingPhone.replace(/\s/g, ''))) {
      setValidationError('شماره موبایل گیرنده معتبر نیست. باید با 09 شروع شده و 11 رقم باشد.');
      return;
    }
    setIsSubmitting(true);
    setValidationError(null);
    try {
      const guestItems = getGuestCartItems();
      if (guestItems.length > 0) {
        for (const item of guestItems) {
          try {
            await cartApi.addToCart(item.product_id, item.quantity);
          } catch (syncErr) {
            // Item may already exist in server cart, that's fine
          }
        }
        clearGuestCart();
      }

      const order = await orderApi.checkout({
        shipping_first_name: shippingFirstName,
        shipping_last_name: shippingLastName,
        shipping_phone: shippingPhone,
        shipping_address: shippingAddress,
        payment_method: paymentMethod,
        coupon_code: discountSuccess ? discountCode : undefined,
      });

      setOrderSubmitted(true);

      clearCheckoutForm();
      clearGuestCart();
      onUpdateCartTrigger();

      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('last_order');
        sessionStorage.setItem('last_order', JSON.stringify(order));
      }

      onNavigate('order-success', order.order_number);
    } catch (err: any) {
      setValidationError(getApiErrorMessage(err, 'خطا در ثبت سفارش'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="relative h-14 w-14 mb-5">
          <div className="absolute inset-0 rounded-full border-4 border-orange-100" />
          <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
        </div>
        <span className="text-xs font-bold text-slate-500">در حال دریافت سبد خرید...</span>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center bg-white rounded-[28px] border border-slate-100 font-sans shadow-sm shadow-slate-100/50">
        <div className="h-20 w-20 mb-6 flex items-center justify-center rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/60">
          <ShoppingBag className="h-10 w-10 text-slate-300" />
        </div>
        <h2 className="text-base font-black text-slate-800">سبد خرید شما خالی است!</h2>
        <button onClick={() => onNavigate('shop')} className="mt-6 rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 px-6 py-3 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 transition-all cursor-pointer">
          ورود به فروشگاه
        </button>
      </div>
    );
  }

  const totalPrice = cart.items.reduce((sum, item) => sum + parseInt(item.total_price), 0);
  const finalPrice = Math.max(0, totalPrice - discountAmount);

  return (
    <div className="pb-16 text-right font-sans">

      <div className="mb-8 rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 text-white p-6 sm:p-8 relative overflow-hidden shadow-xl shadow-slate-900/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-1">
          <h1 className="text-base sm:text-xl font-black">تکمیل فرایند خرید</h1>
          <p className="text-[10px] text-slate-400">ارسال کالا با بسته‌بندی ویژه و کوریر اختصاصی</p>
        </div>

        <div className="relative hidden sm:flex items-center gap-2 text-xs">
          <span className={`px-3 py-1.5 rounded-full font-bold transition-colors ${step === 'cart' ? 'bg-gradient-to-l from-orange-600 to-amber-600 text-white shadow-sm' : 'bg-white/5 text-slate-400 border border-white/10'}`}>۱. سبد خرید</span>
          <span className="text-slate-700">←</span>
          <span className={`px-3 py-1.5 rounded-full font-bold transition-colors ${step === 'shipping' ? 'bg-gradient-to-l from-orange-600 to-amber-600 text-white shadow-sm' : 'bg-white/5 text-slate-400 border border-white/10'}`}>۲. ارسال و پرداخت</span>
          <span className="text-slate-700">←</span>
          <span className={`px-3 py-1.5 rounded-full font-bold transition-colors ${step === 'success' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white/5 text-slate-400 border border-white/10'}`}>۳. تایید نهایی</span>
        </div>

        {/* Compact stepper for mobile (< sm) */}
        <div className="relative grid w-full grid-cols-3 gap-1.5 sm:hidden">
          {(['cart', 'shipping', 'success'] as const).map((s, idx) => {
            const labels = ['سبد خرید', 'ارسال و پرداخت', 'تایید نهایی'];
            const isActive = step === s;
            const isDone = (step === 'shipping' && s === 'cart') || step === 'success';
            return (
              <div key={s} className="flex flex-col items-center gap-1.5 min-w-0">
                <div className={`flex items-center justify-center rounded-full transition-all ${
                  isActive
                    ? 'h-7 w-7 bg-gradient-to-l from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/25'
                    : isDone
                    ? 'h-6 w-6 bg-emerald-500/90 text-white'
                    : 'h-6 w-6 bg-white/10 text-slate-400 border border-white/15'
                }`}>
                  {isDone ? <Check className="h-3.5 w-3.5" /> : <span className="text-[10px] font-black">{idx + 1}</span>}
                </div>
                <span className={`text-[9px] font-bold leading-none truncate ${isActive ? 'text-orange-400' : isDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {labels[idx]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {validationError && (
        <div className="mb-6 rounded-xl bg-red-50 border border-red-100 p-4 text-xs font-bold text-red-600 flex items-center gap-2 shadow-sm">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {step === 'cart' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          <div className="lg:col-span-2 rounded-[28px] border border-slate-100 bg-white p-5 sm:p-6 flex flex-col gap-6 shadow-sm shadow-slate-100/50">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-50 pb-3 relative w-fit">
              اقلام سبد خرید
              <span className="absolute -bottom-px right-0 h-0.5 w-8 rounded-full bg-orange-500" />
            </h2>

            <div className="flex flex-col gap-6">
              {cart.items.map((item) => (
                <div key={item.id} className="border-b border-slate-50 pb-6 last:border-0 flex flex-col gap-4">

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="h-16 w-16 overflow-hidden rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-slate-100/50 shrink-0">
                        <img src={resolveImageUrl(item.product?.primary_image)} alt={item.product_name} className="h-full w-full object-cover" referrerPolicy="no-referrer" onError={handleImageError} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xs font-bold text-slate-800 break-words leading-relaxed">{item.product_name}</h3>
                        <span className="text-[10px] text-slate-500 font-semibold">
                          {parseInt(item.product_price).toLocaleString('fa-IR')} ریال × {item.quantity}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end flex-wrap">
                      <div className="flex items-center border border-slate-200 rounded-xl px-2 py-1 bg-slate-50 shrink-0">
                        <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity + 1)} className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 text-slate-600 hover:text-orange-600 transition-colors">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-slate-800">{item.quantity.toLocaleString('fa-IR')}</span>
                        <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity - 1)} className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 text-slate-600 hover:text-orange-600 transition-colors">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-xs font-extrabold text-slate-800 whitespace-nowrap">
                        {parseInt(item.total_price).toLocaleString('fa-IR')} ریال
                      </span>

                      <button onClick={() => handleRemoveItem(item.product_id)} className="rounded-xl p-2.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors shrink-0 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center">
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">

            <div className="rounded-[28px] border border-slate-100 bg-white p-5 flex flex-col gap-3 shadow-sm shadow-slate-100/50">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-orange-500" />
                کد تخفیف دارید؟
              </span>
              <div className="flex gap-2">
                <input
                  id="promo-input"
                  type="text"
                  placeholder="مثال: WELCOME"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all text-center font-bold"
                />
                <button onClick={handleValidateDiscount} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer">
                  اعمال
                </button>
              </div>
              {discountSuccess && <p className="text-[10px] text-emerald-600 font-bold">{discountSuccess}</p>}
              {discountError && <p className="text-[10px] text-red-500 font-bold">{discountError}</p>}
            </div>

            <div className="rounded-[28px] border border-slate-100 bg-white p-5 flex flex-col gap-4 shadow-sm shadow-slate-100/50">
              <h3 className="text-xs font-bold text-slate-950 border-b border-slate-50 pb-2.5 relative w-fit">
                خلاصه فاکتور
                <span className="absolute -bottom-px right-0 h-0.5 w-8 rounded-full bg-orange-500" />
              </h3>

              <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
                <div className="flex items-center justify-between">
                  <span>جمع سبد خرید:</span>
                  <span>{totalPrice.toLocaleString('fa-IR')} ریال</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-emerald-600 font-bold">
                    <span>تخفیف:</span>
                    <span>- {discountAmount.toLocaleString('fa-IR')} ریال</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span>هزینه ارسال:</span>
                  <span className="text-emerald-600 font-bold">رایگان</span>
                </div>

                <div className="border-t border-slate-100 my-1" />

                <div className="flex items-center justify-between text-sm font-black text-slate-900">
                  <span>مبلغ قابل پرداخت:</span>
                  <span className="text-orange-600">{finalPrice.toLocaleString('fa-IR')} ریال</span>
                </div>
              </div>

              <button onClick={handleProceedToShipping} className="w-full rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 py-3.5 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 text-center transition-all mt-2 cursor-pointer">
                ادامه و انتخاب آدرس ←
              </button>
            </div>

          </div>
        </div>
      )}

      {step === 'shipping' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          <div className="lg:col-span-2 rounded-[28px] border border-slate-100 bg-white p-5 sm:p-6 flex flex-col gap-6 shadow-sm shadow-slate-100/50">
            <div>
              <h2 className="text-sm font-bold text-slate-900">مشخصات تحویل گیرنده</h2>
              <p className="text-[11px] text-slate-400 mt-1">لطفا اطلاعات تحویل را وارد کنید.</p>
            </div>

            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">نام <span className="text-red-500">*</span></label>
                  <input type="text" value={shippingFirstName} onChange={(e) => setShippingFirstName(e.target.value)}
                    className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700">نام خانوادگی <span className="text-red-500">*</span></label>
                  <input type="text" value={shippingLastName} onChange={(e) => setShippingLastName(e.target.value)}
                    className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">تلفن همراه <span className="text-red-500">*</span></label>
                <input type="text" value={shippingPhone} onChange={(e) => setShippingPhone(e.target.value)}
                  className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700">آدرس تحویل <span className="text-red-500">*</span></label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-3 h-4.5 w-4.5 text-slate-400" />
                  <textarea rows={3} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="نشانی کامل پستی..."
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50 pr-9 pl-3 py-2.5 text-xs outline-none focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 transition-all font-medium leading-relaxed" />
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-slate-50 pt-4">
                <span className="text-xs font-bold text-slate-800">روش پرداخت</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <div onClick={() => setPaymentMethod('online')}
                    className={`rounded-xl border-2 p-4 flex items-start gap-3 cursor-pointer transition-all ${
                      paymentMethod === 'online' ? 'border-orange-500 bg-gradient-to-br from-orange-50/60 to-amber-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 transition-colors ${
                      paymentMethod === 'online' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <CreditCard className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">پرداخت آنلاین</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">درگاه امن بانکی</span>
                    </div>
                  </div>

                  <div onClick={() => setPaymentMethod('cash')}
                    className={`rounded-xl border-2 p-4 flex items-start gap-3 cursor-pointer transition-all ${
                      paymentMethod === 'cash' ? 'border-orange-500 bg-gradient-to-br from-orange-50/60 to-amber-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 transition-colors ${
                      paymentMethod === 'cash' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <Banknote className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">پرداخت در محل</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">نقدی / کارتخوان</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-100 bg-white p-5 flex flex-col gap-4 shadow-sm shadow-slate-100/50">
            <h3 className="text-xs font-bold text-slate-950 border-b border-slate-50 pb-2.5 relative w-fit">
              خلاصه سفارش
              <span className="absolute -bottom-px right-0 h-0.5 w-8 rounded-full bg-orange-500" />
            </h3>

            <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
              <div className="flex items-center justify-between">
                <span>تعداد اقلام:</span>
                <span>{cart.items.length.toLocaleString('fa-IR')} کالا</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 font-bold">
                  <span>تخفیف:</span>
                  <span>- {discountAmount.toLocaleString('fa-IR')} ریال</span>
                </div>
              )}
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>قابل پرداخت:</span>
                <span>{finalPrice.toLocaleString('fa-IR')} ریال</span>
              </div>
            </div>

            <div className="border-t border-slate-100 my-1" />

            <button onClick={handlePlaceOrder} disabled={isSubmitting || orderSubmitted}
              className="w-full rounded-xl bg-gradient-to-l from-orange-600 to-amber-600 py-3.5 text-xs font-bold text-white hover:shadow-lg hover:shadow-orange-500/25 text-center transition-all disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none cursor-pointer flex items-center justify-center gap-2">
              {isSubmitting && <div className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              {isSubmitting ? 'در حال ثبت سفارش...' : orderSubmitted ? 'سفارش ثبت شد' : 'ثبت سفارش'}
            </button>

            <button onClick={() => setStep('cart')}
              className="w-full rounded-xl border border-slate-200 py-3.5 text-xs font-bold text-slate-500 hover:bg-slate-50 text-center transition-colors cursor-pointer">
              بازگشت به سبد خرید
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
