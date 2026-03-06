'use client'
import { cn, round2 } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/lib/utils'
import { useTranslations } from 'next-intl'

const ProductPrice = ({
  price,
  className,
  listPrice,
  isDeal = false,
  forListing: _forListing = true,
  plain = false,
  subtle = false,
  hidePromotions = false,
}: {
  price: string | number
  isDeal?: boolean
  listPrice?: string | number | null
  className?: string
  forListing?: boolean
  plain?: boolean
  subtle?: boolean
  hidePromotions?: boolean
}) => {
  const { currentCurrency } = useLanguage()
  const currencySymbol = getCurrencySymbol(currentCurrency)
  const tProduct = useTranslations('Product')

  // Safely convert potential string prices to numbers for calculation
  const numericPrice = typeof price === 'string' ? parseFloat(price) : price
  const numericListPrice =
    typeof listPrice === 'string'
      ? parseFloat(listPrice)
      : listPrice ?? 0

  // Use the selected currency
  const currency = {
    code: currentCurrency,
    symbol: currencySymbol,
  }
  const finalPrice = round2(numericPrice)
  const originalPrice = round2(numericListPrice)

  const discountPercent =
    originalPrice > 0
      ? Math.round(100 - (finalPrice / originalPrice) * 100)
      : 0

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.code,
    }).format(value)

  // greenland-style price formatting
  const formatgreenlandPrice = (value: number) => {
    const stringValue = value.toString()
    const [intValue, floatValue] = stringValue.includes('.')
      ? stringValue.split('.')
      : [stringValue, '00']

    const textColor = subtle ? 'text-greenland-text-secondary' : 'text-greenland-text'
    const textSize = subtle ? 'text-base' : 'text-lg'
    const intSize = subtle ? 'text-lg' : 'text-xl'

    return (
      <span className={`${textSize} font-normal ${textColor}`}>
        <span className="text-sm align-top">{currency.symbol}</span>
        <span className={`${intSize} font-normal`}>{intValue}</span>
        <span className="text-sm align-top">{floatValue.padEnd(2, '0')}</span>
      </span>
    )
  }

  return plain ? (
    formatCurrency(finalPrice)
  ) : originalPrice === 0 || !originalPrice ? (
    // Single price (no discount)
    <div className={cn('', className)}>
      {formatgreenlandPrice(finalPrice)}
    </div>
  ) : isDeal && !hidePromotions ? (
    // Deal pricing (greenland style) - only show if not hiding promotions
    <div className='space-y-1'>
      <div className='flex items-center gap-2'>
        <span className='rounded bg-greenland-red px-2 py-1 text-xs text-white'>
          -{discountPercent}%
        </span>
        <span className='text-xs font-bold text-greenland-red'>
          {tProduct('Limited time deal')}
        </span>
      </div>
      <div className='flex items-baseline gap-2'>
        {formatgreenlandPrice(finalPrice)}
        <span className='text-greenland-sm text-greenland-text-secondary line-through'>
          {formatCurrency(originalPrice)}
        </span>
      </div>
    </div>
  ) : hidePromotions ? (
    // Simple price for affiliate variant (no promotional labels)
    <div className={cn('', className)}>
      {formatgreenlandPrice(finalPrice)}
    </div>
  ) : (
    // Regular discount pricing
    <div className='space-y-1'>
      <div className='flex items-baseline gap-2'>
        <span className='text-greenland-sm font-normal text-greenland-red'>
          -{discountPercent}%
        </span>
        {formatgreenlandPrice(finalPrice)}
      </div>
      <div className='text-greenland-xs text-greenland-text-secondary'>
        {tProduct('List price')}: <span className='line-through'>{formatCurrency(originalPrice)}</span>
      </div>
    </div>
  )
}

export default ProductPrice
