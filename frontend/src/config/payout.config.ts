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
