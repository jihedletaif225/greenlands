
// api.ts
// This file will contain TypeScript interfaces based on your Django serializers and models.

// --- Enums/String Literal Unions for Choices ---

export type UserRole = 'ADMIN' | 'VENDOR' | 'AFFILIATE' | 'CUSTOMER';

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'FAILED';

export type PaymentMethod = 'STRIPE' | 'COD'; // Add 'CHECK' if you re-enable it

export type AffiliateReferralStatus =
  | 'PENDING'
  | 'COMPLETED'
  | 'APPROVED'
  | 'PAID'
  | 'CANCELLED';

// --- User and Profile Types (from users/serializers.py) ---

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  affiliate_code: string | null;
}

export interface Profile {
  user: User; // Nested User object
  bio: string | null;
  image: string | null; // Assuming image is a URL string
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

// --- Product, Category, Brand, Image Types (from products/serializers.py) ---

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
}

export interface ProductImage {
  id: number;
  image: string; // URL from CloudinaryField
  image_url: string | null; // SerializerMethodField result
  alt_text: string | null;
  order: number;
}

export interface Product {
  id: number;
  vendor: number; // Assuming vendor is User ID for now, or User object if serialized differently
  title: string;
  slug: string; // Add the slug property
  description: string | null;
  sku: string | null;
  price: string; // DecimalFields are typically strings in JSON
  sale_price: string | null;
  stock: number;
  is_active: boolean;
  affiliate_enabled: boolean;
  weight: string | null;
  length: string | null;
  width: string | null;
  height: string | null;
  category: Category | null; // Nested Category object
  brand: Brand | null; // Nested Brand object
  images: ProductImage[];
  tags: string[]; // From TagListSerializerField
  created_at: string; // DateTimeField as ISO string
  updated_at: string; // DateTimeField as ISO string
  affiliate_commission_rate: string | null;
}

// For Product creation/update, you might need a different type
// if category_id and brand_id are used as numbers for writing.
export interface ProductWritePayload {
  title: string;
  description?: string | null;
  sku?: string | null;
  price: string;
  sale_price?: string | null;
  stock?: number;
  is_active?: boolean;
  affiliate_enabled?: boolean;
  weight?: string | null;
  length?: string | null;
  width?: string | null;
  height?: string | null;
  category_id?: number | null;
  brand_id?: number | null;
  tags?: string[];
  affiliate_commission_rate?: string | null;
  // For images, handling is usually via FormData, not directly in JSON payload
}

// --- Order and OrderItem Types (from orders/serializers.py) ---

export interface OrderItemProduct { // From OrderItemProductSerializer
  id: number;
  title: string;
  price: string;
  sku: string | null;
}

export interface OrderItem { // From OrderItemSerializer
  id: number;
  product: OrderItemProduct | null; // Product can be null if set_null
  quantity: number;
  price: string;
  product_title: string;
  item_total: string;
}

export interface CustomerOrder { // From CustomerOrderSerializer
  id: number;
  user: User | null; // User can be null
  items: OrderItem[];
  total_amount: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  shipping_address: string | null;
  billing_address: string | null;
  phone_number: string | null;
  stripe_payment_intent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckoutItemPayload { // From CheckoutItemSerializer
  product_id: number;
  quantity: number;
}

export interface CreateOrderPayload { // From CreateOrderSerializer
  payment_method: PaymentMethod;
  items: CheckoutItemPayload[];
  shipping_address: string;
  billing_address?: string | null;
  phone_number: string;
}

export interface VendorOrderItem { // From VendorOrderItemSerializer
  id: number;
  product_title: string;
  product_sku: string | null;
  product_image_url: string | null;
  quantity: number;
  price: string;
  item_total: string;
}

export interface VendorOrder { // From VendorOrderSerializer
  id: number;
  created_at: string;
  status: OrderStatus;
  shipping_address: string | null;
  phone_number: string | null;
  payment_method: PaymentMethod;
  customer_id: number | null;
  customer_name: string | null;
  items: VendorOrderItem[];
  vendor_total_amount: string;
}

export interface AdminOrder extends CustomerOrder { // AdminOrderSerializer inherits and adds/modifies
  // status is writable for admin, but the type remains OrderStatus
  // shipping_address is potentially writable
}

// --- Affiliate Types (from affiliates/serializers.py) ---

export interface AffiliateReferral { // From AffiliateReferralSerializer
  id: number;
  commission_amount: string;
  status: AffiliateReferralStatus; // Display name
  created_at: string;
}

export interface AffiliateStats { // From AffiliateStatsSerializer
  affiliate_code: string;
  referral_link_base: string;
  total_referrals: number;
  pending_commission: string;
  approved_commission: string;
  paid_commission: string;
  referrals: AffiliateReferral[];
}

export interface AdminAffiliateReferral { // From AdminAffiliateReferralSerializer
  id: number;
  affiliate: User | null;
  referred_user: User | null;
  order: number | null; // PrimaryKeyRelatedField
  commission_amount: string;
  status: AffiliateReferralStatus; // Writable by admin
  created_at: string;
  updated_at: string;
}

// --- General Purpose Types ---

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface OrderCreateResponse { // For the response after creating an order
  order_id: number;
  stripe_checkout_url?: string | null; // Optional, only if payment_method is STRIPE
  message?: string; // Optional success message
}