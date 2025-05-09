// src/utils/formatters.ts

/**
 * Formats a number or string into a currency string (e.g., $1,234.56).
 * Uses USD by default.
 */
export const formatCurrency = (amount: string | number | null | undefined, currency = 'USD', locale = 'en-US'): string => {
  const numberAmount = Number(amount);
  if (isNaN(numberAmount)) {
    return '$0.00'; // Or handle as needed, e.g., return '' or throw error
  }
  return new Intl.NumberFormat(locale, { style: 'currency', currency: currency }).format(numberAmount);
};

/**
 * Formats a number (representing a rate like 0.10) into a percentage string (e.g., 10%).
 */
// export const formatPercentage = (rate: number | null | undefined, locale = 'en-US'): string => {
//     return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(rate) || 0);
// };

export const formatPercentage = (rate: number | string | undefined | null): string => {
  const numericRate = typeof rate === 'string' ? parseFloat(rate) : rate;
  if (numericRate === undefined || numericRate === null || isNaN(numericRate)) {
      return '0%'; // Or 'N/A'
  }
  // Assuming rate is like 0.05 for 5%
  return new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(numericRate);
};

export const formatDate = (dateString: string | undefined | null): string => {
  if (!dateString) return 'N/A';
  try {
      return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(dateString));
  } catch (e) {
      console.error("Error formatting date:", dateString, e);
      return 'Invalid Date';
  }
};
