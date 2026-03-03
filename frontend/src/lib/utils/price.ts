/**
 * Centralized price utilities for consistent price handling across the application
 */

import { Product } from '@/types';

/**
 * Get the current price for a product (sale price if available, otherwise regular price)
 * This is the industry standard approach used by the backend
 */
export function getCurrentPrice(product: Product): number {
  // Use current_price if available (backend provides this)
  if (product.currentPrice !== undefined) {
    return Number(product.currentPrice);
  }

  // Fallback to sale_price if available, otherwise regular price
  if (product.salePrice !== undefined && product.salePrice !== null) {
    return Number(product.salePrice);
  }

  return Number(product.price);
}

/**
 * Check if a product has a sale price
 */
export function hasSalePrice(product: Product): boolean {
  return product.salePrice !== undefined &&
    product.salePrice !== null &&
    Number(product.salePrice) < Number(product.price);
}

/**
 * Get the discount percentage for a product
 */
export function getDiscountPercentage(product: Product): number {
  if (!hasSalePrice(product)) {
    return 0;
  }

  const price = Number(product.price);
  const salePrice = Number(product.salePrice);
  const discount = price - salePrice;
  return Math.round((discount / price) * 100);
}

/**
 * Calculate the total price for a product with quantity
 */
export function calculateItemTotal(product: Product, quantity: number): number {
  const currentPrice = getCurrentPrice(product);
  return currentPrice * quantity;
}

/**
 * Calculate the total price for multiple items
 */
export function calculateItemsTotal(items: Array<{ product: Product; quantity: number }>): number {
  return items.reduce((total, item) => {
    return total + calculateItemTotal(item.product, item.quantity);
  }, 0);
}

/**
 * Format price for display with currency
 */
export function formatPrice(price: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(price);
}

/**
 * Get price display information for a product
 */
export function getPriceDisplayInfo(product: Product) {
  const currentPrice = getCurrentPrice(product);
  const hasDiscount = hasSalePrice(product);
  const discountPercentage = getDiscountPercentage(product);

  return {
    currentPrice,
    hasDiscount,
    discountPercentage,
    originalPrice: hasDiscount ? product.price : null,
  };
} 
