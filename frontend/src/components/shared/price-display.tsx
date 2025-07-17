'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/utils/currency'

interface PriceDisplayProps {
  priceRange: string
}

export default function PriceDisplay({ priceRange }: PriceDisplayProps) {
  const { currentCurrency } = useLanguage();
  const currencySymbol = getCurrencySymbol(currentCurrency);
  
  return (
    <span>Price: {currencySymbol}{priceRange}</span>
  )
} 