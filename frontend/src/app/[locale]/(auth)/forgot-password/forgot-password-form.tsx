'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, CheckCircle, Mail } from 'lucide-react'
import Link from 'next/link'
import api from '@/utils/axios'
import { isAxiosError } from 'axios'

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

export default function ForgotPasswordForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (values: ForgotPasswordFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      await api.post('/auth/password-reset/', {
        email: values.email,
      })

      setSuccess(true)
      setError(null)
    } catch (err: unknown) {
      console.error('Password reset request failed:', err)
      let errorMessage = 'Failed to send reset email. Please try again.'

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
          <CheckCircle className="h-12 w-12 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900">Check Your Email</h3>
        <p className="text-gray-600">
          We've sent a password reset link to <strong>{form.getValues('email')}</strong>
        </p>
        <p className="text-sm text-gray-500">
          If you don't see the email, check your spam folder. The link will expire in 1 hour.
        </p>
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
              className="pl-10 bg-white border-gray-300 text-gray-900 focus:border-green-500 focus:ring-green-500"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-green-600 hover:bg-green-700 text-white"
        >
          {isLoading ? 'Sending Reset Link...' : 'Send Reset Link'}
        </Button>
      </form>

      <div className="text-center">
        <p className="text-sm text-gray-600">
          Remember your password?{' '}
          <Link href="/sign-in" className="font-medium text-green-600 hover:text-green-500">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  )
}