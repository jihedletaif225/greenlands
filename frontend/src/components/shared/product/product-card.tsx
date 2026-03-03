'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Product, ProductImage as ProductImageType } from '@/types'
import ProductPrice from './product-price'
import AddToCart from './add-to-cart'
import Rating from './rating'
import { Check, ExternalLink, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/lib/utils'
import { useTranslations } from 'next-intl'

type ProductCardVariant = 'search' | 'carousel' | 'grid' | 'affiliate'

interface ProductCardProps {
  product: Product
  variant?: ProductCardVariant
  hideDetails?: boolean
  hideAddToCart?: boolean
  // Affiliate-specific props
  affiliateCommissionRate?: number
  affiliateCode?: string
  onCopyAffiliateLink?: (product: Product) => void
  isLinkCopied?: boolean
}

const CARD_CLASS_BY_VARIANT: Record<ProductCardVariant, string> = {
  search: 'amazon-product-card search-variant',
  carousel: 'amazon-product-card carousel-variant',
  grid: 'amazon-product-card grid-variant',
  affiliate: 'amazon-product-card affiliate-variant',
}

const IMAGE_CLASS_BY_VARIANT: Record<ProductCardVariant, string> = {
  search: 'amazon-product-image-search',
  carousel: 'amazon-product-image-carousel',
  grid: 'amazon-product-image-grid',
  affiliate: 'amazon-product-image-affiliate',
}

const ProductCard = ({
  product,
  variant = 'grid',
  hideDetails = false,
  hideAddToCart = false,
  affiliateCommissionRate,
  affiliateCode,
  onCopyAffiliateLink,
  isLinkCopied = false,
}: ProductCardProps) => {
  const { currentCurrency } = useLanguage()
  const currencySymbol = getCurrencySymbol(currentCurrency)
  const tProduct = useTranslations('Product')
  const tAffiliate = useTranslations('Affiliate')
  const [internalCopied, setInternalCopied] = useState(false)

  const getImageUrl = (image: ProductImageType | string): string => {
    if (typeof image === 'string') {
      return image
    }
    return image.imageUrl
  }

  // Calculate commission amount for affiliate variant
  const getCommissionInfo = () => {
    if (variant !== 'affiliate' || !affiliateCommissionRate) return null

    const priceToUse = (product.salePrice && product.salePrice < product.price)
      ? product.salePrice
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
  const copied = isLinkCopied || internalCopied

  const handleInternalCopyAffiliateLink = async () => {
    if (!affiliateCode) return
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
    if (!baseUrl) return
    const productUrl = `${baseUrl}/products/${product.slug ?? product.id}`
    const affiliateLink = `${productUrl}?ref=${affiliateCode}`

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(affiliateLink)
        setInternalCopied(true)
        setTimeout(() => setInternalCopied(false), 2000)
      } catch {
        setInternalCopied(false)
      }
    }
  }

  return (
    <div className={CARD_CLASS_BY_VARIANT[variant]}>
      {/* Product Image */}
      <Link href={`/products/${product.slug ?? product.id}`} className="block p-amazon">
        <div className={IMAGE_CLASS_BY_VARIANT[variant]}>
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
        <div className="flex flex-1 flex-col justify-between px-amazon-lg pb-amazon">
          <div className="space-y-amazon-sm">
            {/* Product Title */}
            <Link
              href={`/products/${product.slug ?? product.id}`}
              className="amazon-product-title"
            >
              {product.title}
            </Link>

            {/* Rating */}
            <div className="amazon-product-rating">
              <Rating
                rating={product.avgRating || 0}
                count={product.reviewsCount || 0}
                colorClass="text-yellow-400 fill-yellow-400"
                size={4}
              />
            </div>

            {/* Price */}
            <div className={variant === 'affiliate' ? "mt-amazon-sm" : "m-amazon"}>
              <ProductPrice
                isDeal={product.tags?.includes('todays-deal')}
                price={product.currentPrice}
                listPrice={product.salePrice ? product.price : undefined}
                forListing
                hidePromotions={variant === 'affiliate'}
              />
            </div>

            {/* Affiliate Commission Info - PROMINENT */}
            {variant === 'affiliate' && commissionInfo && (
              <div className="bg-amazon-bg-light border border-amazon-border-light rounded-lg p-amazon-lg mb-amazon">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-amazon-green/10 rounded-full flex items-center justify-center mr-amazon">
                      <span className="text-amazon-green font-bold text-amazon-base">%</span>
                    </div>
                    <div>
                      <div className="text-amazon-lg font-bold text-amazon-green">
                        {tAffiliate('Earn Commission', { rate: commissionInfo.rate })}
                      </div>
                      <div className="text-amazon-sm text-amazon-text-secondary">
                        ~{currencySymbol}{commissionInfo.amount.toFixed(2)}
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
              <div className="mb-amazon-sm">
                {product.stock > 0 ? (
                  <div className="amazon-product-stock-in">{tProduct('In Stock')}</div>
                ) : (
                  <div className="amazon-product-stock-out">{tProduct('Out of Stock')}</div>
                )}
              </div>
            )}

            {/* Affiliate Actions */}
            {variant === 'affiliate' && (onCopyAffiliateLink || affiliateCode) && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (onCopyAffiliateLink) {
                      onCopyAffiliateLink(product)
                      return
                    }
                    handleInternalCopyAffiliateLink()
                  }}
                  size="sm"
                  className={`flex-1 font-bold transition-all duration-200 ${copied
                    ? 'bg-amazon-green hover:bg-amazon-green text-white shadow-sm'
                    : 'bg-amazon-yellow hover:bg-amazon-yellow/90 text-amazon-text-primary shadow-sm hover:shadow-md'
                    }`}
                  disabled={copied}
                >
                  {copied ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {tAffiliate('Link Copied')}
                    </>
                  ) : (
                    <>
                      <Link2 className="mr-2 h-4 w-4" />
                      {tAffiliate('Copy Affiliate Link')}
                    </>
                  )}
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="flex-shrink-0 border-amazon-border hover:border-amazon-blue hover:text-amazon-blue bg-white"
                >
                  <Link
                    href={`/products/${product.slug ?? product.id}`}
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
