'use server'

import { getAccessToken } from '@/lib/utils/cookie-handler'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

/**
 * Server-side fetch helper for Django REST Framework JWT authentication
 * 
 * This helper automatically includes JWT tokens from HTTP-only cookies
 * for server-side API calls in Next.js App Router.
 * 
 * Usage:
 * - Use in Server Components, Server Actions, and Route Handlers
 * - Automatically handles JWT authentication via cookies
 * - Provides consistent error handling
 */
export async function serverFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const accessToken = await getAccessToken()
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
  
  // Add any additional headers from options
  if (options.headers) {
    const optionsHeaders = options.headers as Record<string, string>
    Object.assign(headers, optionsHeaders)
  }
  
  // Include JWT token if available
  if (accessToken) {
    headers['Cookie'] = `access_token=${accessToken}`
  }
  
  const url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`
  
  return fetch(url, {
    ...options,
    headers,
    cache: 'no-store', // Disable caching for authenticated requests
  })
}

/**
 * Server-side fetch helper with automatic JSON parsing and error handling
 */
export async function serverFetchJson<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await serverFetch(endpoint, options)
  
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`API Error ${response.status}: ${errorText}`)
  }
  
  return response.json()
}

/**
 * Check if user is authenticated (has valid JWT token)
 * 
 * NOTE: This is for server-side component logic only.
 * Route protection is handled by middleware.ts - use that for route-level checks.
 * 
 * Use this when you need to check auth status inside server components
 * (e.g., conditional rendering based on auth state).
 */
export async function isAuthenticated(): Promise<boolean> {
  const accessToken = await getAccessToken()
  return !!accessToken
}