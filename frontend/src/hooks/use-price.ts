// src/hooks/use-price.ts

import { useMemo } from 'react';
import { formatCurrency } from '@/lib/utils'
import { Product } from '@/types';
import { getCurrentPrice, hasSalePrice, getDiscountPercentage } from '@/lib/utils/price';

export interface PriceInfo {
  currentPrice: number;
  originalPrice: number | null;
  hasDiscount: boolean;
  discountPercentage: number;
  displayPrice: number;
}

// =================================================================
// 1. A new helper function for pure calculation (no hooks)
// =================================================================
function calculateOrderItemPrice(item: any): PriceInfo {
  const lockedPrice = Number(item?.price ?? 0);
  let currentPrice = lockedPrice;
  let originalPrice = null;
  let hasDiscount = false;
  let discountPercentage = 0;

  if (item.product && typeof item.product === 'object') {
    const productCurrent = item.product.currentPrice ?? item.product.current_price;
    const productPrice = item.product.price;
    if (productCurrent !== undefined && productPrice !== undefined) {
      currentPrice = Number(productCurrent);
      originalPrice = Number(productPrice);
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
}

// Original usePrice hook remains the same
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

// =================================================================
// 2. This hook now uses the helper function
// =================================================================
export function useOrderItemPrice(item: any): PriceInfo {
  return useMemo(() => calculateOrderItemPrice(item), [item]);
}

// =================================================================
// 3. This hook is now fixed and calls the helper function inside the loop
// =================================================================
export function useOrderItemsTotal(items: any[]): number {
  return useMemo(() => {
    return items.reduce((total, item) => {
      // We now call the regular function, not the hook
      const priceInfo = calculateOrderItemPrice(item);
      return total + (priceInfo.displayPrice * item.quantity);
    }, 0);
  }, [items]);
}
