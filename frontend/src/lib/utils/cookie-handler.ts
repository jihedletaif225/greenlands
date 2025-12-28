'use server'

import { cookies } from 'next/headers'

interface CookieOptions {
  httpOnly?: boolean
  secure?: boolean
  sameSite?: 'strict' | 'lax' | 'none'
  path?: string
  maxAge?: number
}

/**
 * Parse Django's set-cookie header and extract JWT tokens
 */
function parseSetCookieHeader(setCookieHeader: string): Array<{name: string, value: string}> {
  const cookieList: Array<{name: string, value: string}> = []
  
  // Handle multiple cookies in single header
  const cookiePairs = setCookieHeader.split(',').map(c => c.trim())
  
  for (const cookiePair of cookiePairs) {
    const [cookieData] = cookiePair.split(';')
    const [name, value] = cookieData.split('=')
    
    if (name && value && (name.trim() === 'access_token' || name.trim() === 'refresh_token')) {
      cookieList.push({
        name: name.trim(),
        value: value.trim()
      })
    }
  }
  
  return cookieList
}

/**
 * Set JWT tokens as HTTP-only cookies
 */
export async function setAuthCookies(setCookieHeader: string): Promise<void> {
  const cookieStore = await cookies()
  const parsedCookies = parseSetCookieHeader(setCookieHeader)
  
  for (const cookie of parsedCookies) {
    const options: CookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: cookie.name === 'access_token' ? 60 * 20 : 60 * 60 * 24, // 20min vs 24h
    }
    
    cookieStore.set(cookie.name, cookie.value, options)
  }
}

/**
 * Clear authentication cookies
 */
export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete('access_token')
  cookieStore.delete('refresh_token')
}

/**
 * Get access token from cookies
 */
export async function getAccessToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('access_token')?.value || null
}