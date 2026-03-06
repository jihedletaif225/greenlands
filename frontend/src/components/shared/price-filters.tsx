'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCurrencySymbol } from '@/lib/utils'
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
      name: `DT1 to DT20`,
      value: '1-20',
    },
    {
      name: `DT21 to DT50`,
      value: '21-50',
    },
    {
      name: `DT51 to DT100`,
      value: '51-100',
    },
    {
      name: `DT101 to DT200`,
      value: '101-200',
    },
    {
      name: `DT201 to DT500`,
      value: '201-500',
    },
    {
      name: `DT501 to DT1000`,
      value: '501-1000',
    },
  ]
  const t = useTranslations();

  return (
    <div>
      <div className='font-bold greenland-text-primary p-greenland-xs'>{t('Search.Price')}</div>
      <ul className='space-y-1'>
        <li>
          <Link
            className={`greenland-filter-link ${'all' === currentPrice && 'active'}`}
            href={getFilterUrl({ price: 'all', params })}
          >
            All
          </Link>
        </li>
        {prices.map((p) => (
          <li key={p.value}>
            <Link
              href={getFilterUrl({ price: p.value, params })}
              className={`greenland-filter-link ${p.value === currentPrice && 'active'}`}
            >
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
} 