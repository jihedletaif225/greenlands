// src/components/auth/LoginForm.tsx
'use client'

import { loginAction } from '@/lib/actions/auth.actions'
import Link from 'next/link'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useFormState, useFormStatus } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

function SubmitButton() {
    const { pending } = useFormStatus()

    return (
        <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                </>
            ) : (
                'Sign In'
            )}
        </Button>
    )
}

interface LoginFormProps {
    callbackUrl?: string
}

export default function LoginForm({ callbackUrl }: LoginFormProps = {}) {
    const [state, formAction] = useFormState(loginAction, null)

    return (
        <div className="relative">
            {state?.error && (
                <Alert variant="destructive" className="mb-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Login Failed</AlertTitle>
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}

            <form action={formAction} className="space-y-4">
                {/* Hidden field for callback URL */}
                {callbackUrl && (
                    <input type="hidden" name="callbackUrl" value={callbackUrl} />
                )}
                <div>
                    <label htmlFor="username" className="block text-sm font-medium mb-2">
                        Username or Email
                    </label>
                    <Input
                        id="username"
                        name="username"
                        type="text"
                        required
                        placeholder="Enter your username or email"
                    />
                </div>

                <div>
                    <label htmlFor="password" className="block text-sm font-medium mb-2">
                        Password
                    </label>
                    <Input
                        id="password"
                        name="password"
                        type="password"
                        required
                        placeholder="Enter your password"
                    />
                </div>

                <SubmitButton />

                <div className="text-center text-sm">
                    <Link href="/sign-up" className="text-primary hover:underline">
                        Don't have an account? Sign up
                    </Link>
                </div>
            </form>
        </div>
    )
}
