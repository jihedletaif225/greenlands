'use client'
import { cn, round2 } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/utils/currency'
import { useTranslations } from 'next-intl'


const ProductPrice = ({
  price,
  className,
  listPrice,
  isDeal = false,
  forListing = true,
  plain = false,
}: {
  price: string | number
  isDeal?: boolean
  listPrice?: string | number | null
  className?: string
  forListing?: boolean
  plain?: boolean
}) => {
  const { currentCurrency } = useLanguage()
  const currencySymbol = getCurrencySymbol(currentCurrency)
  const t = useTranslations()
  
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
  const stringValue = finalPrice.toString()
  const [intValue, floatValue] = stringValue.includes('.')
    ? stringValue.split('.')
    : [stringValue, '']

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.code,
    }).format(value)

  return plain ? (
    formatCurrency(finalPrice)
  ) : originalPrice === 0 ? (
    <div className={cn('text-3xl', className)}>
      <span className='text-xs align-super'>{currency.symbol}</span>
      {intValue}
      <span className='text-xs align-super'>{floatValue || '00'}</span>
    </div>
  ) : isDeal ? (
    <div className='space-y-2'>
      <div className='flex justify-center items-center gap-2'>
        <span className='bg-red-700 rounded-sm p-1 text-white text-sm font-semibold'>
          {discountPercent}% {t('Product.Off')}
        </span>
        <span className='text-red-700 text-xs font-bold'>
          {t('Product.Limited time deal')}
        </span>
      </div>
      <div
        className={`flex ${forListing && 'justify-center'} items-center gap-2`}
      >
        <div className={cn('text-3xl', className)}>
          <span className='text-xs align-super'>{currency.symbol}</span>
          {intValue}
          <span className='text-xs align-super'>{floatValue || '00'}</span>
        </div>
        <div className='text-muted-foreground text-xs py-2'>
          {t('Product.Was')}:{' '}
          <span className='line-through'>{formatCurrency(originalPrice)}</span>
        </div>
      </div>
    </div>
  ) : (
    <div className=''>
      <div className='flex justify-center gap-3'>
        <div className='text-3xl text-orange-700'>-{discountPercent}%</div>
        <div className={cn('text-3xl', className)}>
          <span className='text-xs align-super'>{currency.symbol}</span>
          {intValue}
          <span className='text-xs align-super'>{floatValue || '00'}</span>
        </div>
      </div>
      <div className='text-muted-foreground text-xs py-2'>
        {t('Product.List price')}:{' '}
        <span className='line-through'>{formatCurrency(originalPrice)}</span>
      </div>
    </div>
  )
}

export default ProductPrice
