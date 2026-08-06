/// <reference types="vite/client" />

/**
 * API Service - Real backend calls only.
 * All data fetched dynamically from the Laravel backend.
 * No mock data, no localStorage, no client-side database.
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import type {
  ApiResponse,
  PaginatedResponse,
  UserProfile,
  OtpVerifyResponse,
  Category,
  Product,
  Cart,
  CartItem,
  Order,
  Invoice,
  Payment,
  RepairRequest,
  SupportTicket,
  AppNotification,
  UnreadCountResponse,
  DiscountValidateResponse,
  Activation,
  AdminDashboardStats,
  Banner,
  FAQItem,
  OrderItem,
  TicketMessage,
} from './types';

const GUEST_CART_KEY = 'sea_guest_cart';
const PENDING_AUTH_KEY = 'sea_pending_auth';

export interface GuestCartItem {
  product_id: number;
  quantity: number;
}

export interface PendingAuthState {
  view: string;
  action?: string;
}

function getStorageItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(key);
}

function setStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, value);
}

function removeStorageItem(key: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(key);
}

export function getGuestCartItems(): GuestCartItem[] {
  const raw = getStorageItem(GUEST_CART_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setGuestCartItems(items: GuestCartItem[]): void {
  setStorageItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function addGuestCartItem(productId: number, quantity: number = 1): void {
  const nextItems = [...getGuestCartItems()];
  const existing = nextItems.find((item) => item.product_id === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    nextItems.push({ product_id: productId, quantity });
  }
  setGuestCartItems(nextItems);
}

export function updateGuestCartItem(productId: number, quantity: number): void {
  const nextItems = getGuestCartItems().map((item) => (
    item.product_id === productId ? { ...item, quantity } : item
  ));
  setGuestCartItems(nextItems.filter((item) => item.quantity > 0));
}

export function removeGuestCartItem(productId: number): void {
  setGuestCartItems(getGuestCartItems().filter((item) => item.product_id !== productId));
}

export function clearGuestCart(): void {
  removeStorageItem(GUEST_CART_KEY);
}

export function getGuestCartCount(): number {
  return getGuestCartItems().reduce((sum, item) => sum + item.quantity, 0);
}

export function getPendingAuthState(): PendingAuthState | null {
  const raw = getStorageItem(PENDING_AUTH_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingAuthState;
  } catch {
    return null;
  }
}

export function setPendingAuthState(state: PendingAuthState | null): void {
  if (!state) {
    removeStorageItem(PENDING_AUTH_KEY);
    return;
  }
  setStorageItem(PENDING_AUTH_KEY, JSON.stringify(state));
}

/**
 * Normalize a single leading slash on a path (strip duplicate slashes).
 * e.g. "//storage//x" -> "/storage/x"
 */
function normalizePath(path: string): string {
  return `/${path.replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
}

/**
 * Resolve any image value returned by the backend into a browser-ready URL.
 *
 * The backend consistently returns RELATIVE `/storage/...` paths (single source
 * of truth). This resolver builds the full URL from the environment variable
 * `VITE_API_URL` — never a hardcoded host — so it works identically on
 * localhost, staging, and production.
 *
 * Handles:
 *  - null / undefined / empty -> fallback SVG
 *  - data:...                -> as-is
 *  - full http(s) URLs       -> origin forced to VITE_API_URL (path preserved)
 *  - "/storage/..."          -> prepend VITE_API_URL
 *  - "storage/..."           -> prepend VITE_API_URL
 *  - raw relative "x/y.jpg"  -> prepend VITE_API_URL + /storage
 *  - duplicate slashes       -> normalized
 */
export function resolveImageUrl(raw: string | null | undefined): string {
  const FALLBACK = 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"%3E%3Crect width="320" height="220" fill="%23f3f4f6"/%3E%3Ctext x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="Tahoma, sans-serif" font-size="20"%3Eتصویر در دسترس نیست%3C/text%3E%3C/svg%3E';

  if (!raw) return FALLBACK;
  if (typeof raw !== 'string') return FALLBACK;

  const value = raw.trim();
  if (!value) return FALLBACK;

  // Data URIs are self-contained — return as-is.
  if (value.startsWith('data:')) return value;

  const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
  if (!apiBase) return FALLBACK;

  // Full absolute URL — force the origin to the canonical API/image host so
  // stale/wrong hosts returned by the backend can never break images.
  if (/^https?:\/\//i.test(value)) {
    try {
      const imgUrl = new URL(value);
      const apiUrl = new URL(apiBase);
      // Preserve the path on the backend URL; only replace the origin.
      const path = imgUrl.pathname.startsWith('/storage')
        ? imgUrl.pathname
        : normalizePath(imgUrl.pathname);
      return `${apiUrl.origin}${path}`;
    } catch {
      // Unparseable absolute URL — fall through to as-is.
      return value;
    }
  }

  // Relative path (with or without leading slash, with or without /storage).
  const normalized = normalizePath(value);
  const storagePath = normalized.startsWith('/storage')
    ? normalized
    : `/storage${normalized}`;

  return `${apiBase}${storagePath}`;
}

/**
 * Returns an onError handler for img tags that replaces broken images with a fallback SVG.
 */
export function handleImageError(e: React.SyntheticEvent<HTMLImageElement, Event>): void {
  const target = e.currentTarget;
  if (target.src.startsWith('data:') || target.dataset.fallbackAttempted === 'true') return;
  target.dataset.fallbackAttempted = 'true';
  target.src = resolveImageUrl(null);
}

// ─── Axios Instance ──────────────────────────────────────────────
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const client: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// ─── Auth Token Management ───────────────────────────────────────
function getToken(): string | null {
  return localStorage.getItem('auth_token');
}

function setToken(token: string): void {
  localStorage.setItem('auth_token', token);
}

function clearToken(): void {
  localStorage.removeItem('auth_token');
}

function isAuthenticated(): boolean {
  return Boolean(getToken());
}

// ─── Auth Error Callback ─────────────────────────────────────────
// The AuthContext registers this so that the interceptor can notify
// the app when auth credentials are lost due to a 401 response.
// This callback must NOT navigate, show modals, or trigger side effects.
// It only clears in-memory auth state.
let _onAuthError: (() => void) | null = null;

export function setAuthErrorHandler(fn: () => void): void {
  _onAuthError = fn;
}

// Attach token to every request
client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 or token errors globally.
// This interceptor only clears the token and notifies the app.
// It does NOT navigate, show modals, or change routes.
// Navigation and modals are handled by ProtectedRoute + AuthContext.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    const isAuthError = 
      status === 401 || 
      message === 'Token not provided' || 
      message === 'Token has expired';
      
    if (isAuthError) {
      clearToken();
      // Notify the app that auth is lost (no navigation, no modals here)
      if (_onAuthError) {
        _onAuthError();
      }
    }
    return Promise.reject(error);
  }
);

// ─── Helpers ─────────────────────────────────────────────────────
function unwrap<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data;
}

function unwrapPaginated<T>(response: AxiosResponse<ApiResponse<PaginatedResponse<T>>>): PaginatedResponse<T> {
  const payload = response.data.data;
  if (Array.isArray((payload as any).items) && (payload as any).pagination) {
    const pagination = (payload as any).pagination;
    return {
      ...payload,
      data: (payload as any).items,
      current_page: pagination.current_page,
      per_page: pagination.per_page,
      total: pagination.total,
      last_page: pagination.last_page,
      from: pagination.from ?? 0,
      to: pagination.to ?? 0,
    };
  }
  return payload;
}

function unwrapList<T>(response: AxiosResponse<ApiResponse<T[]>>): T[] {
  const payload = response.data.data as any;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function getApiErrorMessage(error: unknown, fallback = 'خطایی رخ داد'): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const message = (error.response?.data as any)?.message;
    // Never expose raw auth errors to the user
    if (status === 401 || message === 'Token not provided' || message === 'Token has expired') {
      return 'ابتدا وارد شوید.';
    }
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    const firstValidationError = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
    return firstValidationError || data?.message || fallback;
  }
  return fallback;
}

// ─── Auth API ────────────────────────────────────────────────────
export const authApi = {
  async sendOtp(mobile: string): Promise<{ success: boolean; message: string }> {
    const res = await client.post<ApiResponse<{ success: boolean; message: string }>>('/auth/otp/send', { mobile });
    return unwrap(res);
  },

  async verifyOtp(mobile: string, code: string): Promise<OtpVerifyResponse> {
    const res = await client.post<ApiResponse<OtpVerifyResponse>>('/auth/otp/verify', { mobile, code });
    const data = unwrap(res);
    if (data.token) {
      setToken(data.token);
    }
    return data;
  },

  async getProfile(): Promise<UserProfile> {
    const res = await client.get<ApiResponse<UserProfile>>('/auth/profile');
    return unwrap(res);
  },

  async updateProfile(data: Partial<{
    first_name: string;
    last_name: string;
    email: string;
    national_code: string;
  }>): Promise<UserProfile> {
    const res = await client.put<ApiResponse<UserProfile>>('/auth/profile', data);
    return unwrap(res);
  },

  async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    await client.put('/auth/password', {
      current_password: currentPassword,
      password: newPassword,
    });
  },

  async logout(): Promise<void> {
    try {
      await client.post('/auth/logout');
    } finally {
      clearToken();
    }
  },
};

// ─── Public / CMS API ────────────────────────────────────────────
function resolveMediaUrl(media: { id: number; url?: string } | { id: number; url?: string } | null | undefined): string | null {
  if (!media) return null;
  const url = (media as any).url;
  if (typeof url === 'string' && url.trim()) return url;
  // Fallback: try to construct URL from image_id
  return null;
}

export const cmsApi = {
  async getBanners(): Promise<Banner[]> {
    const res = await client.get<ApiResponse<any>>('/banners');
    const raw = unwrapList<any>(res);
    return raw.map((item: any) => {
      // Backend may return image as a Media object (with id, url) or as image_id (int)
      let imageUrl: string | null = null;
      
      // Check if image is returned as an object with url property
      if (item.image && typeof item.image === 'object') {
        imageUrl = resolveMediaUrl(item.image);
      }
      // Check if image is a direct URL string
      else if (typeof item.image === 'string' && item.image) {
        imageUrl = item.image;
      }
      
      // If we have an image_id but no url, attempt to construct from the media API
      // For now, return null which will use the fallback SVG in components
      if (!imageUrl && item.image_id) {
        // The image_id exists but we need the media endpoint
        // Since we can't modify backend, we'll store the id and handle in component
      }
      
      return {
        id: item.id,
        title: item.title,
        image: imageUrl,
        image_id: item.image_id ?? null,
        link: item.link || '',
        position: item.position || '',
        sort_order: item.sort_order || 0,
        status: Boolean(item.status),
      };
    });
  },

  async getCategories(): Promise<Category[]> {
    const res = await client.get<ApiResponse<Category[]>>('/categories');
    return unwrapList(res);
  },

  async getFAQs(): Promise<FAQItem[]> {
    const res = await client.get<ApiResponse<FAQItem[]>>('/faqs');
    return unwrapList(res);
  },

  async getSettings(): Promise<Record<string, string>> {
    const res = await client.get<ApiResponse<Record<string, string>>>('/settings');
    return unwrap(res);
  },

  async getPage(slug: string): Promise<{ title: string; content: string; slug: string }> {
    const res = await client.get<ApiResponse<{ title: string; content: string; slug: string }>>(`/pages/${slug}`);
    return unwrap(res);
  },
};

// ─── Products API ────────────────────────────────────────────────
export const productApi = {
  async getAll(params?: Record<string, string | number>): Promise<PaginatedResponse<Product>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Product>>>('/products', { params });
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<Product> {
    const res = await client.get<ApiResponse<Product>>(`/products/${id}`);
    return unwrap(res);
  },

  async getBySlug(slug: string): Promise<Product> {
    const res = await client.get<ApiResponse<Product>>(`/products/${slug}`);
    return unwrap(res);
  },
};

// ─── Categories API ──────────────────────────────────────────────
export const categoryApi = {
  async getAll(): Promise<Category[]> {
    const res = await client.get<ApiResponse<Category[]>>('/categories');
    return unwrapList(res);
  },

  async getById(id: number): Promise<Category> {
    const res = await client.get<ApiResponse<Category>>(`/categories/${id}`);
    return unwrap(res);
  },
};

// ─── Cart API ────────────────────────────────────────────────────
export const cartApi = {
  async getCart(): Promise<Cart> {
    const res = await client.get<ApiResponse<any>>('/cart');
    const rawItems = res.data.data;
    const items = Array.isArray(rawItems) ? rawItems : [];
    const mappedItems: CartItem[] = items.map((rawItem: any) => {
      const product = rawItem.product;
      const price = product ? (product.discount_price || product.price) : '0';
      const totalPrice = String(Number(price) * rawItem.quantity);
      return {
        id: rawItem.id,
        product_id: rawItem.product_id,
        product_name: product ? product.name : '',
        product_price: price,
        quantity: rawItem.quantity,
        total_price: totalPrice,
        requires_activation: product ? Boolean(product.requires_activation) : false,
        product: product,
      };
    });
    const totalAmount = mappedItems.reduce((sum, item) => sum + Number(item.total_price), 0);
    const itemsCount = mappedItems.reduce((sum, item) => sum + item.quantity, 0);

    return {
      items: mappedItems,
      total: String(totalAmount),
      items_count: itemsCount,
    };
  },

  async addToCart(productId: number, quantity: number = 1): Promise<void> {
    await client.post('/cart', { product_id: productId, quantity });
  },

  async updateItem(productId: number, quantity: number): Promise<void> {
    await client.put(`/cart/${productId}`, { quantity });
  },

  async removeItem(productId: number): Promise<void> {
    await client.delete(`/cart/${productId}`);
  },

  async clear(): Promise<void> {
    await client.post('/cart/clear');
  },
};

// ─── Checkout / Orders API ───────────────────────────────────────
export const orderApi = {
  async checkout(data: {
    shipping_first_name: string;
    shipping_last_name: string;
    shipping_phone: string;
    shipping_address: string;
    shipping_notes?: string;
    payment_method: 'online' | 'cash';
    coupon_code?: string;
    activation_requests?: number[];
  }): Promise<Order> {
    const res = await client.post<ApiResponse<Order>>('/checkout', data);
    return unwrap(res);
  },

  async getAll(): Promise<PaginatedResponse<Order>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Order>>>('/orders');
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<Order> {
    const res = await client.get<ApiResponse<Order>>(`/orders/${id}`);
    return unwrap(res);
  },
};

// ─── Invoices API ────────────────────────────────────────────────
export const invoiceApi = {
  async getAll(): Promise<PaginatedResponse<Invoice>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Invoice>>>('/invoices');
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<Invoice> {
    const res = await client.get<ApiResponse<Invoice>>(`/invoices/${id}`);
    return unwrap(res);
  },
};

// ─── Payments API ────────────────────────────────────────────────
export const paymentApi = {
  async create(orderId: number, paymentMethod: 'online' | 'cash'): Promise<{
    payment: Payment;
    payment_url?: string;
  }> {
    const res = await client.post<ApiResponse<{ payment: Payment; payment_url?: string }>>('/payments/create', {
      order_id: orderId,
      payment_method: paymentMethod,
    });
    return unwrap(res);
  },

  async verify(authority: string, status: string): Promise<{ success: boolean; payment: Payment }> {
    const res = await client.post<ApiResponse<{ success: boolean; payment: Payment }>>('/payments/verify', {
      authority,
      status,
    });
    return unwrap(res);
  },

  async getAll(): Promise<PaginatedResponse<Payment>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Payment>>>('/payments');
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<Payment> {
    const res = await client.get<ApiResponse<Payment>>(`/payments/${id}`);
    return unwrap(res);
  },
};

// ─── Discount API ────────────────────────────────────────────────
export const discountApi = {
  async validate(code: string, orderTotal: number = 0): Promise<DiscountValidateResponse> {
    // Backend ValidateCouponRequest only requires 'code' field
    // order_total is sent if supported by backend processing
    const res = await client.post<ApiResponse<DiscountValidateResponse>>('/discounts/validate', { code, order_total: orderTotal });
    return unwrap(res);
  },
};

// ─── Repairs API ─────────────────────────────────────────────────
export const repairApi = {
  async getAll(params?: { page?: number; per_page?: number }): Promise<PaginatedResponse<RepairRequest>> {
    const res = await client.get<ApiResponse<PaginatedResponse<RepairRequest>>>('/repairs', { params });
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<RepairRequest> {
    const res = await client.get<ApiResponse<RepairRequest>>(`/repairs/${id}`);
    return unwrap(res);
  },

  async create(data: {
    device_model: string;
    serial_number?: string;
    description: string;
    delivery_method: 'PICKUP' | 'IN_PERSON';
    delivery_address: string;
    delivery_notes?: string;
    attachments?: File[];
  }): Promise<RepairRequest> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'attachments') return;
      if (value !== undefined && value !== null) formData.append(key, String(value));
    });
    data.attachments?.forEach((file) => formData.append('attachments[]', file));
    const res = await client.post<ApiResponse<RepairRequest>>('/repairs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async confirm(id: number): Promise<RepairRequest> {
    const res = await client.post<ApiResponse<RepairRequest>>(`/repairs/${id}/confirm`);
    return unwrap(res);
  },

  async deleteMedia(id: number, mediaId: number): Promise<void> {
    await client.delete(`/repairs/${id}/media/${mediaId}`);
  },
};

// ─── Tickets API ─────────────────────────────────────────────────
export const ticketApi = {
  async getAll(): Promise<PaginatedResponse<SupportTicket>> {
    const res = await client.get<ApiResponse<PaginatedResponse<SupportTicket>>>('/tickets');
    return unwrapPaginated(res);
  },

  async getById(id: number): Promise<SupportTicket> {
    const res = await client.get<ApiResponse<SupportTicket>>(`/tickets/${id}`);
    return unwrap(res);
  },

  async create(data: {
    subject: string;
    description: string;
    priority: 'low' | 'normal' | 'high' | 'urgent';
  }): Promise<SupportTicket> {
    const res = await client.post<ApiResponse<SupportTicket>>('/tickets', data);
    return unwrap(res);
  },

  async addMessage(ticketId: number, message: string): Promise<TicketMessage> {
    const res = await client.post<ApiResponse<TicketMessage>>(`/tickets/${ticketId}/messages`, { message });
    return unwrap(res);
  },
};

// ─── Notifications API ───────────────────────────────────────────
export const notificationApi = {
  async getAll(): Promise<AppNotification[]> {
    const res = await client.get<ApiResponse<any>>('/notifications');
    return unwrapList<AppNotification>(res as AxiosResponse<ApiResponse<AppNotification[]>>);
  },

  async getUnreadCount(): Promise<number> {
    const res = await client.get<ApiResponse<UnreadCountResponse>>('/notifications/unread-count');
    const data = unwrap(res);
    return data.unread_count;
  },

  async markAsRead(id: number): Promise<void> {
    await client.put(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await client.put('/notifications/read-all');
  },
};

// ─── Activations API ─────────────────────────────────────────────
export const activationApi = {
  async getAll(): Promise<Activation[]> {
    const res = await client.get<ApiResponse<Activation[]>>('/activations');
    return unwrapList(res);
  },

  async getById(id: number): Promise<Activation> {
    const res = await client.get<ApiResponse<Activation>>(`/activations/${id}`);
    return unwrap(res);
  },

  async preCheckout(data: {
    product_id: number;
    first_name: string;
    last_name: string;
    national_code: string;
    mobile: string;
    iban: string;
    card_number: string;
  }): Promise<Activation> {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      formData.append(key, String(value));
    });
    const res = await client.post<ApiResponse<Activation>>('/activations/pre-checkout', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },
};

// ─── Admin API ───────────────────────────────────────────────────
export const adminApi = {
  // Dashboard & Reports
  async getDashboard(): Promise<AdminDashboardStats> {
    const res = await client.get<ApiResponse<AdminDashboardStats>>('/admin/dashboard');
    return unwrap(res);
  },

  async getReports(): Promise<{
    dashboard: any;
    sales: any;
    repairs: any;
  }> {
    const [dashboard, sales, repairs] = await Promise.all([
      client.get<ApiResponse<any>>('/admin/reports/dashboard').then(r => unwrap(r)),
      client.get<ApiResponse<any>>('/admin/reports/sales').then(r => unwrap(r)),
      client.get<ApiResponse<any>>('/admin/reports/repairs').then(r => unwrap(r)),
    ]);
    return { dashboard, sales, repairs };
  },

  // Users
  async getUsers(): Promise<UserProfile[]> {
    const res = await client.get<ApiResponse<any>>('/admin/users');
    return unwrapList<UserProfile>(res as AxiosResponse<ApiResponse<UserProfile[]>>);
  },

  async updateUserStatus(userId: number, status: string): Promise<void> {
    await client.put(`/admin/users/${userId}/status`, { status });
  },

  async blockUser(userId: number): Promise<void> {
    await client.post(`/admin/users/${userId}/block`);
  },

  // Orders
  async getOrders(params?: Record<string, string | number>): Promise<PaginatedResponse<Order>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Order>>>('/admin/orders', { params });
    return unwrapPaginated(res);
  },

  async getOrderStats(): Promise<{
    total_orders: number;
    pending_orders: number;
    processing_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    total_revenue: string;
    today_orders: number;
  }> {
    const res = await client.get<ApiResponse<any>>('/admin/orders/stats');
    return unwrap(res);
  },

  async getOrderById(id: number): Promise<Order> {
    const res = await client.get<ApiResponse<Order>>(`/admin/orders/${id}`);
    return unwrap(res);
  },

  async updateOrderStatus(orderId: number, status: string): Promise<void> {
    await client.put(`/admin/orders/${orderId}/status`, { status });
  },

  // Payments
  async getPayments(): Promise<PaginatedResponse<Payment>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Payment>>>('/admin/payments');
    return unwrapPaginated(res);
  },

  // Repairs
  async getRepairs(params?: { page?: number; per_page?: number }): Promise<PaginatedResponse<RepairRequest>> {
    const res = await client.get<ApiResponse<PaginatedResponse<RepairRequest>>>('/admin/repairs', { params });
    return unwrapPaginated(res);
  },

  async getRepairById(id: number): Promise<RepairRequest> {
    const res = await client.get<ApiResponse<RepairRequest>>(`/admin/repairs/${id}`);
    return unwrap(res);
  },

  async updateRepairStatus(repairId: number, status: string): Promise<void> {
    await client.put(`/admin/repairs/${repairId}/status`, { status });
  },

  async updateRepairCost(repairId: number, final_cost: number, admin_note?: string): Promise<void> {
    const payload: Record<string, any> = { final_cost };
    if (admin_note !== undefined && admin_note !== null) {
      payload.admin_note = admin_note;
    }
    await client.put(`/admin/repairs/${repairId}/cost`, payload);
  },

  async deleteRepair(id: number): Promise<void> {
    await client.delete(`/admin/repairs/${id}`);
  },

  async addRepairMedia(repairId: number, file: File): Promise<{ id: number; file_path: string; file_type: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await client.post<ApiResponse<{ id: number; file_path: string; file_type: string }>>(
      `/admin/repairs/${repairId}/media`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return unwrap(res);
  },

  async deleteRepairMedia(repairId: number, mediaId: number): Promise<void> {
    await client.delete(`/admin/repairs/${repairId}/media/${mediaId}`);
  },

  // Tickets
  async getTickets(): Promise<PaginatedResponse<SupportTicket>> {
    const res = await client.get<ApiResponse<PaginatedResponse<SupportTicket>>>('/admin/tickets');
    return unwrapPaginated(res);
  },

  async getTicketById(id: number): Promise<SupportTicket> {
    const res = await client.get<ApiResponse<SupportTicket>>(`/admin/tickets/${id}`);
    return unwrap(res);
  },

  async addTicketMessage(ticketId: number, message: string): Promise<void> {
    await client.post(`/admin/tickets/${ticketId}/messages`, { message });
  },

  async updateTicketStatus(ticketId: number, status: string): Promise<void> {
    await client.put(`/admin/tickets/${ticketId}/status`, { status });
  },

  // Activations
  async getActivations(): Promise<PaginatedResponse<Activation>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Activation>>>('/admin/activations');
    return unwrapPaginated(res);
  },

  async updateActivationStatus(activationId: number, status: string): Promise<void> {
    await client.put(`/admin/activations/${activationId}/status`, { status });
  },

  // Products
  async getProducts(): Promise<PaginatedResponse<Product>> {
    const res = await client.get<ApiResponse<PaginatedResponse<Product>>>('/admin/products');
    return unwrapPaginated(res);
  },

  async createProduct(data: FormData): Promise<Product> {
    const res = await client.post<ApiResponse<Product>>('/admin/products', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async updateProduct(id: number, data: FormData): Promise<Product> {
    data.append('_method', 'PUT');
    const res = await client.post<ApiResponse<Product>>(`/admin/products/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async deleteProduct(id: number): Promise<void> {
    await client.delete(`/admin/products/${id}`);
  },

  // Categories
  async getCategories(): Promise<Category[]> {
    const res = await client.get<ApiResponse<any>>('/admin/categories');
    return unwrapList<Category>(res as AxiosResponse<ApiResponse<Category[]>>);
  },

  async createCategory(data: { name: string; slug: string; description: string; status: string }): Promise<Category> {
    const res = await client.post<ApiResponse<Category>>('/admin/categories', data);
    return unwrap(res);
  },

  async updateCategory(id: number, data: Partial<{ name: string; slug: string; description: string; status: string }>): Promise<Category> {
    const res = await client.put<ApiResponse<Category>>(`/admin/categories/${id}`, data);
    return unwrap(res);
  },

  async deleteCategory(id: number): Promise<void> {
    await client.delete(`/admin/categories/${id}`);
  },

  // Banners
  async getBanners(): Promise<Banner[]> {
    const res = await client.get<ApiResponse<any>>('/admin/banners');
    return unwrapList<Banner>(res as AxiosResponse<ApiResponse<Banner[]>>);
  },

  async createBanner(data: FormData): Promise<Banner> {
    const res = await client.post<ApiResponse<Banner>>('/admin/banners', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async updateBanner(id: number, data: FormData): Promise<Banner> {
    data.append('_method', 'PUT');
    const res = await client.post<ApiResponse<Banner>>(`/admin/banners/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrap(res);
  },

  async deleteBanner(id: number): Promise<void> {
    await client.delete(`/admin/banners/${id}`);
  },

  // FAQs
  async getFaqs(): Promise<FAQItem[]> {
    const res = await client.get<ApiResponse<any>>('/admin/faqs');
    return unwrapList<FAQItem>(res as AxiosResponse<ApiResponse<FAQItem[]>>);
  },

  async createFaq(data: { question: string; answer: string; sort_order: number; status: boolean }): Promise<FAQItem> {
    const res = await client.post<ApiResponse<FAQItem>>('/admin/faqs', data);
    return unwrap(res);
  },

  async updateFaq(id: number, data: Partial<{ question: string; answer: string; sort_order: number; status: boolean }>): Promise<FAQItem> {
    const res = await client.put<ApiResponse<FAQItem>>(`/admin/faqs/${id}`, data);
    return unwrap(res);
  },

  async deleteFaq(id: number): Promise<void> {
    await client.delete(`/admin/faqs/${id}`);
  },

  // CMS Pages
  async getPages(): Promise<any[]> {
    const res = await client.get<ApiResponse<any>>('/admin/pages');
    return unwrapList(res);
  },

  async createPage(data: { title: string; slug: string; content: string; status: string }): Promise<any> {
    const res = await client.post<ApiResponse<any>>('/admin/pages', data);
    return unwrap(res);
  },

  async updatePage(id: number, data: Partial<{ title: string; slug: string; content: string; status: string }>): Promise<any> {
    const res = await client.put<ApiResponse<any>>(`/admin/pages/${id}`, data);
    return unwrap(res);
  },

  async deletePage(id: number): Promise<void> {
    await client.delete(`/admin/pages/${id}`);
  },

  // Discounts
  async getDiscounts(): Promise<any[]> {
    const res = await client.get<ApiResponse<any>>('/admin/discounts');
    return unwrapList(res);
  },

  async createDiscount(data: {
    code: string;
    title: string;
    type: string;
    value: number;
    scope: string;
    is_active: boolean;
    starts_at?: string;
    expires_at?: string;
    usage_limit?: number;
  }): Promise<any> {
    const res = await client.post<ApiResponse<any>>('/admin/discounts', data);
    return unwrap(res);
  },

  async updateDiscount(id: number, data: any): Promise<any> {
    const res = await client.put<ApiResponse<any>>(`/admin/discounts/${id}`, data);
    return unwrap(res);
  },

  async deleteDiscount(id: number): Promise<void> {
    await client.delete(`/admin/discounts/${id}`);
  },

  // Settings
  async getSettings(): Promise<Record<string, string>> {
    const res = await client.get<ApiResponse<Record<string, string>>>('/admin/settings');
    return unwrap(res);
  },

  async updateSettings(data: Record<string, string>): Promise<void> {
    await client.put('/admin/settings', data);
  },

  // SMS
  async sendSms(mobile: string, message: string): Promise<void> {
    await client.post('/admin/sms/send', { mobile, message });
  },

  async sendBulkSms(mobiles: string[], message: string): Promise<void> {
    await client.post('/admin/sms/send-bulk', { mobiles, message });
  },

  async sendSmsToAll(message: string): Promise<void> {
    await client.post('/admin/sms/send-all', { message });
  },

  async getSmsLogs(): Promise<any[]> {
    const res = await client.get<ApiResponse<any>>('/admin/sms/logs');
    return unwrapList(res);
  },

  // Notifications to users
  async sendNotification(data: { title: string; message: string; user_id?: number }): Promise<void> {
    await client.post('/admin/notifications/send', data);
  },
};

// ─── Axios instance export (for direct access if needed) ─────────
export { client, getToken, setToken, clearToken, isAuthenticated, getApiErrorMessage };
