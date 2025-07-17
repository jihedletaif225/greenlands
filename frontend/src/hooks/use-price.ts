/**
 * Centralized hook for price calculations and display
 * This ensures consistent price handling across the entire application
 */

import { useMemo } from 'react';
import { Product } from '@/types';
import { getCurrentPrice, hasSalePrice, getDiscountPercentage } from '@/utils/price';

export interface PriceInfo {
  currentPrice: number;
  originalPrice: number | null;
  hasDiscount: boolean;
  discountPercentage: number;
  displayPrice: number;
}

export function usePrice(product: Product): PriceInfo {
  return useMemo(() => {
    const currentPrice = getCurrentPrice(product);
    const hasDiscount = hasSalePrice(product);
    const discountPercentage = getDiscountPercentage(product);
    
    return {
      currentPrice,
      originalPrice: hasDiscount ? product.price : null,
      hasDiscount,
      discountPercentage,
      displayPrice: currentPrice,
    };
  }, [product]);
}

export function useOrderItemPrice(item: any): PriceInfo {
  return useMemo(() => {
    // For order items, we need to handle both the locked price and current price
    const lockedPrice = parseFloat(item.price);
    let currentPrice = lockedPrice;
    let originalPrice = null;
    let hasDiscount = false;
    let discountPercentage = 0;
    
    // If we have product data with current_price, use that for display
    if (item.product && typeof item.product === 'object') {
      if (item.product.current_price !== undefined) {
        currentPrice = parseFloat(item.product.current_price);
        originalPrice = parseFloat(item.product.price);
        hasDiscount = currentPrice < originalPrice;
        if (hasDiscount) {
          discountPercentage = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
        }
      }
    }
    
    return {
      currentPrice,
      originalPrice,
      hasDiscount,
      discountPercentage,
      displayPrice: currentPrice,
    };
  }, [item]);
}

export function useOrderItemsTotal(items: any[]): number {
  return useMemo(() => {
    return items.reduce((total, item) => {
      const priceInfo = useOrderItemPrice(item);
      return total + (priceInfo.displayPrice * item.quantity);
    }, 0);
  }, [items]);
} 