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
import { clientApi as api } from '@/lib/api/client'
import { isAxiosError } from 'axios'
import { useTranslations } from 'next-intl'
import { API_ENDPOINTS } from '@/lib/api/endpoints'

export default function ForgotPasswordForm() {
  const t = useTranslations('Auth')

  const forgotPasswordSchema = z.object({
    email: z.string()
      .min(1, t('Email required'))
      .email(t('Email invalid')),
  })

  type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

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
      await api.post(API_ENDPOINTS.AUTH.PASSWORD_RESET, {
        email: values.email,
      })

      setSuccess(true)
      setError(null)
    } catch (err: unknown) {
      console.error('Password reset request failed:', err)
      let errorMessage = t('Reset link failed')

      if (isAxiosError(err)) {
        if (err.code === 'ERR_NETWORK') {
          errorMessage = t('Connection error')
        } else {
          const responseData = err.response?.data
          if (responseData?.detail) {
            errorMessage = responseData.detail
          } else if (responseData?.message) {
            errorMessage = responseData.message
          }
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
        <h3 className="text-xl font-semibold text-gray-900">{t('Check Your Email')}</h3>
        <p className="text-gray-600">
          {t.rich('Reset Link Success', {
            email: (chunks) => <strong key="email">{form.getValues('email')}</strong>
          })}
        </p>
        <p className="text-sm text-gray-500">
          {t('Reset Link Spam Note')}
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
            {t('Send Another Email')}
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
            {t('Email Address')}
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder={t('Enter your email address')}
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
          {isLoading ? t('Sending Reset Link') : t('Send Reset Link')}
        </Button>
      </form>

      <div className="text-center">
        <p className="text-sm text-gray-600">
          {t('Already have an account?')} {' '}
          <Link href="/sign-in" className="font-medium text-brand-primary hover:text-brand-secondary">
            {t('Sign In')}
          </Link>
        </p>
      </div>
    </div>
  )
}
