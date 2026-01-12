'use client'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import { Product, ProductImage as ProductImageType } from '@/types'
import ProductPrice from './product-price'
import AddToCart from './add-to-cart'
import Rating from './rating'
import { Check, ExternalLink, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/utils/currency'

type ProductCardVariant = 'search' | 'carousel' | 'grid' | 'affiliate'

interface ProductCardProps {
  product: Product
  variant?: ProductCardVariant
  hideDetails?: boolean
  hideAddToCart?: boolean
  // Affiliate-specific props
  affiliateCommissionRate?: number
  onCopyAffiliateLink?: (product: Product) => void
  isLinkCopied?: boolean
}

const ProductCard = ({
  product,
  variant = 'grid',
  hideDetails = false,
  hideAddToCart = false,
  affiliateCommissionRate,
  onCopyAffiliateLink,
  isLinkCopied = false,
}: ProductCardProps) => {
  const { currentCurrency } = useLanguage()
  const currencySymbol = getCurrencySymbol(currentCurrency)

  const getImageUrl = (image: ProductImageType | string): string => {
    if (typeof image === 'string') {
      return image
    }
    return image.image_url
  }

  // Mock rating data (you can replace with real data from product)
  const rating = 4.5
  const reviewCount = 18

  // Amazon-exact styling using the Amazon CSS classes
  const getCardClasses = () => {
    const base = 'amazon-product-card'
    return `${base} ${variant}-variant`
  }

  const getImageContainerClasses = () => {
    const imageClasses = {
      search: 'amazon-product-image-search',
      carousel: 'amazon-product-image-carousel',
      grid: 'amazon-product-image-grid',
      affiliate: 'amazon-product-image-affiliate'
    }

    return imageClasses[variant]
  }

  // Calculate commission amount for affiliate variant
  const getCommissionInfo = () => {
    if (variant !== 'affiliate' || !affiliateCommissionRate) return null

    const priceToUse = (product.sale_price && product.sale_price < product.price)
      ? product.sale_price
      : product.price

    // Convert from decimal to percentage (e.g., 0.10 -> 10%)
    const ratePercentage = affiliateCommissionRate * 100
    const commissionAmount = priceToUse * affiliateCommissionRate

    // Format percentage with max 1 decimal place
    const formattedRate = ratePercentage % 1 === 0
      ? ratePercentage.toFixed(0)
      : ratePercentage.toFixed(1)

    return {
      rate: formattedRate,
      amount: commissionAmount
    }
  }

  const commissionInfo = getCommissionInfo()

  return (
    <div className={getCardClasses()}>
      {/* Product Image */}
      <Link href={`/products/${product.slug}`} className="block p-amazon">
        <div className={getImageContainerClasses()}>
          <Image
            src={getImageUrl(product.images?.[0]) || '/placeholder.svg'}
            alt={product.title}
            fill
            className="object-contain p-amazon-xs"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />
        </div>
      </Link>

      {/* Product Details */}
      {!hideDetails && (
        <div className="px-3 pb-amazon flex-1 flex flex-col justify-between">
          <div className="space-y-amazon-sm">
            {/* Product Title */}
            <Link
              href={`/products/${product.slug}`}
              className="amazon-product-title"
            >
              {product.title}
            </Link>

            {/* Rating - Hide for affiliate variant to save space */}
            {variant !== 'affiliate' && (
              <div className="amazon-product-rating">
                <Rating
                  rating={rating}
                  count={reviewCount}
                  colorClass="text-yellow-400 fill-yellow-400"
                  size={4}
                />
              </div>
            )}

            {/* Price - Minimal for affiliate variant */}
            {variant === 'affiliate' ? (
              <div className="m-amazon-lg">
                <span className="text-sm text-gray-600">
                  {currencySymbol}{product.current_price}
                </span>
              </div>
            ) : (
              <div className="m-amazon">
                <ProductPrice
                  isDeal={product.tags?.includes('todays-deal')}
                  price={product.current_price}
                  listPrice={product.sale_price ? product.price : undefined}
                  forListing
                  hidePromotions={variant === 'affiliate' as ProductCardVariant}
                />
              </div>
            )}

            {/* Affiliate Commission Info - PROMINENT */}
            {variant === 'affiliate' && commissionInfo && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-2">
                      <span className="text-green-600 font-bold text-sm">%</span>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-green-700">
                        {commissionInfo.rate}% commission
                      </div>
                      <div className="text-sm text-green-600">
                        ~{commissionInfo.amount.toFixed(1)} TND
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-auto space-y-2">
            {/* Stock Status - Only for non-affiliate variants */}
            {variant !== 'affiliate' && (
              <div className="mb-2">
                {product.stock > 0 ? (
                  <div className="amazon-product-stock-in">In Stock</div>
                ) : (
                  <div className="amazon-product-stock-out">Out of Stock</div>
                )}
              </div>
            )}

            {/* Affiliate Actions */}
            {variant === 'affiliate' && onCopyAffiliateLink && (
              <div className="flex gap-2">
                <Button
                  onClick={() => onCopyAffiliateLink(product)}
                  size="sm"
                  className={`flex-1 transition-all duration-200 ${isLinkCopied
                    ? 'bg-green-600 hover:bg-green-700 text-white shadow-md'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-md'
                    }`}
                  disabled={isLinkCopied}
                >
                  {isLinkCopied ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <Link2 className="mr-2 h-4 w-4" />
                      Copy Affiliate Link
                    </>
                  )}
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="flex-shrink-0 border-gray-300 hover:border-blue-600 hover:text-blue-600"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}

            {/* Regular Add to Cart Button */}
            {!hideAddToCart && variant !== 'affiliate' && product.stock > 0 && (
              <div>
                <AddToCart minimal product={product} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ProductCard