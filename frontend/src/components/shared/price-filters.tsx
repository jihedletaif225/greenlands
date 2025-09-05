'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/utils/currency'
import { getFilterUrl } from '@/lib/utils'
import { useTranslations } from 'next-intl'

interface PriceFiltersProps {
  currentPrice: string
  params: Record<string, string>
}

export default function PriceFilters({ currentPrice, params }: PriceFiltersProps) {
  const { currentCurrency } = useLanguage();
  const currencySymbol = getCurrencySymbol(currentCurrency);
  
  const prices = [
    {
      name: `${currencySymbol}1 to ${currencySymbol}20`,
      value: '1-20',
    },
    {
      name: `${currencySymbol}21 to ${currencySymbol}50`,
      value: '21-50',
    },
    {
      name: `${currencySymbol}51 to ${currencySymbol}1000`,
      value: '51-1000',
    },
  ]
  const t = useTranslations();
  return (
    <div>
      <div className='font-bold'>{t('Search.Price')}</div>
      <ul>
        <li>
          <Link
            className={`${'all' === currentPrice && 'text-primary'}`}
            href={getFilterUrl({ price: 'all', params })}
          >
            All
          </Link>
        </li>
        {prices.map((p) => (
          <li key={p.value}>
            <Link
              href={getFilterUrl({ price: p.value, params })}
              className={`${p.value === currentPrice && 'text-primary'}`}
            >
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
} 