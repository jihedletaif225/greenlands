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
  if (product.current_price !== undefined) {
    return product.current_price;
  }
  
  // Fallback to sale_price if available, otherwise regular price
  if (product.sale_price !== undefined && product.sale_price !== null) {
    return product.sale_price;
  }
  
  return product.price;
}

/**
 * Check if a product has a sale price
 */
export function hasSalePrice(product: Product): boolean {
  return product.sale_price !== undefined && 
         product.sale_price !== null && 
         product.sale_price < product.price;
}

/**
 * Get the discount percentage for a product
 */
export function getDiscountPercentage(product: Product): number {
  if (!hasSalePrice(product)) {
    return 0;
  }
  
  const discount = product.price - product.sale_price!;
  return Math.round((discount / product.price) * 100);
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