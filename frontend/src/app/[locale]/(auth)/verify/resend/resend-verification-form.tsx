'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, CheckCircle, Mail, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { clientApi as api } from '@/lib/api/client'
import { isAxiosError } from 'axios'
import { API_ENDPOINTS } from '@/lib/api/endpoints'

const resendVerificationSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

type ResendVerificationFormData = z.infer<typeof resendVerificationSchema>

export default function ResendVerificationForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const form = useForm<ResendVerificationFormData>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (values: ResendVerificationFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      await api.post(API_ENDPOINTS.AUTH.RESEND_VERIFICATION, {
        email: values.email,
      })

      setSuccess(true)
      setError(null)
    } catch (err: unknown) {
      console.error('Resend verification failed:', err)
      let errorMessage = 'Failed to send verification email. Please try again.'

      if (isAxiosError(err)) {
        const responseData = err.response?.data
        if (responseData?.detail) {
          errorMessage = responseData.detail
        } else if (responseData?.message) {
          errorMessage = responseData.message
        }
      }

      setError(errorMessage)
      setSuccess(false)
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <CheckCircle className="h-12 w-12 text-brand-primary" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900">Verification Email Sent!</h3>
        <p className="text-gray-600">
          We've sent a new verification link to <strong>{form.getValues('email')}</strong>
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-blue-900 mb-2">What to do next:</h4>
          <ul className="text-sm text-blue-800 space-y-1 text-left">
            <li>• Check your email inbox</li>
            <li>• Look in your spam/junk folder too</li>
            <li>• Click the verification link in the email</li>
            <li>• Return here to sign in once verified</li>
          </ul>
        </div>
        <div className="pt-4">
          <Button
            onClick={() => {
              setSuccess(false)
              form.reset()
            }}
            variant="outline"
            className="w-full"
          >
            Send Another Email
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-gray-700">
            Email Address
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder="Enter your email address"
              {...form.register('email')}
              disabled={isLoading}
              className="pl-10 bg-white border-gray-300 text-gray-900 focus:border-brand-primary focus:ring-brand-primary"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-brand-primary hover:bg-brand-secondary text-white"
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5" />
              Sending Verification Email...
            </>
          ) : (
            'Send Verification Email'
          )}
        </Button>
      </form>

      <div className="text-center">
        <p className="text-sm text-gray-600">
          Remember your password?{' '}
          <Link href="/sign-in" className="font-medium text-brand-primary hover:text-brand-secondary">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  )
}
