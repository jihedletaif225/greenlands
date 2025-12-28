import { redirect } from 'next/navigation'

export default function AffiliateMainPage() {
  // Redirect to the main dashboard
  redirect('/account/affiliate/dashboard')
}