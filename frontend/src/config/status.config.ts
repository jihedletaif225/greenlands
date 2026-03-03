// Status Configuration
export const STATUS_CONFIG = {
    PENDING: { variant: 'secondary' as const, text: 'Pending', icon: 'Clock' },
    APPROVED: { variant: 'default' as const, text: 'Approved', icon: 'CheckCircle' },
    PAID: { variant: 'default' as const, text: 'Paid', icon: 'DollarSign' },
    REJECTED: { variant: 'destructive' as const, text: 'Rejected', icon: 'XCircle' },
} as const;

// Status Explanations
export const STATUS_EXPLANATIONS = {
    PENDING: "Your request is being reviewed by our team. This usually takes 1-2 business days.",
    APPROVED: "Your request has been approved and is being processed for payment.",
    PAID: "Payment has been sent to your account. Processing time depends on your payment method.",
    REJECTED: "Your request was not approved. Check the notes for more details.",
} as const;
