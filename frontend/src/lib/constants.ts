// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register/',
    TOKEN: '/auth/token/',
    TOKEN_REFRESH: '/auth/token/refresh/',
    LOGOUT: '/auth/logout/',
    ME: '/auth/me/',
    PROFILE: '/auth/profile/',
    VERIFY: '/auth/verify/',
    RESEND_VERIFICATION: '/auth/verify/resend/',
  },
  USERS: {
    BASE: '/auth/users/',
    ADDRESSES: (userId: number | string) => `/auth/users/${userId}/addresses/`,
    ADDRESS_DETAIL: (userId: number | string, addressId: number | string) => `/auth/users/${userId}/addresses/${addressId}/`,
    UPDATE: (userId: number | string) => `/auth/users/${userId}/`,
  },
  PRODUCTS: {
    BASE: '/products/',
    DETAIL: (id: number | string) => `/products/${id}/`,
    UPDATE: (id: number | string) => `/products/${id}/`,
    DELETE: (id: number | string) => `/products/${id}/`,
  },
  CATEGORIES: {
    BASE: '/categories/',
    TREE: '/categories/tree/',
    DETAIL: (slug: string) => `/categories/${slug}/`,
    BY_PARENT: (parentId: number) => `/categories/?parent_id=${parentId}`,
    PARENT_ONLY: '/categories/?parent_only=true',
  },
  ORDERS: {
    BASE: '/orders/',
    AFFILIATE_BALANCE: '/orders/affiliates/balance/',
    AFFILIATE_PAYOUT_REQUESTS: '/orders/affiliates/payout-requests/',
    AFFILIATE_TERMS_STATUS: '/orders/affiliate/terms/status/',
    AFFILIATE_TERMS_ACCEPT: '/orders/affiliate/terms/accept/',
    AFFILIATE_DASHBOARD: '/orders/affiliates/dashboard/',
  },
  AFFILIATE: {
    BALANCE: '/affiliates/balance/',
    PAYOUT_REQUESTS: '/affiliates/payout-requests/',
    DASHBOARD: '/affiliates/dashboard/',
    TERMS: '/affiliate/terms/',
    TERMS_ACCEPT: '/affiliate/terms/accept/',
    TERMS_STATUS: '/affiliate/terms/status/',
  },
  PAYOUT_SETTINGS: {
    METHODS: '/payout-settings/methods/',
    ADD_METHOD: '/payout-settings/methods/add/',
    REMOVE_METHOD: '/payout-settings/methods/remove/',
    SET_DEFAULT: '/payout-settings/methods/set-default/',
  },
} as const;

// Brand Configuration
export const BRAND_CONFIG = {
  NAME: 'GreenLands',
  DISPLAY_NAME: 'GreenLands',
  SHORT_NAME: 'GL',
  DESCRIPTION: 'Your trusted source for green products',
  SEARCH_PLACEHOLDER: 'Search GreenLands',
  LOGO: '/icons/logo-white.svg',
  LOGO_WHITE: '/icons/logo-white.svg',
  LOGO_BLACK: '/icons/logo-black.svg',

  // LOGO: '/icons/greenlands-logo_2.png',
  // LOGO_WHITE: '/icons/greenlands-logo_2.png',
  // LOGO_BLACK: '/icons/greenlands-logo_2.svg',
  // Colors are defined in globals.css under the :root selector.
  // These constants are kept for referencing the variables directly in JS.
  PRIMARY_COLOR: 'var(--brand-primary)',
  SECONDARY_COLOR: 'var(--brand-secondary)',
  ACCENT_COLOR: 'var(--brand-accent)',
  ACCENT_HOVER: 'var(--brand-accent-hover)',
} as const;

// Newer modules import `BRAND`; keep both names valid.
export const BRAND = BRAND_CONFIG;

// Payout Configuration
export const PAYOUT_CONFIG = {
  MINIMUM_AMOUNT: 50,
  PAYMENT_METHODS: [
    { value: 'PAYPAL', label: 'PayPal', description: 'Fastest payout method (1-2 business days)', icon: '💳' },
    { value: 'BANK_TRANSFER', label: 'Bank Transfer', description: 'Direct to your bank account (3-5 business days)', icon: '🏦' },
    { value: 'WISE', label: 'Wise', description: 'International transfers (2-3 business days)', icon: '🌍' },
    { value: 'POST_TRANSFER', label: 'Post Transfer', description: 'Traditional bank transfer (5-7 business days)', icon: '📮' },
  ],
} as const;

// Alias for modules importing the newer name.
export const PAYOUT = PAYOUT_CONFIG;

// Status Configuration
export const STATUS_CONFIG = {
  PENDING: { variant: 'secondary' as const, text: 'Pending', icon: 'Clock' },
  APPROVED: { variant: 'default' as const, text: 'Approved', icon: 'CheckCircle' },
  PAID: { variant: 'default' as const, text: 'Paid', icon: 'DollarSign' },
  REJECTED: { variant: 'destructive' as const, text: 'Rejected', icon: 'XCircle' },
} as const;

// Alias for modules importing the newer name.
export const STATUS = STATUS_CONFIG;

// Status Explanations
export const STATUS_EXPLANATIONS = {
  PENDING: "Your request is being reviewed by our team. This usually takes 1-2 business days.",
  APPROVED: "Your request has been approved and is being processed for payment.",
  PAID: "Payment has been sent to your account. Processing time depends on your payment method.",
  REJECTED: "Your request was not approved. Check the notes for more details.",
} as const;

// Shipping Configuration
export const SHIPPING_CONFIG = {
  FREE_SHIPPING_MIN_PRICE: 500,
} as const;

// Newer modules import `SHIPPING`; keep both names valid.
export const SHIPPING = SHIPPING_CONFIG;

// Used by the locale layout/header prefetch setup.
export const ROUTES = {
  CRITICAL_ROUTES: [
    '/account/customer/orders',
    '/cart',
    '/search',
    '/products',
    '/sign-in',
    '/sign-up',
  ],
  HEADER_MENU_ITEMS: [
    { id: "Today's Deal", href: '/search?tag=todays-deal' },
    { id: 'New Arrivals', href: '/search?tag=new-arrival' },
    { id: 'Featured Products', href: '/search?tag=featured' },
    { id: 'Best Sellers', href: '/search?tag=best-seller' },
  ],
} as const;

// Checkout metadata kept in existing constants file (no new config files).
export const CHECKOUT = {
  DEFAULT_COUNTRY: 'Tunisia',
  GOVERNORATES_BY_COUNTRY: {
    Tunisia: [
      'Ariana',
      'Beja',
      'Ben Arous',
      'Bizerte',
      'Gabes',
      'Gafsa',
      'Jendouba',
      'Kairouan',
      'Kasserine',
      'Kebili',
      'Kef',
      'Mahdia',
      'Manouba',
      'Medenine',
      'Monastir',
      'Nabeul',
      'Sfax',
      'Sidi Bouzid',
      'Siliana',
      'Sousse',
      'Tataouine',
      'Tozeur',
      'Tunis',
      'Zaghouan',
    ],
  },
  FEATURES: {
    ENABLE_STRIPE: false,
    ENABLE_COD: true,
  },
  PAYMENT_METHODS: [
    {
      value: 'COD',
      icon: 'shoppingCart',
      enabled: true,
    },
    {
      value: 'STRIPE',
      icon: 'creditCard',
      enabled: false,
    },
  ],
} as const;

// Pagination defaults (shared across admin/affiliate pages)
export const PAGINATION = {
  PAGE_SIZE: 20,
  PRODUCTS_PER_PAGE: 20,
} as const;

// UI defaults used across admin tables and filters.
export const UI = {
  DEBOUNCE_TIME: 300,
} as const;

// Product Tags
export const PRODUCT_TAGS = {
  TODAYS_DEAL: 'todays-deal',
  BEST_SELLER: 'best-seller',
  NEW_ARRIVAL: 'new-arrival',
  FEATURED: 'featured',
} as const;

// Assets
export const ASSETS = {
  PLACEHOLDER: '/placeholder.jpg',
  CATEGORY_IMAGE: (slug: string) => `/images/${slug}.jpg`,
} as const;
