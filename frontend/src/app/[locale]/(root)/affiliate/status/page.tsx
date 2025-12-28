import { Suspense } from 'react'
import { getAffiliateStatus, getAffiliateApplication } from '@/lib/actions/affiliate.actions'
import { redirect } from 'next/navigation'
import AffiliateStatusCard from '@/components/affiliate/AffiliateStatusCard'

export default async function AffiliateStatusPage() {
  const status = await getAffiliateStatus()
  const application = await getAffiliateApplication()

  // Redirect if no application exists
  if (status === 'NONE') {
    redirect('/affiliate/apply')
  }

  // Redirect approved affiliates to dashboard
  if (status === 'APPROVED') {
    redirect('/account/affiliate/dashboard')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Affiliate Application Status
          </h1>
          <p className="text-lg text-gray-600">
            Track the progress of your affiliate application
          </p>
        </div>
        
        <Suspense fallback={<div className="text-center">Loading status...</div>}>
          <AffiliateStatusCard status={status} application={application} />
        </Suspense>
      </div>
    </div>
  )
}