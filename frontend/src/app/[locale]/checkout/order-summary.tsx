
// src/app/checkout/order-summary.tsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FiLoader } from 'react-icons/fi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SHIPPING_CONFIG } from '@/lib/constants';
import { ProductImage, PaymentMethod } from '@/types';

const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';

const getImageUrl = (images: ProductImage[] | undefined): string => {
  const validImage = images?.find(img => img.image_url);
  return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

interface OrderSummaryProps {
  items: any[];
  totalPrice: number;
  formatCurrency: (amount: number | string) => string;
  hasStockIssue: boolean;
  isLoading: boolean;
  paymentMethod: PaymentMethod;
  error: string | null;
}

export default function OrderSummary({
  items,
  totalPrice,
  formatCurrency,
  hasStockIssue,
  isLoading,
  paymentMethod,
  error
}: OrderSummaryProps) {
  return (
    <div className="lg:col-span-1">
      <Card className="sticky top-8 border-border">
        <CardHeader className="px-6 py-4 border-b border-border bg-muted">
          <CardTitle className="text-lg font-semibold text-foreground">Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* Cart Items */}
          <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
            {items.map(({ product, quantity }, index) => {
              const itemHasStockIssue = quantity > product.stock;
              // ✅ FIX: Use index + product.id to ensure unique keys
              const uniqueKey = `${product.id}-${index}`;
              return (
                <div key={uniqueKey} className={`flex items-center space-x-3 p-3 rounded-lg ${itemHasStockIssue ? 'bg-yellow-50 border border-yellow-200' : 'bg-muted'}`}>
                  <div className="flex-shrink-0 w-16 h-16 relative rounded-lg border border-border overflow-hidden bg-background">
                    <Image
                      src={getImageUrl(product.images)}
                      alt={product.title}
                      fill 
                      sizes="64px" 
                      className="object-contain p-1"
                      onError={(e) => { 
                        const target = e.target as HTMLImageElement;
                        target.src = PLACEHOLDER_IMAGE_PATH; 
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium text-foreground truncate ${itemHasStockIssue ? 'text-yellow-900' : ''}`}>
                      {product.title}
                    </p>
                    <p className="text-xs text-muted-foreground">Qty: {quantity}</p>
                    {itemHasStockIssue && (
                      <p className="text-xs font-medium text-destructive">
                        Only {product.stock} in stock
                      </p>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-foreground">
                    {formatCurrency(product.current_price * quantity)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatCurrency(totalPrice)}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Shipping</span>
              <span className={totalPrice >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "text-green-600 font-medium" : "text-muted-foreground"}>
                {totalPrice >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "FREE" : "Calculated later"}
              </span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Taxes</span>
              <span className="text-muted-foreground">Calculated later</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-foreground pt-3 border-t border-border">
              <span>Order Total</span>
              <span>{formatCurrency(totalPrice)}</span>
            </div>
          </div>

          {/* Place Order Button */}
          <div className="mt-6">
            <Button
              type="submit"
              disabled={
                isLoading ||
                items.length === 0 ||
                hasStockIssue ||
                (!!error && error.toLowerCase().includes('stock'))
              }
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              size="lg"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <FiLoader className="animate-spin h-5 w-5 mr-2" />
                  Processing...
                </div>
              ) : (
                paymentMethod === 'STRIPE' 
                  ? 'Place Order & Proceed to Payment' 
                  : 'Place Order (Cash on Delivery)'
              )}
            </Button>
            
            {hasStockIssue && !isLoading && (
              <p className="mt-2 text-xs text-center text-destructive">Cannot proceed due to stock issues</p>
            )}
          </div>

          {/* Return to Cart */}
          <div className="mt-4 text-center">
            <Link 
              href="/cart" 
              className="text-sm text-primary hover:text-primary/80 font-medium transition-colors"
            >
              Return to Cart
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}