
// src/components/products/ProductCard.tsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingBagIcon } from 'lucide-react';
import { Product } from '@/types/'; // Import the new Product type
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency } from '@/utils/currency';

interface ProductCardProps {
  product: Product; // Use the new Product type
}

export default function ProductCard({ product }: ProductCardProps) {
  const { currentCurrency } = useLanguage();
  const primaryImage = product.images?.[0];
  const productUrl = `/products/${product.slug}`; // Or use product.slug if available

  // --- FIX: Use image_url ---
  const imageUrl = primaryImage?.image_url; // <-- Get the correct URL field

  return (
    <Link
      href={productUrl}
      className="group flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm transition-all duration-300 ease-in-out hover:shadow-xl hover:border-primary/30 dark:border-gray-700 dark:hover:border-primary/50"
    >
      {/* Image container with a consistent square aspect ratio */}
      <div className="relative w-full aspect-square overflow-hidden bg-muted/50 dark:bg-muted/20">
        {imageUrl ? (                      // <-- Check if imageUrl exists
          <Image
            src={imageUrl}                 // <-- Use imageUrl as the source
            alt={primaryImage?.alt_text || product.title} // Use optional chaining for alt_text
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 768px) 45vw, (max-width: 1024px) 30vw, 23vw"
            className="object-cover transition-transform duration-300 ease-in-out group-hover:scale-105"
            placeholder="blur"
            blurDataURL="/placeholder-image.png"
            onError={(e) => {
              // This onError is for the Next/Image component itself
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/placeholder-image.png';
              e.currentTarget.alt = 'Placeholder image';
              e.currentTarget.style.objectFit = 'contain';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted/30 dark:bg-muted/10">
            <ShoppingBagIcon className="h-12 w-12 text-muted-foreground/50" /> {/* Example placeholder icon */}
          </div>
        )}
      </div>
      <div className="flex flex-grow flex-col p-3 sm:p-4">
        <h3
          className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary sm:text-base"
          title={product.title}
        >
          {product.title}
        </h3>
        {product.category && (
           <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1">{product.category.name}</p>
        )}
        <div className="mt-auto pt-2 sm:pt-3"> {/* Push price to the bottom */}
          {product.sale_price && product.sale_price < product.price ? (
            <div className="flex items-baseline gap-2">
              <p className="text-lg font-bold text-destructive sm:text-xl">{formatCurrency(product.sale_price, currentCurrency)}</p>
              <p className="text-sm text-muted-foreground line-through sm:text-base">{formatCurrency(product.price, currentCurrency)}</p>
            </div>
          ) : (
            <p className="text-lg font-bold text-foreground sm:text-xl">{formatCurrency(product.price, currentCurrency)}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
