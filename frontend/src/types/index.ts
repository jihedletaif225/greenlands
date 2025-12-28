
// src/types/index.ts

// ============================================================================
// Core Entities: User, Address, Category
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
  affiliate_code?: string | null;
  /** Affiliate application status - Amazon-like model */
  affiliate_status?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  /** ISO 8601 timestamp string indicating when the user joined. */
  date_joined?: string;
  // Add other relevant profile fields: profile_picture_url?: string | null;
}

/**
 * Represents a structured address.
 */
export interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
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
  image_url?: string | null;
  /** Parent category information (if this is a subcategory) */
  parent?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  /** Child categories (if this is a parent category) */
  children?: Category[];
  /** Whether this category has children */
  is_parent: boolean;
  /** Whether this category has a parent */
  is_child: boolean;
}

// ============================================================================
// Product Related Types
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
  image_url: string;
  /** Descriptive text for the image (for accessibility and SEO). */
  alt_text?: string | null;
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
  vendor: number;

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
  sale_price?: number | null; // Discounted price (if available)
  current_price: number; // The price customers should pay (industry standard)
  effective_price: number; // Backward compatibility alias

  /** Inventory level */
  stock: number;

  /** Affiliate-related fields */
  affiliate_enabled: boolean;
  affiliate_commission_rate?: number | null;

  /** Physical dimensions */
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;

  /** Category info (read-only) */
  category: {
    id: number;
    name: string;
    slug: string;
    image_url: string | null;
  } | null;

  /** Brand info (read-only) */
  brand: {
    id: number;
    name: string;
    slug: string;
  } | null;

  /** Product images (read-only) */
  images: {
    id: number;
    image: string;
    image_url: string;
    alt_text: string;
    order: number;
  }[];

  /** Optional sizes and colors */
  sizes?: string[];
  colors?: string[];

  /** Tags assigned to product */
  tags: string[];

  /** Read-only timestamps */
  created_at: string;
  updated_at: string;

  /** Active status */
  is_active: boolean;

  /** Average review rating */
  avg_rating: number;

  /** Total number of reviews */
  reviews_count: number;
}


/**
 * Represents a product review.
 */
export interface Review {
  id: number;
  product: number; // product id
  user: number | { id: number; name: string };
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  updated_at: string;
  is_verified_purchase: boolean;
}


// ============================================================================
// Cart Related Types
// ============================================================================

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

/**
 * Represents the payload for adding an item to the cart from the client-side.
 * This is a transient type used before an item is formally added to the cart state.
 */
export interface AddToCartPayload {
  product_id: number;
  name: string;
  slug: string;
  price: number;
  image: string;
  stock: number;
  category: string;
  size?: string;
  color?: string;
  sku?: string | null;
}

// ============================================================================
// Order Related Types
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
  product: Pick<Product, 'id' | 'slug' | 'title' | 'images' | 'current_price'> | number | null;
  /** The quantity of the product ordered. */
  quantity: number;
  /** The price per unit *at the time the order was placed*. */
  price: string;
  /** The product title *at the time the order was placed*. */
  product_title: string;
  /** The total for this line item (quantity * price). */
  item_total: string;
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
  total_amount: string;
  /** The current status of the order processing. */
  status: OrderStatus;
  /** Shipping address details. */
  shipping_address: Address | string; // Allow structured or simple string
  /** Billing address details. */
  billing_address: Address | string; // Allow structured or simple string
  /** The payment method used for the order. */
  phone_number: string;

  payment_method: PaymentMethod;
  /** The Stripe Payment Intent ID, if applicable and payment succeeded. */
  stripe_payment_intent_id?: string | null;
  /** ISO 8601 timestamp string indicating when the order was placed. */
  created_at: string;
  /** ISO 8601 timestamp string indicating when the order was last updated. */
  updated_at: string;
  /** Optional tracking code for shipped orders. */
  tracking_code?: string | null;
}

// --------------------------------------------------------------------------
// Vendor-specific order projections (derived from the canonical Order model)
// --------------------------------------------------------------------------

/**
 * A trimmed order-item view sent to vendors. It reuses the canonical `OrderItem`
 * fields and merely augments them with vendor-only extras.
 */
export type VendorOrderItem = Pick<OrderItem,
  | 'id'
  | 'product_title'
  | 'quantity'
  | 'price'
  | 'item_total'
> & {
  /** SKU at the time of purchase */
  product_sku?: string | null;
  /** Thumbnail or main image URL */
  product_image_url?: string | null;
};

/**
 * A vendor-facing view of an order. It is *derived* from the canonical `Order`
 * type to stay DRY and automatically inherit future API changes.
 */
export type VendorOrder = Pick<Order,
  | 'id'
  | 'created_at'
  | 'status'
  | 'shipping_address'
  | 'phone_number'
  | 'payment_method'
> & {
  customer_id: number | null;
  customer_name?: string | null;
  /** The vendor's earnings for this order */
  vendor_total_amount: string;
  /** Items that belong to this vendor */
  items: VendorOrderItem[];
};

// ============================================================================
// Affiliate Related Types - Amazon-like Model
// ============================================================================

/** Affiliate application status following Amazon's model */
export type AffiliateStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

/** Affiliate application form data */
export interface AffiliateApplication {
  id?: number;
  user: User | number;
  status: AffiliateStatus;
  website_urls: string[];
  traffic_source: string;
  content_type?: string;
  phone_number: string;
  payee_name: string;
  applied_at: string;
  reviewed_at?: string;
  reviewed_by?: User | number;
  rejection_reason?: string;
  notes?: string;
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
  created_at: string;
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
  amount: string;
  /** The current status of the commission payment. */
  status: CommissionStatus;
  /** ISO 8601 timestamp string indicating when the commission was recorded. */
  created_at: string;
  /** ISO 8601 timestamp string indicating when the commission was paid (if applicable). */
  paid_at?: string | null;
}

// Add these to src/types/index.ts

/** Data sent TO the backend to create an order */
export interface OrderCreatePayload {
  payment_method: PaymentMethod;
  items: { product_id: number; quantity: number }[];
  shipping_address: string; // Must be formatted string
  billing_address?: string; // Optional formatted string
  phone_number: string;

}

/** Data received FROM the backend after creating an order */
export interface OrderCreateResponse {
  order_id: number;
  stripe_checkout_url?: string; // Optional: only for STRIPE
}


// ============================================================================
// Checkout / Shipping Types
// ============================================================================

/**
 * Represents a shipping address entered during checkout. Field names match the
 * checkout form and `ShippingAddressSchema` (camelCase) used across the app.
 */
export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  country: string;
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Represents the standard structure for paginated API responses (DRF default).
 * @template T The type of the items contained in the 'results' array.
 */
export interface PaginatedResponse<T> {
  /** The total number of items available across all pages. */
  count: number;
  /** The URL to the next page of results, or null if this is the last page. */
  next: string | null;
  /** The URL to the previous page of results, or null if this is the first page. */
  previous: string | null;
  /** An array of items for the current page. */
  results: T[];
}

// ============================================================================
// Settings Types (Client-side site settings, currencies, etc.)
// ============================================================================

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
export interface ClientSetting {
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
