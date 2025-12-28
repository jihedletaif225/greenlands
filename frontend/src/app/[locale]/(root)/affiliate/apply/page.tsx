import { Suspense } from 'react'
import { getAffiliateStatus } from '@/lib/actions/affiliate.actions'
import { redirect } from 'next/navigation'
import AffiliateApplicationForm from '@/components/affiliate/AffiliateApplicationForm'
import AffiliateHero from '@/components/affiliate/AffiliateHero'
import AffiliateBenefits from '@/components/affiliate/AffiliateBenefits'
import AffiliateRequirements from '@/components/affiliate/AffiliateRequirements'

export default async function AffiliateApplyPage() {
  const status = await getAffiliateStatus()

  // Redirect approved affiliates to dashboard
  if (status === 'APPROVED') {
    redirect('/account/affiliate/dashboard')
  }

  // Redirect pending applications to status page
  if (status === 'PENDING') {
    redirect('/affiliate/status')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section - Amazon-like */}
      <AffiliateHero />
      
      {/* Benefits Section */}
      <AffiliateBenefits />
      
      {/* Requirements Section */}
      <AffiliateRequirements />
      
      {/* Application Form */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Apply to Join Our Affiliate Program
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Fill out the application below and we'll review your submission within 2-3 business days.
            </p>
          </div>
          
          <Suspense fallback={<div className="text-center">Loading application form...</div>}>
            <AffiliateApplicationForm currentStatus={status} />
          </Suspense>
        </div>
      </section>
    </div>
  )
}