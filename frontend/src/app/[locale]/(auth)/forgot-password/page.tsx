import { Metadata } from 'next'
import Link from 'next/link'
import ForgotPasswordForm from './forgot-password-form'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Auth')
  return {
    title: `${t('Forgot password?')} - GreenLands`,
    description: t('Forgot Password Description'),
  }
}

export default function ForgotPasswordPage() {
  const t = useTranslations('Auth')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-green-100">
            <span className="text-2xl">🌱</span>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {t('Forgot Password Title')}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {t('Forgot Password Description')}
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow rounded-lg">
          <ForgotPasswordForm />

          <div className="mt-6 text-center">
            <Link
              href="/sign-in"
              className="text-sm text-brand-primary hover:text-brand-secondary font-medium"
            >
              {t('Back to Sign In link')}
            </Link>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            {t('Dont have an account?')} {' '}
            <Link href="/sign-up" className="font-medium text-brand-primary hover:text-brand-secondary">
              {t('Sign Up')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
