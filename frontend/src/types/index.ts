
// // src/types/index.ts

// // ============================================================================
// // Core Entities: User, Address, Category
// // ============================================================================

// /**
//  * Represents the structure of user data, often retrieved from authentication context
//  * or API endpoints related to users/profiles.
//  */
// export interface User {
//   /** The unique numeric identifier for the user. */
//   id: number;
//   /** The primary username for login. */
//   username: string;
//   /** The user's email address. Ensure API always provides this if needed. */
//   email: string; // Made non-optional assuming it's generally required
//   /** The user's full name or display name (optional). */
//   name?: string;
//   /** The role assigned to the user within the platform. */
//   role: 'CUSTOMER' | 'VENDOR' | 'AFFILIATE' | 'ADMIN'; // Corrected to uppercase
//   /** The unique code assigned if the user is an affiliate. */
//   affiliate_code?: string | null;
//   /** ISO 8601 timestamp string indicating when the user joined. */
//   date_joined?: string;
//   // Add other relevant profile fields: profile_picture_url?: string | null;
// }

// /**
//  * Represents a structured address.
//  */
// export interface Address {
//   street: string;
//   city: string;
//   state: string;
//   postal_code: string;
//   country: string;
//   // Optional fields:
//   // name?: string; // Recipient name
//   // company?: string;
//   // phone?: string;
// }

// /**
//  * Represents a product category.
//  */
// export interface Category {
//   /** The unique numeric identifier for the category. */
//   id: number;
//   /** The display name of the category. */
//   name: string;
//   /** A URL-friendly identifier for the category. */
//   slug: string;
//   // description?: string | null;
//   // parent_category?: number | null; // If supporting nested categories
// }

// // ============================================================================
// // Product Related Types
// // ============================================================================

// /**
//  * Represents an image associated with a product.
//  */
// export interface ProductImage {
//   /** The unique numeric identifier for the image record. */
//   id: number;
//   /** The absolute URL to the image file. */
//   image_url: string;
//   /** Descriptive text for the image (for accessibility and SEO). */
//   alt_text?: string | null;
//   /** Optional field to determine the display order of images. */
//   order?: number;
// }

// /**
//  * Represents the most detailed structure of a Product, including vendor info and stock.
//  * Suitable for vendor dashboards or internal use.
//  * Adjust based on your specific ProductSerializer in DRF.
//  */
// export interface Product {
//   /** The unique numeric identifier for the product. */
//   id: number;
//   /**
//    * Details of the vendor who owns the product.
//    * // NOTE: API Handling: API might return only vendor ID (number). Frontend needs to check type.
//    */
//   vendor: User | number; // Or a specific VendorInfo type
//   /** The main title or name of the product. */
//   title: string;
//   /** A URL-friendly identifier for the product. */
//   slug: string;
//   /** A detailed description of the product (may contain HTML). */
//   description: string;
//   /**
//    * The category the product belongs to. Can be null if uncategorized.
//    * // NOTE: API Handling: API might return only category ID (number). Frontend needs to check type.
//    */
//   category: Category | number | null;
//   /**
//    * The selling price of the product. Returned as a string by DRF DecimalField.
//    */
//   price: string;
//   /** The discounted price, if applicable. */
//   sale_price?: string | null;
//   /** The current stock level available for the product. */
//   stock: number;
//   /** An array of images associated with the product. */
//   images: ProductImage[];
//   /** Indicates whether affiliate tracking is enabled for this product. */
//   affiliate_enabled: boolean;
//   /** The commission rate for affiliates (e.g., 0.10 for 10%). Optional, null if not set or not enabled. */
//   affiliate_commission_rate?: number | null;
//   /** ISO 8601 timestamp string indicating when the product was created. */
//   created_at: string;
//   /** ISO 8601 timestamp string indicating when the product was last updated. */
//   updated_at: string;
//   is_active?: boolean; // If products can be deactivated
//   // average_rating?: number | null;
// }

// /**
//  * Represents a simplified view of a Product, suitable for public listings
//  * where sensitive data like exact stock or full vendor details might be omitted.
//  */
// export interface PublicProduct {
//   /** The unique numeric identifier for the product. */
//   id: number;
//   /** The main title or name of the product. */
//   title: string;
//   /** A URL-friendly identifier for the product. */
//   slug: string;
//   /** Short description or excerpt (optional). */
//   short_description?: string;
//   /** The category the product belongs to (simplified view or null). */
//   category: Pick<Category, 'id' | 'name' | 'slug'> | null; // Only essential category info
//   /** The selling price of the product. */
//   price: string;
//   /** An array of images associated with the product. */
//   images: ProductImage[];
//   /** ISO 8601 timestamp string indicating when the product was created (optional). */
//   created_at?: string;
//   // Omit fields like: vendor, stock (maybe replace with in_stock: boolean), affiliate_enabled, full description
// }

// /**
//  * Represents the data structure expected for a product detail page API response.
//  * Includes fields often hidden in list views, like stock and full description.
//  */
// export interface ProductDetail extends PublicProduct { // Extends PublicProduct for base fields
//   /** The full description of the product. */
//   description: string;
//   /** The current stock level available for the product. */
//   stock: number;
//   /** Indicates whether affiliate tracking is enabled for this product. */
//   affiliate_enabled: boolean; // Often relevant on detail page
//   /**
//    * Details of the vendor (might be simplified or full User).
//    * // NOTE: API Handling: API might return only vendor ID (number). Frontend needs to check type.
//    */
//   vendor: Pick<User, 'id' | 'username' | 'name'> | number; // Example: Simplified vendor view
//   /** ISO 8601 timestamp string indicating when the product was last updated. */
//   updated_at: string;
//   // Add other fields specific to the detail view API response if needed
// }

// // ============================================================================
// // Cart Related Types
// // ============================================================================

// /**
//  * Represents an item stored in the user's active shopping cart.
//  * Crucially includes detailed product info like stock.
//  */
// export interface CartItem {
//   /** The full product details, ensuring stock is available for validation. */
//   product: ProductDetail; // Use ProductDetail to ensure 'stock' is present
//   /** The quantity of this product currently in the cart. */
//   quantity: number;
// }

// // ============================================================================
// // Order Related Types
// // ============================================================================

// /** Defines the possible payment methods based on backend choices. */
// export type PaymentMethod = 'STRIPE' | 'COD'; // Add 'CHECK' etc. if needed

// /** Defines the possible order statuses based on backend choices (MATCH CASE). */
// export type OrderStatus =
//   | 'PENDING'
//   |'AWAITING_PAYMENT'
//   | 'PAID'
//   | 'PROCESSING' // Often used between PAID and SHIPPED
//   | 'SHIPPED'
//   | 'DELIVERED'
//   | 'COMPLETED'
//   | 'CANCELLED'
//   | 'FAILED'
//   | 'REFUNDED';

// /**
//  * Represents an item within a completed order. Stores historical data.
//  */
// export interface OrderItem {
//   /** The unique numeric identifier for the order item record. */
//   id: number;
//   /**
//    * Reference to the product. Often simplified in order history.
//    * // NOTE: API Handling: API might return only product ID (number) or null if product deleted.
//    */
//   product: Pick<Product, 'id' | 'slug' | 'title' | 'images'> | number | null;
//   /** The quantity of the product ordered. */
//   quantity: number;
//   /** The price per unit *at the time the order was placed*. */
//   price: string;
//   /** The product title *at the time the order was placed*. */
//   product_title: string;
// }

// /**
//  * Represents a customer order.
//  */
// export interface Order {
//   /** The unique numeric identifier for the order. */
//   id: number;
//   /**
//    * The customer who placed the order.
//    * // NOTE: API Handling: API might return only user ID (number). Frontend needs to check type.
//    * // API Key: May be returned as 'user' from backend serializer.
//    */
//   customer: User | number;
//   /**
//    * An array of items included in the order.
//    * // API Key: May be returned as 'items' from backend serializer.
//    */
//   items: OrderItem[];
//   /** The total amount charged for the order (as a string). */
//   total_amount: string;
//   /** The current status of the order processing. */
//   status: OrderStatus;
//   /** Shipping address details. */
//   shipping_address: Address | string; // Allow structured or simple string
//   /** Billing address details. */
//   billing_address: Address | string; // Allow structured or simple string
//   /** The payment method used for the order. */
//   phone_number: string;

//   payment_method: PaymentMethod;
//   /** The Stripe Payment Intent ID, if applicable and payment succeeded. */
//   stripe_payment_intent_id?: string | null;
//   /** ISO 8601 timestamp string indicating when the order was placed. */
//   created_at: string;
//   /** ISO 8601 timestamp string indicating when the order was last updated. */
//   updated_at: string;
//   /** Optional tracking code for shipped orders. */
//   tracking_code?: string | null;
// }

// // ============================================================================
// // Affiliate Related Types
// // ============================================================================

// /**
//  * Represents an affiliate tracking link record.
//  */
// export interface AffiliateLink {
//   /** The unique numeric identifier for the link record. */
//   id: number;
//   /**
//    * The affiliate user who owns this link.
//    * // NOTE: API Handling: API might return only affiliate ID (number).
//    */
//   affiliate: User | number;
//   /**
//    * The product this link points to.
//    * // NOTE: API Handling: API might return only product ID (number).
//    */
//   product: Product | number;
//   /** The unique tracking code associated with this link. */
//   code: string;
//   /** Number of clicks recorded for this link. */
//   clicks: number;
//   /** Number of conversions (sales) attributed to this link. */
//   conversions: number;
//   /** ISO 8601 timestamp string indicating when the link was generated. */
//   created_at: string;
// }

// /** Defines the possible statuses for affiliate commissions. */
// export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

// /**
//  * Represents a commission earned by an affiliate.
//  */
// export interface Commission {
//   /** The unique numeric identifier for the commission record. */
//   id: number;
//   /**
//    * The affiliate who earned the commission.
//    * // NOTE: API Handling: API might return only affiliate ID (number).
//    */
//   affiliate: User | number;
//   /**
//    * The order that generated this commission.
//    * // NOTE: API Handling: API might return only order ID (number).
//    */
//   order: Order | number;
//   /**
//    * The product associated with the commission (optional, if commission is per-product).
//    * // NOTE: API Handling: API might return only product ID (number) or null.
//    */
//   product?: Product | number | null;
//   /** The amount of commission earned (as a string). */
//   amount: string;
//   /** The current status of the commission payment. */
//   status: CommissionStatus;
//   /** ISO 8601 timestamp string indicating when the commission was recorded. */
//   created_at: string;
//   /** ISO 8601 timestamp string indicating when the commission was paid (if applicable). */
//   paid_at?: string | null;
// }

// // Add these to src/types/index.ts

// /** Data sent TO the backend to create an order */
// export interface OrderCreatePayload {
//   payment_method: PaymentMethod;
//   items: { product_id: number; quantity: number }[];
//   shipping_address: string; // Must be formatted string
//   billing_address?: string; // Optional formatted string
//   phone_number: string;

// }

// /** Data received FROM the backend after creating an order */
// export interface OrderCreateResponse {
//   order_id: number;
//   stripe_checkout_url?: string; // Optional: only for STRIPE
// }


// // ============================================================================
// // Utility Types
// // ============================================================================

// /**
//  * Represents the standard structure for paginated API responses (DRF default).
//  * @template T The type of the items contained in the 'results' array.
//  */
// export interface PaginatedResponse<T> {
//   /** The total number of items available across all pages. */
//   count: number;
//   /** The URL to the next page of results, or null if this is the last page. */
//   next: string | null;
//   /** The URL to the previous page of results, or null if this is the first page. */
//   previous: string | null;
//   /** An array of items for the current page. */
//   results: T[];
// }
