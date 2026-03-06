// frontend/src/lib/order-status-utils.ts
import { STATUS, STATUS_EXPLANATIONS } from '@/lib/constants';
/**
 * Comprehensive order status utilities for consistent UI display
 */

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'FAILED';

export interface OrderStatusInfo {
  label: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: string;
  canCancel: boolean;
  canRefund: boolean;
  showPaymentButton: boolean;
  showTrackingInfo: boolean;
}

export const ORDER_STATUS_CONFIG: Record<OrderStatus, OrderStatusInfo> = {
  PENDING: {
    label: 'Pending',
    description: 'Order received, awaiting payment confirmation',
    color: 'text-yellow-800',
    bgColor: 'bg-yellow-100',
    borderColor: 'border-yellow-200',
    icon: 'clock',
    canCancel: true,
    canRefund: false,
    showPaymentButton: true,
    showTrackingInfo: false,
  },
  PROCESSING: {
    label: 'Processing',
    description: 'Payment confirmed, preparing your order',
    color: 'text-blue-800',
    bgColor: 'bg-blue-100',
    borderColor: 'border-blue-200',
    icon: 'package',
    canCancel: true,
    canRefund: false,
    showPaymentButton: false,
    showTrackingInfo: false,
  },
  PAID: {
    label: 'Paid',
    description: 'Payment received, order will be processed soon',
    color: 'text-lime-800',
    bgColor: 'bg-lime-100',
    borderColor: 'border-lime-200',
    icon: 'check-circle',
    canCancel: true,
    canRefund: true,
    showPaymentButton: false,
    showTrackingInfo: false,
  },
  SHIPPED: {
    label: 'Shipped',
    description: 'Your order is on its way',
    color: 'text-cyan-800',
    bgColor: 'bg-cyan-100',
    borderColor: 'border-cyan-200',
    icon: 'truck',
    canCancel: false,
    canRefund: true,
    showPaymentButton: false,
    showTrackingInfo: true,
  },
  DELIVERED: {
    label: 'Delivered',
    description: 'Order successfully delivered',
    color: 'text-green-800',
    bgColor: 'bg-green-100',
    borderColor: 'border-brand-primary/20',
    icon: 'check-circle-2',
    canCancel: false,
    canRefund: true,
    showPaymentButton: false,
    showTrackingInfo: true,
  },
  CANCELLED: {
    label: 'Cancelled',
    description: 'Order has been cancelled',
    color: 'text-gray-800',
    bgColor: 'bg-gray-100',
    borderColor: 'border-gray-200',
    icon: 'x-circle',
    canCancel: false,
    canRefund: false,
    showPaymentButton: false,
    showTrackingInfo: false,
  },
  FAILED: {
    label: 'Failed',
    description: 'Payment failed, please try again',
    color: 'text-red-800',
    bgColor: 'bg-red-100',
    borderColor: 'border-red-200',
    icon: 'alert-circle',
    canCancel: false,
    canRefund: false,
    showPaymentButton: true,
    showTrackingInfo: false,
  },
};

/**
 * Get status configuration for a given order status
 */
export function getOrderStatusInfo(status: string): OrderStatusInfo {
  const normalizedStatus = status.toUpperCase() as OrderStatus;
  return ORDER_STATUS_CONFIG[normalizedStatus] || ORDER_STATUS_CONFIG.PENDING;
}

/**
 * Check if order is in a paid state
 */
export function isOrderPaid(status: string): boolean {
  const paidStatuses: OrderStatus[] = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  return paidStatuses.includes(status.toUpperCase() as OrderStatus);
}

/**
 * Check if order is in a final state (cannot be modified)
 */
export function isOrderFinal(status: string): boolean {
  const finalStatuses: OrderStatus[] = ['DELIVERED', 'CANCELLED', 'FAILED'];
  return finalStatuses.includes(status.toUpperCase() as OrderStatus);
}

/**
 * Check if order can be cancelled
 */
export function canCancelOrder(status: string): boolean {
  const statusInfo = getOrderStatusInfo(status);
  return statusInfo.canCancel;
}

/**
 * Check if order can be refunded
 */
export function canRefundOrder(status: string): boolean {
  const statusInfo = getOrderStatusInfo(status);
  return statusInfo.canRefund;
}

/**
 * Get order status timeline steps
 */
export function getOrderTimeline(currentStatus: string): Array<{
  status: OrderStatus;
  label: string;
  completed: boolean;
  current: boolean;
}> {
  const timeline: OrderStatus[] = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  const currentIndex = timeline.indexOf(currentStatus.toUpperCase() as OrderStatus);

  return timeline.map((status, index) => ({
    status,
    label: ORDER_STATUS_CONFIG[status].label,
    completed: index < currentIndex,
    current: index === currentIndex,
  }));
}

/**
 * Format order status for display
 */
export function formatOrderStatus(status: string): string {
  const statusInfo = getOrderStatusInfo(status);
  return statusInfo.label;
}

/**
 * Get next possible statuses for admin updates
 */
export function getNextPossibleStatuses(currentStatus: string): OrderStatus[] {
  const status = currentStatus.toUpperCase() as OrderStatus;

  const transitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ['PROCESSING', 'PAID', 'CANCELLED', 'FAILED'],
    PROCESSING: ['SHIPPED', 'CANCELLED', 'PAID'],
    PAID: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
    SHIPPED: ['DELIVERED', 'CANCELLED'],
    DELIVERED: [],
    CANCELLED: [],
    FAILED: ['PENDING'],
  };

  return transitions[status] || [];
}
