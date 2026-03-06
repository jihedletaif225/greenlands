import { getAffiliateStatus } from '@/lib/actions/affiliate.actions'
import { redirect } from 'next/navigation'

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
    <div className="min-h-screen bg-greenland-bg-light">
      {children}
    </div>
  )
}
