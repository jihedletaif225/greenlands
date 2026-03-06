// src/types/index.ts
export * from './api';

/**
 * DOMAIN TYPES
 *
 * All types in this file represent the stable application-wide business model.
 * UI sections, hooks, and state management should strictly use these types.
 */

// ============================================================================
// Core Entities
// ============================================================================

/**
 * Represents the structure of user data, often retrieved from authentication context
 * or API endpoints related to users/profiles.
 */
export interface User {
  /** The unique numeric identifier for the user. */
  id: number;
  /** The primary username for login. */
  username: string;
  /** The user's email address. Ensure API always provides this if needed. */
  email: string; // Made non-optional assuming it's generally required
  /** The user's full name or display name (optional). */
  name?: string;
  /** The role assigned to the user within the platform. */
  role: 'CUSTOMER' | 'VENDOR' | 'AFFILIATE' | 'ADMIN'; // Corrected to uppercase
  /** The unique code assigned if the user is an affiliate. */
  affiliateCode?: string | null;
  /** Affiliate application status - greenland-like model */
  affiliateStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  /** ISO 8601 timestamp string indicating when the user joined. */
  dateJoined?: string;
  // Add other relevant profile fields: profile_picture_url?: string | null;
}

/**
 * Represents a structured address.
 */
export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  // Optional fields:
  // name?: string; // Recipient name
  // company?: string;
  // phone?: string;
}

/**
 * Represents a product category with support for hierarchical structure.
 */
export interface Category {
  /** The unique numeric identifier for the category. */
  id: number;
  /** The display name of the category. */
  name: string;
  /** A URL-friendly identifier for the category. */
  slug: string;
  /** The absolute URL to the category image, if one exists. */
  imageUrl?: string | null;
  /** Parent category information (if this is a subcategory) */
  parent?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  /** Child categories (if this is a parent category) */
  children?: Category[];
  /** Whether this category has children */
  isParent: boolean;
  /** Whether this category has a parent */
  isChild: boolean;
}

export interface CategoryBreadcrumb {
  id: number;
  name: string;
  slug: string;
}

// ============================================================================
// Product Models
// ============================================================================

/**
 * Represents an image associated with a product.
 */
export interface ProductImage {
  /** The unique numeric identifier for the image record. */
  id: number;
  /** The raw image identifier/path from Cloudinary. */
  image: string;
  /** The absolute URL to the image file. */
  imageUrl: string;
  /** Descriptive text for the image (for accessibility and SEO). */
  altText?: string | null;
  /** Optional field to determine the display order of images. */
  order?: number;
}

/**
 * Represents a product brand.
 */
export interface Brand {
  /** The unique numeric identifier for the brand. */
  id: number;
  /** The display name of the brand. */
  name: string;
  /** A URL-friendly identifier for the brand. */
  slug: string;
}

/**
 * Represents the most detailed structure of a Product, including vendor info and stock.
 * Suitable for vendor dashboards or internal use.
 * Adjust based on your specific ProductSerializer in DRF.
 */
export interface Product {
  id: number;

  /** The vendor ID (assumed to be always a number) */
  vendorId: number;

  /** Product title (used as name) */
  title: string;

  /** Slug for SEO */
  slug: string;

  /** Full HTML/Markdown description */
  description: string;

  /** Stock Keeping Unit */
  sku: string | null;

  /** Standard and sale pricing */
  price: number; // Original/regular price
  salePrice?: number | null; // Discounted price (if available)
  currentPrice: number; // The price customers should pay (industry standard)

  /** Inventory level */
  stock: number;

  /** Affiliate-related fields */
  affiliateEnabled: boolean;
  affiliateCommissionRate?: number | null;

  /** Physical dimensions */
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;

  /** Category info (read-only) */
  category: Category | null;

  /** Brand info (read-only) */
  brand: Brand | null;

  /** Product images (read-only) */
  images: ProductImage[];

  /** Optional sizes and colors */
  sizes?: string[];
  colors?: string[];

  /** Tags assigned to product */
  tags: string[];

  /** Read-only timestamps */
  createdAt: string;
  updatedAt: string;

  /** Active status */
  isActive: boolean;

  /** Average review rating */
  avgRating: number;

  /** Total number of reviews */
  reviewsCount: number;
}


/**
 * Represents a product review.
 */
export interface Review {
  id: number;
  productId: number; // product id
  user: User | number; // Consistent with Order.customer
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
  isVerifiedPurchase: boolean;
}


/**
 * Represents an item stored in the user's active shopping cart.
 * Includes variant info and denormalized fields for order creation.
 */
export interface CartItem {
  /** Unique identifier for the cart item (product + variant) */
  id: string; // e.g., `${product_id}-${size ?? ''}-${color ?? ''}`
  /** The full product details, ensuring stock is available for validation. */
  product: Product;
  /** The quantity of this product currently in the cart. */
  quantity: number;
  /** Price at the time of adding to cart (for order creation) */
  price: number;
  /** Product title (denormalized) */
  name: string;
  /** Main image URL */
  image?: string;
  /** Variant: size */
  size?: string;
  /** Variant: color */
  color?: string;
  /** SKU (optional) */
  sku?: string | null;
}

// ============================================================================
// Order Models
// ============================================================================

/** Defines the possible payment methods based on backend choices. */
export type PaymentMethod = 'STRIPE' | 'COD'; // Add 'CHECK' etc. if needed

/** Defines the possible order statuses based on backend choices (MATCH CASE). */
export type OrderStatus =
  | 'PENDING'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'PROCESSING' // Often used between PAID and SHIPPED
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED'
  | 'REFUNDED';

/**
 * Represents an item within a completed order. Stores historical data.
 */
export interface OrderItem {
  /** The unique numeric identifier for the order item record. */
  id: number;
  /**
   * Reference to the product. Often simplified in order history.
   * // NOTE: API Handling: API might return only product ID (number) or null if product deleted.
   */
  product: number | null;
  /** Full product details (optional, may not be available if product deleted) */
  productDetails?: Product | null;
  /** The quantity of the product ordered. */
  quantity: number;
  /** The price per unit *at the time the order was placed*. */
  price: number;
  /** The product title *at the time the order was placed*. */
  productTitle: string;
  /** The total for this line item (quantity * price). */
  itemTotal: number;
}

/**
 * Represents a customer order.
 */
export interface Order {
  /** The unique numeric identifier for the order. */
  id: number;
  /**
   * The customer who placed the order.
   * // NOTE: API Handling: API might return only user ID (number). Frontend needs to check type.
   * // API Key: May be returned as 'user' from backend serializer.
   */
  customer: User | number;
  /**
   * An array of items included in the order.
   * // API Key: May be returned as 'items' from backend serializer.
   */
  items: OrderItem[];
  /** The total amount charged for the order (as a string). */
  totalAmount: number;
  /** The current status of the order processing. */
  status: OrderStatus;
  /** Shipping address details. */
  shippingAddress: Address | string; // Allow structured or simple string
  /** Billing address details. */
  billingAddress: Address | string; // Allow structured or simple string
  /** The payment method used for the order. */
  phoneNumber: string;

  paymentMethod: PaymentMethod;
  /** The Stripe Payment Intent ID, if applicable and payment succeeded. */
  paymentIntentId?: string | null;
  /** ISO 8601 timestamp string indicating when the order was placed. */
  createdAt: string;
  /** ISO 8601 timestamp string indicating when the order was last updated. */
  updatedAt: string;
  /** Optional tracking code for shipped orders. */
  trackingCode?: string | null;
}

/**
 * A trimmed order-item view sent to vendors. It reuses the canonical `OrderItem`
 * fields and merely augments them with vendor-only extras.
 */
export type VendorOrderItem = Pick<OrderItem,
  | 'id'
  | 'productTitle'
  | 'quantity'
  | 'price'
  | 'itemTotal'
> & {
  /** SKU at the time of purchase */
  productSku?: string | null;
  /** Thumbnail or main image URL */
  productImageUrl?: string | null;
};

/**
 * A vendor-facing view of an order. It is *derived* from the canonical `Order`
 * type to stay DRY and automatically inherit future API changes.
 */
export type VendorOrder = Pick<Order,
  | 'id'
  | 'createdAt'
  | 'status'
  | 'shippingAddress'
  | 'phoneNumber'
  | 'paymentMethod'
> & {
  customerId: number | null;
  customerName?: string | null;
  /** The vendor's earnings for this order */
  vendorTotalAmount: number;
  /** Items that belong to this vendor */
  items: VendorOrderItem[];
};

// ============================================================================
// Affiliate Models
// ============================================================================

/** Affiliate application status following greenland's model */
export type AffiliateStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

/** Affiliate application form data */
export interface AffiliateApplication {
  id?: number;
  user: User | number;
  status: AffiliateStatus;
  websiteUrls: string[];
  trafficSource: string;
  contentType?: string;
  phoneNumber: string;
  payeeName: string;
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: User | number;
  rejectionReason?: string;
  notes?: string;
}



export interface AffiliateStats {
  affiliateCode: string;
  referralLinkBase: string;
  totalReferrals: number;
  pendingCommission: number;
  approvedCommission: number;
  paidCommission: number;
  totalSalesFromReferrals: number;
}

export interface AffiliateBalance {
  balances: {
    pending: number;
    completed: number;
    approved: number;
    paid: number;
    cancelled: number;
  };
  payoutInfo: {
    availableForPayout: number;
    pendingPayouts: number;
    canRequestPayout: boolean;
    minimumPayout: number;
  };
}

/**
 * Represents an affiliate tracking link record.
 */
export interface AffiliateLink {
  /** The unique numeric identifier for the link record. */
  id: number;
  /**
   * The affiliate user who owns this link.
   * // NOTE: API Handling: API might return only affiliate ID (number).
   */
  affiliate: User | number;
  /**
   * The product this link points to.
   * // NOTE: API Handling: API might return only product ID (number).
   */
  product: Product | number;
  /** The unique tracking code associated with this link. */
  code: string;
  /** Number of clicks recorded for this link. */
  clicks: number;
  /** Number of conversions (sales) attributed to this link. */
  conversions: number;
  /** ISO 8601 timestamp string indicating when the link was generated. */
  createdAt: string;
}

/** Defines the possible statuses for affiliate commissions. */
export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

/**
 * Represents a commission earned by an affiliate.
 */
export interface Commission {
  /** The unique numeric identifier for the commission record. */
  id: number;
  /**
   * The affiliate who earned the commission.
   * // NOTE: API Handling: API might return only affiliate ID (number).
   */
  affiliate: User | number;
  /**
   * The order that generated this commission.
   * // NOTE: API Handling: API might return only order ID (number).
   */
  order: Order | number;
  /**
   * The product associated with the commission (optional, if commission is per-product).
   * // NOTE: API Handling: API might return only product ID (number) or null.
   */
  product?: Product | number | null;
  /** The amount of commission earned (as a string). */
  amount: number;
  /** The current status of the commission payment. */
  status: CommissionStatus;
  /** ISO 8601 timestamp string indicating when the commission was recorded. */
  createdAt: string;
  /** ISO 8601 timestamp string indicating when the commission was paid (if applicable). */
  paidAt?: string | null;
}

// ============================================================================
// UI & Settings Models
// ============================================================================

/**
 * Represents a shipping address entered during checkout. Field names match the
 * checkout form and `ShippingAddressSchema` (camelCase) used across the app.
 */
export interface ShippingAddressForm {
  fullName: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  country: string;
}

/**
 * Represents a currency available on the site (client-side subset of backend Setting model).
 */
export interface SiteCurrency {
  /** Display name, e.g. "US Dollar" */
  name: string;
  /** ISO 4217 currency code, e.g. "USD" */
  code: string;
  /** Conversion rate against the store base currency (1.0 = base). */
  convertRate: number;
  /** Currency symbol, e.g. "$" */
  symbol: string;
}

/**
 * Shape of the client-side Settings object stored in Zustand. This is a *subset* of the
 * full backend Setting schema – include only what the frontend currently consumes.
 */
export interface ClientSettings {
  /** Currently selected currency code (e.g. "USD"). */
  currency: string;
  /** Default currency configured by the store owner. */
  defaultCurrency: string;
  /** List of currencies the shopper can switch to. */
  availableCurrencies: SiteCurrency[];
  /** Optional page size (number of list items). */
  common?: {
    pageSize?: number;
    freeShippingMinPrice?: number;
  };
  /** Any additional dynamic properties coming from the backend that we do not explicitly model yet. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// ============================================================================
// UI & Layout Models
// ============================================================================

export interface ICarousel {
  image: string;
  url: string;
  titleKey: string;
  buttonKey: string;
  isPublished: boolean;
}

export interface AdminDashboardStats {
  totalUsers?: number;
  customerCount?: number;
  vendorCount?: number;
  affiliateCount?: number;
  totalProducts?: number;
  totalOrders?: number;
  pendingOrders?: number;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface AddToCartPayload {
  productId: number;
  name: string;
  slug: string;
  price: number;
  image: string;
  stock: number;
  category: string;
  size?: string;
  color?: string;
  sku?: string;
}

