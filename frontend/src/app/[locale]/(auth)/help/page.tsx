import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, Mail, Lock, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Sign In Help - GreenLands',
  description: 'Get help with signing in to your GreenLands account',
}

export default function SignInHelpPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/sign-in" className="inline-flex items-center text-brand-primary hover:text-brand-secondary mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Sign In
          </Link>
          <h1 className="text-3xl font-extrabold text-gray-900">Sign In Help</h1>
          <p className="mt-2 text-lg text-gray-600">
            Having trouble accessing your account? We're here to help.
          </p>
        </div>

        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-6 py-8">
            {/* Common Issues */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <HelpCircle className="h-5 w-5 mr-2 text-brand-primary" />
                Common Sign In Issues
              </h2>
              
              <div className="space-y-6">
                {/* Forgot Password */}
                <div className="border-l-4 border-blue-400 pl-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <Lock className="h-5 w-5 mr-2 text-blue-600" />
                    Forgot Your Password?
                  </h3>
                  <p className="mt-2 text-gray-600">
                    If you can't remember your password, you can reset it easily.
                  </p>
                  <div className="mt-3">
                    <Link
                      href="/forgot-password"
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                    >
                      Reset Password
                    </Link>
                  </div>
                </div>

                {/* Account Not Verified */}
                <div className="border-l-4 border-yellow-400 pl-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <Mail className="h-5 w-5 mr-2 text-yellow-600" />
                    Account Not Verified?
                  </h3>
                  <p className="mt-2 text-gray-600">
                    If you see "Account is not activated", check your email for a verification link.
                  </p>
                  <ul className="mt-3 text-sm text-gray-600 space-y-1">
                    <li>• Check your spam/junk folder</li>
                    <li>• Look for an email from GreenLands</li>
                    <li>• Click the verification link in the email</li>
                  </ul>
                  <div className="mt-3">
                    <Link
                      href="/verify/resend"
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700"
                    >
                      Resend Verification Email
                    </Link>
                  </div>
                </div>

                {/* Wrong Credentials */}
                <div className="border-l-4 border-red-400 pl-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-red-600" />
                    "Invalid Credentials" Error?
                  </h3>
                  <p className="mt-2 text-gray-600">
                    This means the email/username or password is incorrect.
                  </p>
                  <ul className="mt-3 text-sm text-gray-600 space-y-1">
                    <li>• Double-check your email address or username</li>
                    <li>• Make sure Caps Lock is off</li>
                    <li>• Try typing your password again</li>
                    <li>• Use "Forgot Password" if you're unsure</li>
                  </ul>
                </div>

                {/* Too Many Attempts */}
                <div className="border-l-4 border-purple-400 pl-4">
                  <h3 className="text-lg font-medium text-gray-900 flex items-center">
                    <AlertCircle className="h-5 w-5 mr-2 text-purple-600" />
                    "Too Many Attempts" Message?
                  </h3>
                  <p className="mt-2 text-gray-600">
                    For security, we temporarily block accounts after multiple failed attempts.
                  </p>
                  <ul className="mt-3 text-sm text-gray-600 space-y-1">
                    <li>• Wait 15 minutes before trying again</li>
                    <li>• Use "Forgot Password" to reset your password</li>
                    <li>• Contact support if the issue persists</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Step by Step Guide */}
            <div className="mb-8 border-t border-gray-200 pt-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Step-by-Step Sign In Guide
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                      1
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Go to Sign In Page</h3>
                    <p className="text-gray-600">Visit the sign in page and locate the login form.</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                      2
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Enter Your Credentials</h3>
                    <p className="text-gray-600">Type your email address or username and password carefully.</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                      3
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Click Sign In</h3>
                    <p className="text-gray-600">Press the "Sign In" button to access your account.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Still Need Help */}
            <div className="border-t border-gray-200 pt-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Still Need Help?
              </h2>
              
              <div className="bg-gray-50 rounded-lg p-6">
                <p className="text-gray-600 mb-4">
                  If you're still having trouble signing in, our support team is here to help.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <a
                    href="mailto:support@greenlands.com"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Email Support
                  </a>
                  
                  <Link
                    href="/contact"
                    className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/sign-in"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow text-center"
          >
            <div className="text-brand-primary mb-2">
              <CheckCircle className="h-8 w-8 mx-auto" />
            </div>
            <h3 className="font-medium text-gray-900">Try Signing In Again</h3>
            <p className="text-sm text-gray-600 mt-1">Go back to the sign in page</p>
          </Link>

          <Link
            href="/forgot-password"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow text-center"
          >
            <div className="text-blue-600 mb-2">
              <Lock className="h-8 w-8 mx-auto" />
            </div>
            <h3 className="font-medium text-gray-900">Reset Password</h3>
            <p className="text-sm text-gray-600 mt-1">Get a new password via email</p>
          </Link>

          <Link
            href="/sign-up"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow text-center"
          >
            <div className="text-purple-600 mb-2">
              <Mail className="h-8 w-8 mx-auto" />
            </div>
            <h3 className="font-medium text-gray-900">Create Account</h3>
            <p className="text-sm text-gray-600 mt-1">New to GreenLands? Sign up</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
