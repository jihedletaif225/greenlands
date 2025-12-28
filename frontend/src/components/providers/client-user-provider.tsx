'use client'

import { createContext, useContext, ReactNode, useState, useEffect, useTransition, useCallback } from 'react'
import { getSession, logout as logoutAction, loginAction } from '@/lib/actions/auth.actions'
import { useRouter } from 'next/navigation'
import { useActionState } from 'react'

interface User {
    id: number
    username: string
    email: string
    role: string
    name?: string
    affiliate_code?: string
    affiliate_status?: string
}

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

interface UserContextType {
    user: User | null
    isAuthenticated: boolean
    isLoading: boolean
    refreshUser: () => Promise<void>
    signOut: (callbackUrl?: string) => Promise<void>
    signIn: (callbackUrl?: string) => void
    hasRole: (role: string | string[]) => boolean
    status: AuthStatus
    useLoginForm: () => {
        error: string | undefined
        isPending: boolean
        formAction: (formData: FormData) => void
    }
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export function ClientUserProvider({
    children,
    initialUser
}: {
    children: ReactNode
    initialUser: User | null
}) {
    const [user, setUser] = useState<User | null>(initialUser)
    const [isLoading, setIsLoading] = useState(false)
    const [isPending, startTransition] = useTransition()
    const router = useRouter()

    // Sync with server state when initialUser changes (after login/logout)
    useEffect(() => {
        setUser(initialUser)
    }, [initialUser])

    const refreshUser = useCallback(async () => {
        setIsLoading(true)
        try {
            const userData = await getSession()
            setUser(userData)
        } catch (error) {
            console.error('Failed to refresh user:', error)
            setUser(null)
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Simple logout - no manual Server Action needed
    const signOut = async (callbackUrl?: string) => {
        startTransition(async () => {
            try {
                await logoutAction()
                // logoutAction handles redirect, but we can override
                if (callbackUrl) {
                    router.push(callbackUrl)
                }
            } catch (error) {
                console.error('Logout failed:', error)
            }
        })
    }

    // Simple sign in redirect
    const signIn = (callbackUrl?: string) => {
        const url = callbackUrl 
            ? `/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`
            : '/sign-in'
        router.push(url)
    }

    // Check if user has specific role
    const hasRole = useCallback((role: string | string[]) => {
        if (!user) return false
        const roles = Array.isArray(role) ? role : [role]
        return roles.includes(user.role)
    }, [user])

    // Login form helper (no manual Server Action needed)
    const useLoginForm = () => {
        const [state, formAction, isPending] = useActionState(loginAction, null)
        
        // If login was successful, refresh user data
        useEffect(() => {
            if (state?.success) {
                refreshUser()
            }
        }, [state?.success])
        
        return {
            error: state?.error,
            isPending,
            formAction
        }
    }

    const totalLoading = isLoading || isPending
    const status = totalLoading ? 'loading' : (!!user ? 'authenticated' : 'unauthenticated')

    return (
        <UserContext.Provider value={{ 
            user, 
            isAuthenticated: !!user, 
            isLoading: totalLoading,
            refreshUser,
            signOut,
            signIn,
            hasRole,
            status,
            useLoginForm
        }}>
            {children}
        </UserContext.Provider>
    )
}

export function useUser() {
    const context = useContext(UserContext)
    if (context === undefined) {
        throw new Error('useUser must be used within UserProvider')
    }
    return context
}
