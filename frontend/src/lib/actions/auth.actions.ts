'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath, revalidateTag } from 'next/cache'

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
function parseSetCookieHeader(setCookieHeader: string): Array<{ name: string, value: string }> {
    const cookieList: Array<{ name: string, value: string }> = []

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

import { serverApi } from '@/lib/api/server'
import { User } from '@/types'
import * as DTO from '@/types/api'
import { mapUserDTOToUser } from '@/lib/api/mapping'
import { API_ENDPOINTS } from '@/lib/api/endpoints';

interface LoginActionState {
    error?: string
    success?: boolean
    user?: User | null
}

export async function loginAction(prevState: LoginActionState | null, formData: FormData): Promise<LoginActionState> {
    const username = formData.get('username') as string
    const password = formData.get('password') as string

    if (!username || !password) {
        return { error: 'Username and password are required' }
    }

    try {
        const response = await serverApi.post<DTO.LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, { username, password })
        const { user } = response.data

        // Use the cookie utility instead of manual parsing
        const setCookieHeader = response.headers['set-cookie']
        if (setCookieHeader) {
            await setAuthCookies(Array.isArray(setCookieHeader) ? setCookieHeader.join(', ') : setCookieHeader)
        }

        revalidateTag('user-session')
        revalidatePath('/', 'layout')

        return {
            success: true,
            user: mapUserDTOToUser(user)
        }
    } catch (error: any) {
        console.error('Login error:', error)
        const errorMessage = error.response?.data?.detail || 'Login failed'
        return { error: errorMessage }
    }
}

function getRoleBasedPath(role: string): string {
    switch (role) {
        case 'admin': return '/account/admin'
        case 'vendor': return '/account/vendor'
        case 'affiliate': return '/account/affiliate/dashboard'
        case 'customer': return '/account/customer'
        default: return '/account/customer'
    }
}

function isValidRedirectUrl(url: string): boolean {
    // Security: Only allow relative URLs or same-origin URLs
    try {
        // Allow relative paths
        if (url.startsWith('/')) {
            return true
        }
        // Reject external URLs for security
        return false
    } catch {
        return false
    }
}

export async function logout() {
    try {
        const accessToken = await getAccessToken()

        if (accessToken) {
            await serverApi.post(API_ENDPOINTS.AUTH.LOGOUT)
        }
    } catch (error) {
        console.error('Logout error:', error)
    }

    // Clear cookies using the utility
    await clearAuthCookies()

    // Critical: Clear all cached user data
    revalidateTag('user-session')
    revalidatePath('/', 'layout')

    redirect('/sign-in')
}

/**
 * Get current user session data
 * 
 * NOTE: This is for fetching user data in server components/layouts.
 * Route protection is handled by middleware.ts - middleware ensures
 * users are authenticated BEFORE components render.
 * 
 * Use this when you need:
 * - User data in server components
 * - User info in layouts for rendering
 * - Conditional logic based on user properties
 */
export async function getSession(): Promise<User | null> {
    try {
        const accessToken = await getAccessToken()

        if (!accessToken) {
            return null
        }

        const response = await serverApi.get<DTO.UserDTO>(API_ENDPOINTS.AUTH.ME)
        return mapUserDTOToUser(response.data)
    } catch (error) {
        console.error('Session fetch error:', error)
        return null
    }
}

// Helper function to revalidate user session cache
export async function revalidateUserSession() {
    revalidateTag('user-session')
    revalidatePath('/', 'layout')
}
