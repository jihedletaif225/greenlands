/**
 * EXAMPLE: Optimized Product Grid using the new standardized dimensions
 * 
 * This demonstrates the "Best Practice" implementation using:
 * - Standardized card dimensions (card-desktop: 260px, card-mobile: 170px)
 * - Professional e-commerce spacing (card-gap: 16px desktop, card-gap-sm: 10px mobile)
 * - Consistent aspect ratios (aspect-product: 1/1 for square images)
 * - Amazon-accurate shadows and hover effects
 */

import React from 'react'
import ProductCard from '@/components/shared/product/product-card'
import { Product } from '@/types'

interface OptimizedProductGridProps {
  products: Product[]
  variant?: 'search' | 'carousel' | 'grid' | 'affiliate'
  title?: string
}

const OptimizedProductGrid: React.FC<OptimizedProductGridProps> = ({
  products,
  variant = 'grid',
  title = 'Products'
}) => {
  return (
    <div className="w-full">
      {title && (
        <h2 className="text-xl font-bold text-amazon-text-primary mb-4 font-amazon">
          {title}
        </h2>
      )}
      
      {/* 
        THE OPTIMIZED GRID:
        - Mobile: 2 columns with 10px gaps (gap-card-gap-sm)
        - Desktop: 4 columns with 16px gaps (gap-card-gap)
        - Cards automatically use standardized widths
      */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-card-gap-sm md:gap-card-gap">
        {products.map((product) => (
          <ProductCard 
            key={product.id} 
            product={product} 
            variant={variant}
          />
        ))}
      </div>
      
      {products.length === 0 && (
        <div className="text-center py-12 text-amazon-text-secondary">
          No products found
        </div>
      )}
    </div>
  )
}

export default OptimizedProductGrid

/**
 * USAGE EXAMPLES:
 * 
 * 1. Search Results Page:
 * <OptimizedProductGrid 
 *   products={searchResults} 
 *   variant="search" 
 *   title="Search Results" 
 * />
 * 
 * 2. Category Page:
 * <OptimizedProductGrid 
 *   products={categoryProducts} 
 *   variant="grid" 
 *   title="Electronics" 
 * />
 * 
 * 3. Affiliate Dashboard:
 * <OptimizedProductGrid 
 *   products={affiliateProducts} 
 *   variant="affiliate" 
 *   title="Promote These Products" 
 * />
 * 
 * 4. Homepage Carousel:
 * <OptimizedProductGrid 
 *   products={featuredProducts.slice(0, 8)} 
 *   variant="carousel" 
 *   title="Featured Products" 
 * />
 */