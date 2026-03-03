'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import { formatCurrency, getCurrencySymbol } from '@/lib/utils';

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