import { Metadata } from 'next'
import Link from 'next/link'
import ResendVerificationForm from './resend-verification-form'

export const metadata: Metadata = {
  title: 'Resend Verification - GreenLands',
  description: 'Resend your account verification email',
}

export default function ResendVerificationPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-blue-100">
            <span className="text-2xl">📧</span>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Resend Verification Email
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Enter your email address and we'll send you a new verification link.
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow rounded-lg">
          <ResendVerificationForm />
          
          <div className="mt-6 text-center">
            <Link 
              href="/sign-in" 
              className="text-sm text-brand-primary hover:text-brand-secondary font-medium"
            >
              ← Back to Sign In
            </Link>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Already verified?{' '}
            <Link href="/sign-in" className="font-medium text-brand-primary hover:text-brand-secondary">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
