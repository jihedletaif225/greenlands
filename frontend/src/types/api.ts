/**
 * API DATA TRANSFER OBJECTS (DTOs)
 * 
 * All types in this file represent the structure of data received from the API, 
 * AFTER being processed by the snake_case -> camelCase interceptor.
 */

/** Standard structure for paginated API responses (DRF default) */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface GetOrdersRequestParams {
    page?: number;
    limit?: number;
}

export interface ProductRequestParams {
    page?: number;
    limit?: number;
    query?: string;
    category?: string;
    parentCategory?: string;
    brand?: string;
    priceGte?: number;
    priceLte?: number;
    isActive?: boolean;
    affiliateEnabled?: boolean;
    tag?: string;
    ordering?: string;
}

/** Standard structure for non-paginated API responses */
export interface ApiResponse<T> {
    data: T;
    success: boolean;
    message?: string;
}

// ============================================================================
// Auth & User DTOs
// ============================================================================

export interface LoginResponse {
    access: string;
    refresh: string;
    user: UserDTO;
}

export interface UserDTO {
    id: number;
    username: string;
    email: string;
    name?: string;
    role: 'CUSTOMER' | 'VENDOR' | 'AFFILIATE' | 'ADMIN';
    affiliateCode?: string | null;
    affiliateStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
    dateJoined?: string;
}

// ============================================================================
// Product & Category DTOs
// ============================================================================

export interface CategoryDTO {
    id: number;
    name: string;
    slug: string;
    imageUrl?: string | null;
    parent?: {
        id: number;
        name: string;
        slug: string;
    } | null;
    children?: CategoryDTO[];
    isParent: boolean;
    isChild: boolean;
    breadcrumbs?: CategoryBreadcrumbDTO[];
}

export interface CategoryBreadcrumbDTO {
    name: string;
    slug: string;
}

export interface ProductDTO {
    id: number;
    vendor: number; // User ID
    title: string;
    slug: string;
    description: string;
    sku: string | null;
    price: number;
    salePrice?: number | null;
    currentPrice: number;
    stock: number;
    affiliateEnabled: boolean;
    affiliateCommissionRate?: number | null;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
    category: {
        id: number;
        name: string;
        slug: string;
        imageUrl: string | null;
    } | null;
    brand: {
        id: number;
        name: string;
        slug: string;
    } | null;
    images: {
        id: number;
        image: string;
        imageUrl: string;
        altText: string;
        order: number;
    }[];
    sizes?: string[];
    colors?: string[];
    tags: string[];
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
    avgRating: number;
    reviewsCount: number;
}

// ============================================================================
// Order & Cart DTOs
// ============================================================================

export interface OrderDTO {
    id: number;
    customer: number | UserDTO;
    items: OrderItemDTO[];
    totalAmount: string;
    status: string;
    shippingAddress: string;
    billingAddress: string;
    phoneNumber: string;
    paymentMethod: string;
    stripePaymentIntentId?: string | null;
    createdAt: string;
    updatedAt: string;
    trackingCode?: string | null;
}

export interface OrderItemDTO {
    id: number;
    productId: number;
    productTitle: string;
    quantity: number;
    price: string;
    itemTotal: string;
    product?: ProductDTO; // Added to support nested product info in orders
}

export interface ReviewDTO {
    id: number;
    user: UserDTO;
    rating: number;
    comment: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// ============================================================================
// Admin DTOs
// ============================================================================

export interface AdminDashboardStatsDTO {
    totalUsers?: number;
    customerCount?: number;
    vendorCount?: number;
    affiliateCount?: number;
    totalProducts?: number;
    totalOrders?: number;
    pendingOrders?: number;
}

// ============================================================================
// Affiliate DTOs
// ============================================================================

export interface AffiliateApplicationRequest {
    websiteUrls: string[];
    trafficSource: string;
    contentType?: string;
    phoneNumber: string;
    payeeName: string;
}

export interface AffiliateStatsDTO {
    affiliateCode: string;
    referralLinkBase: string;
    totalReferrals: number;
    pendingCommission: string;
    approvedCommission: string;
    paidCommission: string;
    totalSalesFromReferrals: string;
}

export interface AffiliateBalanceDTO {
    balances: {
        pending: string;
        completed: string;
        approved: string;
        paid: string;
        cancelled: string;
    };
    payoutInfo: {
        availableForPayout: string;
        pendingPayouts: string;
        canRequestPayout: boolean;
        minimumPayout: number;
    };
}

export interface OrderCreatePayload {
    paymentMethod: 'STRIPE' | 'COD';
    items: { productId: number; quantity: number }[];
    shippingAddress: string;
    billingAddress?: string;
    phoneNumber: string;
}

export interface OrderCreateResponse {
    orderId: number;
    stripeCheckoutUrl?: string;
}

export interface AddToCartRequest {
    productId: number;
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
// Payout & Affiliate DTOs
// ============================================================================

export interface PayoutSettingsResponse {
    methods: {
        id: number;
        type: string;
        details: any;
        isDefault: boolean;
    }[];
}
