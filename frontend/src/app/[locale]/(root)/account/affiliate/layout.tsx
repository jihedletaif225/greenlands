import { getAffiliateStatus } from '@/lib/actions/affiliate.actions'
import { redirect } from 'next/navigation'
import AffiliateNavigation from '@/components/affiliate/AffiliateNavigation'

export default async function AffiliateLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const status = await getAffiliateStatus()

  // Only approved affiliates can access affiliate pages
  if (status !== 'APPROVED') {
    redirect('/affiliate/apply')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation */}
          <div className="w-full lg:w-64 flex-shrink-0">
            <AffiliateNavigation />
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}