'use client'

import * as React from 'react'
import Image from 'next/image'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

import { useLanguage } from '@/contexts/LanguageContext'

export default function LanguageSwitcher() {
  const { currentLanguage, currentCurrency, setLanguage, setCurrency } = useLanguage()

  const languages = [
    { code: 'EN', name: 'English', flag: 'us' },
    { code: 'FR', name: 'French', flag: 'fr' },
    { code: 'ES', name: 'Spanish', flag: 'es' },
    { code: 'AR', name: 'العربية', flag: 'tn' },
  ]

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'TND', name: 'Dinar Tunisien', symbol: 'DT' },
  ]

  const currentLanguageData = languages.find((l) => l.code === currentLanguage)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center px-2 h-[40px] text-white border border-transparent hover:border-orange-400 hover:shadow-sm transition rounded-sm cursor-pointer">
        <Image
          src={`https://flagcdn.com/w40/${currentLanguageData?.flag || 'us'}.png`}
          alt={currentLanguageData?.name || 'flag'}
          width={20}
          height={12}
          className="mr-1 object-cover"
        />
        <span className="text-xs font-medium">{currentLanguage}</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-60 shadow-lg border border-gray-200 bg-white z-50">
        <DropdownMenuLabel className="text-sm font-semibold text-gray-700 px-2 py-1">Language</DropdownMenuLabel>
        {languages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => setLanguage(language.code)}
            className="hover:bg-gray-100 px-2 py-1 cursor-pointer flex justify-between items-center w-full"
          >
            <div className="flex items-center gap-2 text-sm">
              <Image
                src={`https://flagcdn.com/w40/${language.flag}.png`}
                alt={language.name}
                width={20}
                height={12}
                className="object-cover"
              />
              <span>{language.name}</span>
            </div>
            {currentLanguage === language.code && (
              <span className="text-xs text-gray-500">●</span>
            )}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="text-sm font-semibold text-gray-700 px-2 py-1">Currency</DropdownMenuLabel>
        {currencies.map((currency) => (
          <DropdownMenuItem
            key={currency.code}
            onClick={() => setCurrency(currency.code)}
            className="hover:bg-gray-100 px-2 py-1 cursor-pointer flex justify-between items-center w-full"
          >
            <div className="flex items-center gap-2 text-sm">
              <span className="text-base">{currency.symbol}</span>
              <span>{currency.code} - {currency.name}</span>
            </div>
            {currentCurrency === currency.code && (
              <span className="text-xs text-gray-500">●</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
