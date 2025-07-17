'use client';

import { useLanguage } from '@/contexts/LanguageContext';

interface PriceProps {
  amount: string | number;
}

export default function Price({ amount }: PriceProps) {
  const { currentCurrency, currentLanguage, currencies } = useLanguage();

  // Find the full data object for the current currency
  const currencyData = currencies.find(c => c.code === currentCurrency);

  // Fallback if the currency isn't found in our list
  if (!currencyData) {
    return <span>${amount}</span>;
  }

  // 1. Determine the correct symbol based on the language
  const symbol = currencyData.symbol;
  // Comment out Arabic symbol logic to always use DT
  // if (currentLanguage === 'AR' && currencyData.symbol_ar) {
  //   symbol = currencyData.symbol_ar;
  // }

  // 2. Format the price string based on language conventions
  // For Arabic: symbol first. For others (like English/French): symbol last.
  const formattedPrice = currentLanguage === 'AR'
    ? `${symbol} ${amount}`
    : `${amount} ${symbol}`;

  return <span>{formattedPrice}</span>;
} 