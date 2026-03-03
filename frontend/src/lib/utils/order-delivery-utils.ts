// frontend/src/lib/order-delivery-utils.ts
/**
 * Utilities for calculating delivery estimates and providing customer updates
 */

export interface DeliveryEstimate {
  minDays: number;
  maxDays: number;
  estimatedDate: Date;
  description: string;
}

/**
 * Calculate estimated delivery based on order status and payment method
 */
export function getDeliveryEstimate(
  status: string, 
  paymentMethod: string, 
  createdAt: string
): DeliveryEstimate | null {
  const orderDate = new Date(createdAt);
  const today = new Date();
  
  // Base delivery times (in business days)
  const deliveryTimes = {
    PENDING: { min: 5, max: 7, desc: "5-7 business days after payment confirmation" },
    PROCESSING: { min: 3, max: 5, desc: "3-5 business days" },
    PAID: { min: 3, max: 5, desc: "3-5 business days" },
    SHIPPED: { min: 1, max: 3, desc: "1-3 business days" },
    DELIVERED: { min: 0, max: 0, desc: "Delivered" },
    CANCELLED: { min: 0, max: 0, desc: "Order cancelled" },
    FAILED: { min: 0, max: 0, desc: "Payment failed" },
  };

  const timeInfo = deliveryTimes[status as keyof typeof deliveryTimes];
  if (!timeInfo) return null;

  // For delivered, cancelled, or failed orders, return null
  if (timeInfo.min === 0 && timeInfo.max === 0 && status !== 'DELIVERED') {
    return null;
  }

  // Calculate estimated delivery date (add business days)
  const estimatedDate = addBusinessDays(today, timeInfo.max);

  return {
    minDays: timeInfo.min,
    maxDays: timeInfo.max,
    estimatedDate,
    description: timeInfo.desc,
  };
}

/**
 * Add business days to a date (excluding weekends)
 */
function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date);
  let addedDays = 0;
  
  while (addedDays < days) {
    result.setDate(result.getDate() + 1);
    // Skip weekends (0 = Sunday, 6 = Saturday)
    if (result.getDay() !== 0 && result.getDay() !== 6) {
      addedDays++;
    }
  }
  
  return result;
}

/**
 * Get customer-friendly status messages
 */
export function getCustomerStatusMessage(status: string, paymentMethod: string): string {
  const messages = {
    PENDING: paymentMethod === 'COD' 
      ? "We've received your order! We'll prepare it for delivery and contact you to confirm."
      : "We've received your order! Please complete your payment to begin processing.",
    PROCESSING: "Great! We're preparing your order for shipment. You'll receive tracking information soon.",
    PAID: "Payment confirmed! We're now preparing your order for shipment.",
    SHIPPED: "Your order is on its way! Check your email for tracking information.",
    DELIVERED: "Your order has been delivered! We hope you love your purchase.",
    CANCELLED: "This order has been cancelled. If you have questions, please contact our support team.",
    FAILED: "Payment failed for this order. You can retry payment or contact support for assistance.",
  };

  return messages[status as keyof typeof messages] || "Order status updated.";
}

/**
 * Get next steps for customers based on order status
 */
export function getCustomerNextSteps(status: string, paymentMethod: string): string[] {
  const steps: Record<string, string[]> = {
    PENDING: paymentMethod === 'COD' 
      ? [
          "Keep your phone handy - we'll call to confirm delivery details",
          "Prepare the exact amount for cash payment",
          "Ensure someone is available at the delivery address"
        ]
      : [
          "Complete your payment to begin processing",
          "Check your email for payment instructions",
          "Contact support if you need help with payment"
        ],
    PROCESSING: [
      "Your order is being prepared",
      "You'll receive tracking information via email once shipped",
      "Ensure your delivery address is correct"
    ],
    PAID: [
      "Your order is being prepared for shipment",
      "You'll receive tracking information soon",
      "Prepare for delivery in 3-5 business days"
    ],
    SHIPPED: [
      "Track your package using the provided tracking number",
      "Ensure someone is available to receive the delivery",
      "Contact the courier if you need to reschedule delivery"
    ],
    DELIVERED: [
      "Enjoy your purchase!",
      "Leave a review to help other customers",
      "Contact support if you have any issues"
    ],
    CANCELLED: [
      "Refund will be processed within 3-5 business days",
      "Contact support if you have questions",
      "Browse our products to place a new order"
    ],
    FAILED: [
      "Try a different payment method",
      "Check with your bank if payment was declined",
      "Contact support for assistance"
    ],
  };

  return steps[status] || [];
}

/**
 * Check if order needs customer attention
 */
export function orderNeedsAttention(status: string, paymentMethod: string): boolean {
  if (status === 'PENDING' && paymentMethod !== 'COD') return true;
  if (status === 'FAILED') return true;
  return false;
}

/**
 * Get urgency level for order status
 */
export function getOrderUrgency(status: string, paymentMethod: string): 'low' | 'medium' | 'high' {
  if (status === 'FAILED') return 'high';
  if (status === 'PENDING' && paymentMethod !== 'COD') return 'medium';
  if (status === 'SHIPPED') return 'medium';
  return 'low';
}