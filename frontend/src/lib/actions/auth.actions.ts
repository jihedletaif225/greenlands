'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath, revalidateTag } from 'next/cache'
import { setAuthCookies, clearAuthCookies, getAccessToken } from '@/lib/utils/cookie-handler'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'

interface LoginActionState {
    error?: string
    success?: boolean
    user?: any
}

export async function loginAction(prevState: LoginActionState | null, formData: FormData) {
    const username = formData.get('username') as string
    const password = formData.get('password') as string

    if (!username || !password) {
        return { error: 'Username and password are required' }
    }

    let data
    
    try {
        const response = await fetch(`${API_URL}/auth/login/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
            credentials: 'include',
        })

        if (!response.ok) {
            const error = await response.json()
            return { error: error.detail || 'Login failed' }
        }

        data = await response.json()
        
        // Use the cookie utility instead of manual parsing
        const setCookieHeader = response.headers.get('set-cookie')
        if (setCookieHeader) {
            await setAuthCookies(setCookieHeader)
        }
        
    } catch (error) {
        console.error('Login error:', error)
        return { error: 'Network error. Please try again.' }
    }

    // Success: Revalidate user session cache
    revalidateTag('user-session')
    revalidatePath('/', 'layout')
    
    // Return success - let client-side handle redirect
    return { success: true, user: data.user }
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
            await fetch(`${API_URL}/auth/cookie/logout/`, {
                method: 'POST',
                headers: {
                    'Cookie': `access_token=${accessToken}`,
                },
            })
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
export async function getSession() {
    try {
        const accessToken = await getAccessToken()
        
        if (!accessToken) {
            return null
        }

        const response = await fetch(`${API_URL}/auth/cookie/me/`, {
            headers: {
                'Cookie': `access_token=${accessToken}`,
            },
            cache: 'no-store',
        })

        if (!response.ok) {
            return null
        }

        return await response.json()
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
