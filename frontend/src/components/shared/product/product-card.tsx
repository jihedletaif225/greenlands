'use client'
import { useState } from 'react'
import { Product } from '@/types'
import AddToCart from './add-to-cart'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { ProductCardImage } from './product-card-image'
import { ProductCardInfo } from './product-card-info'
import { AffiliateActions } from './affiliate-actions'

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
  search: 'greenland-product-card search-variant',
  carousel: 'greenland-product-card carousel-variant',
  grid: 'greenland-product-card grid-variant',
  affiliate: 'greenland-product-card affiliate-variant',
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
  const [internalCopied, setInternalCopied] = useState(false)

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
      <ProductCardImage product={product} variant={variant} />

      {/* Product Details */}
      {!hideDetails && (
        <div className="flex flex-1 flex-col justify-between px-greenland-lg pb-greenland">

          <ProductCardInfo
            product={product}
            variant={variant}
            currencySymbol={currencySymbol}
            commissionInfo={commissionInfo}
          />

          <div className="mt-auto space-y-2">
            {/* Stock Status - Only for non-affiliate variants */}
            {variant !== 'affiliate' && (
              <div className="mb-greenland-sm">
                {product.stock > 0 ? (
                  <div className="greenland-product-stock-in">{tProduct('In Stock')}</div>
                ) : (
                  <div className="greenland-product-stock-out">{tProduct('Out of Stock')}</div>
                )}
              </div>
            )}

            {/* Affiliate Actions */}
            {variant === 'affiliate' && (onCopyAffiliateLink || affiliateCode) && (
              <AffiliateActions
                product={product}
                copied={copied}
                onCopyAction={() => {
                  if (onCopyAffiliateLink) {
                    onCopyAffiliateLink(product)
                    return
                  }
                  handleInternalCopyAffiliateLink()
                }}
              />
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
