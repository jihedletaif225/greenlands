export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const formatters: Record<string, Intl.NumberFormat> = {
    USD: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }),
    EUR: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR',
    }),
    GBP: new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }),
    TND: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'TND',
    }),
  }

  const formatter = formatters[currency] || formatters.USD
  return formatter.format(amount)
}

export function getCurrencySymbol(currency: string = 'USD'): string {
  const symbols: Record<string, { default: string; ar?: string }> = {
    USD: { default: '$' },
    EUR: { default: '€' },
    GBP: { default: '£' },
    TND: { default: 'DT', ar: 'د.ت' },
  }
  
  const currencyData = symbols[currency] || symbols.USD
  
  // Comment out Arabic symbol logic to always use DT
  // Return Arabic symbol if language is Arabic and symbol exists
  // if (language === 'AR' && currencyData.ar) {
  //   return currencyData.ar
  // }
  
  return currencyData.default
}

// New function to format price with language-specific positioning
export function formatPriceWithLanguage(amount: number, currency: string = 'USD', language: string = 'EN'): string {
  const symbol = getCurrencySymbol(currency)
  
  // For Arabic: symbol first, for others: symbol last
  if (language === 'AR') {
    return `${symbol} ${amount}`
  } else {
    return `${amount} ${symbol}`
  }
} 