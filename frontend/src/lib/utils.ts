
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import qs from 'query-string';
import { Address, Category, CategoryBreadcrumb } from "@/types";

// --- API Helpers ---

export function getApiBaseUrl(): string {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
  return apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
}

// --- UI Helpers ---

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Get the full path/breadcrumb for a category
 */
export function getCategoryPath(category: Category): CategoryBreadcrumb[] {
  const breadcrumbs: CategoryBreadcrumb[] = [];
  let current: Category | undefined = category;

  while (current) {
    breadcrumbs.unshift({
      id: current.id,
      name: current.name,
      slug: current.slug
    });
    current = current.parent ? { ...current.parent } as Category : undefined;
  }

  return breadcrumbs;
}

/**
 * Flatten a hierarchical category tree into a flat array
 */
export function flattenCategoryTree(categories: Category[]): Category[] {
  const flattened: Category[] = [];

  function traverse(category: Category) {
    flattened.push(category);
    if (category.children) {
      category.children.forEach(traverse);
    }
  }

  categories.forEach(traverse);
  return flattened;
}

/**
 * Get all descendant categories (including the category itself)
 */
export function getCategoryDescendants(category: Category): Category[] {
  const descendants: Category[] = [category];

  if (category.children) {
    category.children.forEach(child => {
      descendants.push(...getCategoryDescendants(child));
    });
  }

  return descendants;
}

/**
 * Find a category by slug in a hierarchical structure
 */
export function findCategoryBySlug(categories: Category[], slug: string): Category | null {
  for (const category of categories) {
    if (category.slug === slug) {
      return category;
    }
    if (category.children) {
      const found = findCategoryBySlug(category.children, slug);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Get only parent categories (categories without parents)
 */
export function getParentCategories(categories: Category[]): Category[] {
  return categories.filter(category => !category.isChild);
}

/**
 * Get only child categories (categories with parents)
 */
export function getChildCategories(categories: Category[]): Category[] {
  return categories.filter(category => category.isChild);
}

// --- String Manipulation ---

export const toSlug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^\w\s-]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
    
export function formatId(id: string) {
  return `..${id.substring(id.length - 6)}`;
}

// --- Number Formatting ---

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');
export function formatNumber(number: number) {
  return NUMBER_FORMATTER.format(number);
}

export const formatNumberWithDecimal = (num: number): string => {
  const [int, decimal] = num.toString().split('.');
  return decimal ? `${int}.${decimal.padEnd(2, '0')}` : int;
};

export const formatPercentage = (rate: number | string | undefined | null): string => {
  const numericRate = typeof rate === 'string' ? parseFloat(rate) : rate;
  if (numericRate === undefined || numericRate === null || isNaN(numericRate)) {
    return '0%';
  }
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

export const formatAddress = (address: Address | string | null | undefined): string => {
  if (!address) {
    return 'Not provided';
  }
  if (typeof address === 'string') {
    return address;
  }
  const parts = [address.street, `${address.city}, ${address.state} ${address.postalCode}`, address.country];
  return parts.filter(part => part).join('\n');
};

// Consolidated multi-currency formatter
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
  return currencyData.default
}

export function formatPriceWithLanguage(amount: number, currency: string = 'USD', language: string = 'EN'): string {
  const symbol = getCurrencySymbol(currency)

  // For Arabic: symbol first, for others: symbol last
  if (language === 'AR') {
    return `${symbol} ${amount}`
  } else {
    return `${amount} ${symbol}`
  }
}

export const round2 = (num: number) => Math.round((num + Number.EPSILON) * 100) / 100;

// --- ID Generation ---

export const generateId = () =>
  Array.from({ length: 24 }, () => Math.floor(Math.random() * 10)).join('');

// --- URL Utilities ---

export function formUrlQuery({
  params,
  key,
  value,
}: {
  params: string;
  key: string;
  value: string | null;
}) {
  const currentUrl = qs.parse(params);

  currentUrl[key] = value;

  return qs.stringifyUrl(
    {
      url: window.location.pathname,
      query: currentUrl,
    },
    { skipNull: true },
  );
}

export const getFilterUrl = ({
  params,
  category,
  tag,
  sort,
  price,
  rating,
  page,
}: {
  params: {
    q?: string;
    category?: string;
    tag?: string;
    price?: string;
    rating?: string;
    sort?: string;
    page?: string;
  };
  tag?: string;
  category?: string;
  sort?: string;
  price?: string;
  rating?: string;
  page?: string;
}) => {
  const newParams = { ...params };
  if (category) newParams.category = category;
  if (tag) newParams.tag = toSlug(tag);
  if (price) newParams.price = price;
  if (rating) newParams.rating = rating;
  if (page) newParams.page = page;
  if (sort) newParams.sort = sort;
  return `/search?${new URLSearchParams(newParams).toString()}`;
};

// --- Date and Time Utilities ---

export function calculateFutureDate(days: number) {
  const currentDate = new Date();
  currentDate.setDate(currentDate.getDate() + days);
  return currentDate;
}

export function getMonthName(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(year, month - 1);
  const monthName = date.toLocaleString('default', { month: 'long' });
  const now = new Date();

  if (year === now.getFullYear() && month === now.getMonth() + 1) {
    return `${monthName} Ongoing`;
  }
  return monthName;
}

export function calculatePastDate(days: number) {
  const currentDate = new Date();
  currentDate.setDate(currentDate.getDate() - days);
  return currentDate;
}

export function timeUntilMidnight(): { hours: number; minutes: number } {
  const now = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0); // Set to 12:00 AM (next day)

  const diff = midnight.getTime() - now.getTime(); // Difference in milliseconds
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return { hours, minutes };
}

export const formatDateTime = (dateString: Date) => {
  const dateTimeOptions: Intl.DateTimeFormatOptions = {
    month: 'short', // abbreviated month name (e.g., 'Oct')
    year: 'numeric', // abbreviated month name (e.g., 'Oct')
    day: 'numeric', // numeric day of the month (e.g., '25')
    hour: 'numeric', // numeric hour (e.g., '8')
    minute: 'numeric', // numeric minute (e.g., '30')
    hour12: true, // use 12-hour clock (true) or 24-hour clock (false)
  };
  const dateOptions: Intl.DateTimeFormatOptions = {
    // weekday: 'short', // abbreviated weekday name (e.g., 'Mon')
    month: 'short', // abbreviated month name (e.g., 'Oct')
    year: 'numeric', // numeric year (e.g., '2023')
    day: 'numeric', // numeric day of the month (e.g., '25')
  };
  const timeOptions: Intl.DateTimeFormatOptions = {
    hour: 'numeric', // numeric hour (e.g., '8')
    minute: 'numeric', // numeric minute (e.g., '30')
    hour12: true, // use 12-hour clock (true) or 24-hour clock (false)
  };
  const formattedDateTime: string = new Date(dateString).toLocaleString(
    'en-US',
    dateTimeOptions,
  );
  const formattedDate: string = new Date(dateString).toLocaleString('en-US', dateOptions);
  const formattedTime: string = new Date(dateString).toLocaleString('en-US', timeOptions);
  return {
    dateTime: formattedDateTime,
    dateOnly: formattedDate,
    timeOnly: formattedTime,
  };
};

// --- Error Handling ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const formatError = (error: any): string => {
  if (error.name === 'ZodError') {
    const fieldErrors = Object.keys(error.errors).map((field) => {
      const errorMessage = error.errors[field].message;
      return `${error.errors[field].path}: ${errorMessage}`; // field: errorMessage
    });
    return fieldErrors.join('. ');
  } else if (error.name === 'ValidationError') {
    const fieldErrors = Object.keys(error.errors).map((field) => {
      const errorMessage = error.errors[field].message;
      return errorMessage;
    });
    return fieldErrors.join('. ');
  } else if (error.code === 11000) {
    const duplicateField = Object.keys(error.keyValue)[0];
    return `${duplicateField} already exists`;
  } else {
    // return 'Something went wrong. please try again'
    return typeof error.message === 'string' ? error.message : JSON.stringify(error.message);
  }
};