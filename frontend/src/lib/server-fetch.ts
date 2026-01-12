// @/lib/api/server-fetch.ts
'use server'

import { getAccessToken } from '@/lib/utils/cookie-handler'

// Senior Tip: Use the internal Docker service name for server-to-server calls
// If NEXT_SERVER_API_URL is not set (locally), fallback to public URL
const INTERNAL_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://backend:8000/api/v1'

export async function serverFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const accessToken = await getAccessToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }

  if (options.headers) {
    const optionsHeaders = options.headers as Record<string, string>
    Object.assign(headers, optionsHeaders)
  }

  // Pass the JWT through
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  // Use the internal Docker URL for faster communication
  const url = endpoint.startsWith('http') ? endpoint : `${INTERNAL_API_URL}${endpoint}`

  return fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  })
}