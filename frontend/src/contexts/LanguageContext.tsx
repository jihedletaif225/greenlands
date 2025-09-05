'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface Currency {
  code: string
  name: string
  symbol: string
  symbol_ar?: string
}

interface LanguageContextType {
  currentLanguage: string
  currentCurrency: string
  currencies: Currency[]
  setLanguage: (language: string) => void
  setCurrency: (currency: string) => void
  isRTL: boolean
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

interface LanguageProviderProps {
  children: ReactNode
}

// Currencies array with language-specific symbols
const currencies: Currency[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  {
    code: 'TND',
    name: 'Dinar Tunisien',
    symbol: 'DT',      // Default symbol for EN, FR, etc.
    symbol_ar: 'د.ت'   // Specific symbol for Arabic
  },
]

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [currentLanguage, setCurrentLanguage] = useState('EN')
  const [currentCurrency, setCurrentCurrency] = useState('TND') // Changed default to TND

  const setLanguage = (language: string) => {
    setCurrentLanguage(language)
    // Auto-set currency based on language
    if (language === 'AR') {
      setCurrentCurrency('TND')
    } else if (language === 'FR') {
      setCurrentCurrency('TND') // Changed to TND
    } else if (language === 'ES') {
      setCurrentCurrency('TND') // Changed to TND
    } else {
      setCurrentCurrency('TND') // Changed to TND
    }
  }

  const setCurrency = (currency: string) => {
    setCurrentCurrency(currency)
  }

  // const isRTL = currentLanguage === 'AR'

  // // Apply RTL direction to document when Arabic is selected
  // useEffect(() => {
  //   if (isRTL) {
  //     document.documentElement.dir = 'rtl'
  //     document.documentElement.lang = 'ar'
  //   } else {
  //     document.documentElement.dir = 'ltr'
  //     document.documentElement.lang = 'en'
  //   }
  // }, [isRTL])

  const value = {
    currentLanguage,
    currentCurrency,
    currencies,
    setLanguage,
    setCurrency,
    isRTL: currentLanguage === 'AR'
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
} 

// src/contexts/CurrencyContext.tsx
// 'use client'

// import React, { createContext, useContext, useState, ReactNode } from 'react';

// interface Currency {
//   code: string;
//   name: string;
//   symbol: string;
//   symbol_ar?: string;
// }

// interface CurrencyContextType {
//   currentCurrency: string;
//   currencies: Currency[];
//   setCurrency: (currency: string) => void;
// }

// const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

// interface CurrencyProviderProps {
//   children: ReactNode;
// }

// const currencies: Currency[] = [
//   { code: 'USD', name: 'US Dollar', symbol: '$' },
//   { code: 'EUR', name: 'Euro', symbol: '€' },
//   { code: 'TND', name: 'Dinar Tunisien', symbol: 'DT', symbol_ar: 'د.ت' },
// ];

// export function CurrencyProvider({ children }: CurrencyProviderProps) {
//   const [currentCurrency, setCurrentCurrency] = useState('TND');

//   const setCurrency = (currency: string) => {
//     setCurrentCurrency(currency);
//   };

//   const value = {
//     currentCurrency,
//     currencies,
//     setCurrency,
//   };

//   return (
//     <CurrencyContext.Provider value={value}>
//       {children}
//     </CurrencyContext.Provider>
//   );
// }

// export function useCurrency() {
//   const context = useContext(CurrencyContext);
//   if (context === undefined) {
//     throw new Error('useCurrency must be used within a CurrencyProvider');
//   }
//   return context;
// }