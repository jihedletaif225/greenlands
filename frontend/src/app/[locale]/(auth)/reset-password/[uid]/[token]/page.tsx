import { Metadata } from 'next'
import Link from 'next/link'
import ResetPasswordForm from './reset-password-form'

export const metadata: Metadata = {
  title: 'Reset Password - GreenLands',
  description: 'Set your new GreenLands account password',
}

interface ResetPasswordPageProps {
  params: Promise<{
    uid: string
    token: string
    locale: string
  }>
}

export default async function ResetPasswordPage({ params }: ResetPasswordPageProps) {
  const { uid, token } = await params
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-green-100">
            <span className="text-2xl">🌱</span>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Set New Password
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Enter your new password below to complete the reset process.
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow rounded-lg">
          <ResetPasswordForm uid={uid} token={token} />
          
          <div className="mt-6 text-center">
            <Link 
              href="/sign-in" 
              className="text-sm text-brand-primary hover:text-brand-secondary font-medium"
            >
              ← Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
