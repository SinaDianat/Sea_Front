/**
 * Backend API response types matching Laravel Resource shapes.
 * All fields map directly to what the backend (`Backend-zcode`) returns.
 */

// ─── Shared Wrapper ──────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  items?: T[];
  pagination?: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
  };
  first_page_url?: string;
  from: number;
  last_page: number;
  last_page_url?: string;
  next_page_url?: string | null;
  path?: string;
  per_page: number;
  prev_page_url?: string | null;
  to: number;
  total: number;
}

// ─── Auth ────────────────────────────────────────────────────────
export interface UserProfile {
  id: number;
  mobile: string;
  first_name: string;
  last_name: string;
  national_code: string;
  email: string;
  role: string;
  role_label: string;
  status: string;
  status_label: string;
  mobile_verified_at: string | null;
  last_login_at: string | null;
  created_at: string | null;
}

export interface OtpSendResponse {
  success: boolean;
  message: string;
}

export interface OtpVerifyResponse {
  success: boolean;
  token: string;
  user: UserProfile;
}

// ─── Categories ──────────────────────────────────────────────────
export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  status: string;
  status_label: string;
  created_at: string | null;
}

// ─── Products ────────────────────────────────────────────────────
export interface Product {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  price: string;
  discount_price: string | null;
  final_price: string;
  stock: number;
  requires_activation: boolean;
  status: string;
  status_label: string;
  category: Category | null;
  primary_image: string | null;
  created_at: string | null;
}

// Extended product details from ProductResource when media is loaded
export interface ExtendedProduct extends Product {
  description?: string;
  images?: { id: number; url: string }[];
  specs?: { key: string; value: string }[];
  comments?: { id: number; user_name: string; rating: number; comment: string; date: string; is_verified_purchase: boolean }[];
  brand?: string;
}

// ─── Cart ────────────────────────────────────────────────────────
export interface CartItem {
  id: number;
  product_id: number;
  product_name: string;
  product_price: string;
  quantity: number;
  total_price: string;
  requires_activation: boolean;
  product?: Product;
}

export interface Cart {
  items: CartItem[];
  total: string;
  items_count: number;
}

// ─── Checkout / Order ────────────────────────────────────────────
export type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'success' | 'failed' | 'cancelled';
export type PaymentMethod = 'online' | 'cash';

export interface OrderShipping {
  first_name: string;
  last_name: string;
  phone: string;
  address: string;
  notes: string | null;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_price: string;
  quantity: number;
  total_price: string;
  requires_activation: boolean;
  product_image?: string | null;
}

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  status_label: string;
  payment_status: string;
  payment_status_label: string;
  payment_method: string | null;
  subtotal: string;
  discount_amount: string;
  total_amount: string;
  coupon_used: boolean;
  items_count: number;
  shipping: OrderShipping;
  customer?: {
    id: number;
    first_name: string;
    last_name: string;
    mobile: string;
    email: string | null;
    registration_date: string | null;
    completed_orders_count: number;
    total_spent: number;
  };
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  invoice?: Invoice;
  payment?: Payment;
  activations?: Activation[];
}

// ─── Invoice ─────────────────────────────────────────────────────
export interface InvoiceItem {
  id: number;
  product_name: string;
  unit_price: string;
  quantity: number;
  total_price: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  subtotal: string;
  discount_amount: string;
  total_amount: string;
  status: string;
  status_label: string;
  issued_at: string | null;
  items: InvoiceItem[];
}

// ─── Payment ─────────────────────────────────────────────────────
export interface Payment {
  id: number;
  order_id: number;
  amount: string;
  gateway: string;
  gateway_label: string;
  status: string;
  status_label: string;
  authority: string;
  reference_id: string | null;
  transaction_id: string | null;
  paid_at: string | null;
  created_at: string;
}

// ─── Repairs ─────────────────────────────────────────────────────
export type RepairStatus = 'submitted' | 'under_review' | 'quoted' | 'user_confirmed' | 'in_progress' | 'ready_for_delivery' | 'completed' | 'cancelled';

export const DELIVERY_METHOD_LABELS: Record<string, { label: string; description: string }> = {
  PICKUP: { label: 'ارسال با پیک به مغازه', description: 'پیک برای دریافت دستگاه مراجعه می‌کند' },
  IN_PERSON: { label: 'تحویل حضوری به فروشگاه', description: 'دستگاه را شخصاً به فروشگاه تحویل دهید' },
};

export interface RepairAttachment {
  id: number;
  file_path: string;
  file_type: string;
}

export interface RepairPayment {
  id: number;
  order_id: number;
  amount: string;
  gateway: string;
  gateway_label: string;
  status: string;
  status_label: string;
  authority: string;
  reference_id: string | null;
  transaction_id: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface RepairInvoice {
  id: number;
  invoice_number: string;
  subtotal: string;
  discount_amount: string;
  total_amount: string;
  status: string;
  status_label: string;
  issued_at: string | null;
}

export interface RepairRequest {
  id: number;
  user_id: number;
  device_model: string;
  serial_number: string | null;
  description: string;
  delivery_method: string;
  delivery_address: string;
  delivery_notes: string | null;
  status: RepairStatus;
  status_label: string;
  estimated_cost: string | null;
  final_cost: string | null;
  admin_note?: string | null;
  user_confirmed: boolean;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  attachments: RepairAttachment[];
  user?: UserProfile;
  payment?: RepairPayment;
  invoice?: RepairInvoice;
}

// ─── Tickets ─────────────────────────────────────────────────────
export type TicketStatus = 'open' | 'answered' | 'waiting_for_user' | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface TicketMessage {
  id: number;
  message: string;
  is_admin: boolean;
  created_at: string;
}

export interface SupportTicket {
  id: number;
  subject: string;
  description: string;
  status: TicketStatus;
  status_label: string;
  priority: TicketPriority;
  priority_label: string;
  closed_at: string | null;
  user?: { id: number; first_name: string; last_name: string; mobile: string; role: string };
  messages: TicketMessage[];
  created_at: string;
  updated_at: string;
}

// ─── Notifications ───────────────────────────────────────────────
export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: string | null;
  is_read: boolean;
  data: Record<string, unknown> | null;
  read_at: string | null;
  related_type: string | null;
  related_id: number | null;
  created_at: string;
}

export interface UnreadCountResponse {
  unread_count: number;
}

// ─── Discounts ───────────────────────────────────────────────────
export interface DiscountValidateResponse {
  discount: {
    id: number;
    title: string;
    code: string;
    type: string;
    value: number;
    scope: string;
    usage_limit: number | null;
    used_count: number;
    starts_at: string;
    expires_at: string | null;
    is_active: boolean;
  };
  discount_amount: number;
  final_amount: number;
}

// ─── Activations ─────────────────────────────────────────────────
export type ActivationStatus = 'pending' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'completed' | 'cancelled';

export interface ActivationDocument {
  id: number;
  filename: string;
}

export interface Activation {
  id: number;
  order_id: number | null;
  product_id: number | null;
  order_item_id: number | null;
  first_name: string;
  last_name: string;
  national_code: string;
  mobile: string;
  iban: string;
  card_number: string;
  status: ActivationStatus;
  status_label: string;
  admin_note?: string;
  reviewed_at: string | null;
  created_at: string;
  documents: {
    national_card: ActivationDocument | null;
    birth_certificate: ActivationDocument | null;
    bank_card: ActivationDocument | null;
  };
  product?: Product;
}

// ─── Admin Dashboard ─────────────────────────────────────────────
export interface AdminDashboardStats {
  stats: {
    total_users: number;
    total_orders: number;
    total_revenue: string;
    pending_repairs: number;
    pending_tickets: number;
    pending_activations: number;
    today_sales: string;
    yesterday_sales: string;
    sales_change_percent: number;
  };
  recent_orders: Order[];
  recent_repairs: RepairRequest[];
}

// ─── CMS / Public ────────────────────────────────────────────────
export interface Banner {
  id: number;
  title: string;
  /** URL string when resolved, or null if not available */
  image: string | null;
  /** Optional raw image_id from backend if API returns it instead of URL */
  image_id?: number | null;
  link: string;
  position: string;
  sort_order: number;
  status: boolean;
}

export interface FAQItem {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
  status: boolean;
}

export interface SiteSetting {
  id: number;
  key: string;
  value: string;
}
