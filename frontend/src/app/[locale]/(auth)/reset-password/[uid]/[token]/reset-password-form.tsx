'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, CheckCircle, Eye, EyeOff, Lock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { clientApi as api } from '@/lib/api/client'
import { isAxiosError } from 'axios'

// Password validation function
const validatePassword = (password: string) => {
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasMinLength = password.length >= 8;

  return {
    isValid: hasUppercase && hasLowercase && hasNumber && hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasMinLength
  };
};

const resetPasswordSchema = z.object({
  new_password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine((password) => validatePassword(password).isValid, {
      message: 'Password must contain uppercase, lowercase, and number'
    }),
  confirm_password: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
})

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

interface ResetPasswordFormProps {
  uid: string
  token: string
}

export default function ResetPasswordForm({ uid, token }: ResetPasswordFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const router = useRouter()

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      new_password: '',
      confirm_password: '',
    },
  })

  const onSubmit = async (values: ResetPasswordFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      await api.post(`/auth/password-reset-confirm/${uid}/${token}/`, {
        new_password: values.new_password,
        confirm_password: values.confirm_password,
      })

      setSuccess(true)
      setError(null)

      // Redirect to sign-in after 3 seconds
      setTimeout(() => {
        router.push('/sign-in?message=password-reset-success')
      }, 3000)
    } catch (err: unknown) {
      console.error('Password reset failed:', err)
      let errorMessage = 'Failed to reset password. Please try again.'

      if (isAxiosError(err)) {
        const responseData = err.response?.data
        if (responseData?.detail) {
          errorMessage = responseData.detail
        } else if (responseData?.message) {
          errorMessage = responseData.message
        } else if (responseData?.new_password) {
          errorMessage = Array.isArray(responseData.new_password)
            ? responseData.new_password.join(', ')
            : responseData.new_password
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
        <h3 className="text-xl font-semibold text-gray-900">Password Reset Successful!</h3>
        <p className="text-gray-600">
          Your password has been successfully updated. You can now sign in with your new password.
        </p>
        <p className="text-sm text-gray-500">
          Redirecting to sign in page in 3 seconds...
        </p>
        <div className="pt-4">
          <Button
            onClick={() => router.push('/sign-in')}
            className="w-full bg-brand-primary hover:bg-brand-secondary text-white"
          >
            Go to Sign In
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
          <Label htmlFor="new_password" className="text-gray-700">
            New Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="new_password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your new password"
              {...form.register('new_password')}
              disabled={isLoading}
              className="pl-10 pr-10 bg-white border-gray-300 text-gray-900 focus:border-brand-primary focus:ring-brand-primary"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.new_password && (
            <p className="text-sm text-red-600">{form.formState.errors.new_password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm_password" className="text-gray-700">
            Confirm New Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="confirm_password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your new password"
              {...form.register('confirm_password')}
              disabled={isLoading}
              className="pl-10 pr-10 bg-white border-gray-300 text-gray-900 focus:border-brand-primary focus:ring-brand-primary"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.confirm_password && (
            <p className="text-sm text-red-600">{form.formState.errors.confirm_password.message}</p>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-blue-900 mb-2">Password Requirements:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• At least 8 characters long</li>
            <li>• Contains uppercase letter (A-Z)</li>
            <li>• Contains lowercase letter (a-z)</li>
            <li>• Contains at least one number (0-9)</li>
          </ul>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-green-600 hover:bg-green-700 text-white"
        >
          {isLoading ? 'Updating Password...' : 'Update Password'}
        </Button>
      </form>
    </div>
  )
}