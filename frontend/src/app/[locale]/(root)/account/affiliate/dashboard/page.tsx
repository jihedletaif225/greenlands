import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertCircle,
  BarChart3,
  DollarSign,
  LayoutDashboard,
  Link2,
  Package,
  ShoppingCart,
  Target,
  TrendingUp,
} from 'lucide-react'
import { getSession } from '@/lib/actions/auth.actions'
import { getAffiliateDashboardData } from '@/lib/actions/affiliate.actions'

const formatCurrencyWithContext = (amount: string | number): string => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount
  if (isNaN(numericAmount)) return '0 TND'
  return `${numericAmount.toFixed(1)} TND`
}

export default async function AffiliateDashboardPage(props: {
  searchParams?: Promise<{ range?: string }>
}) {
  const searchParams = props.searchParams ? await props.searchParams : undefined
  const range = searchParams?.range ?? '30d'
  const user = await getSession()

  if (!user) {
    redirect('/sign-in?callbackUrl=/account/affiliate/dashboard')
  }

  const { stats, balance, reports, error } = await getAffiliateDashboardData(range)

  if (error) {
    return (
      <div className="amazon-container px-amazon-xl py-amazon-4xl">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amazon-border-light bg-amazon-bg-light mb-amazon-lg">
            <AlertCircle className="h-8 w-8 text-amazon-red" />
          </div>
          <h2 className="text-amazon-xl font-semibold mb-amazon-sm amazon-text-primary">Something went wrong</h2>
          <p className="amazon-text-secondary mb-amazon-2xl max-w-md">{error}</p>
          <Button asChild variant="default">
            <Link href="/account/affiliate/dashboard">Try Again</Link>
          </Button>
        </div>
      </div>
    )
  }

  const totalReferrals = stats?.totalReferrals ?? 0
  const totalSales = stats?.totalSalesFromReferrals ?? 0
  const totalEarnings = stats?.totalSalesFromReferrals ?? 0
  const pendingAmount = balance?.balances?.pending ?? 0
  const paidAmount = balance?.balances?.paid ?? 0
  const availableForPayout = balance?.payoutInfo?.availableForPayout ?? 0
  const pendingPayouts = balance?.payoutInfo?.pendingPayouts ?? 0
  const totalClicks = reports?.summary?.clicks ?? null
  const conversionRate = reports?.summary?.conversionRate ?? null

  const navItems = [
    { label: 'Dashboard', href: '/account/affiliate/dashboard', icon: LayoutDashboard },
    { label: 'Affiliate Products', href: '/account/affiliate/products', icon: Package },
    { label: 'Affiliate Links', href: '/account/affiliate/products', icon: Link2 },
    { label: 'Reports', href: '/account/affiliate/dashboard', icon: BarChart3 },
  ]

  const timeRanges = [
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'This month', value: 'month' },
    { label: 'All time', value: 'all' },
  ]

  const activityRows = (reports?.rows ?? []).map((row) => ({
    reference: row.reference,
    productTitle: row.productTitle,
    orderTotal: formatCurrencyWithContext(row.orderTotal),
    commissionRate: `${(row.commissionRate * 100).toFixed(2)}%`,
    commissionAmount: formatCurrencyWithContext(row.commissionAmount),
    status: row.status,
    date: new Date(row.createdAt).toLocaleDateString(),
  }))

  const statCards = [
    {
      label: 'Total Earnings',
      value: formatCurrencyWithContext(totalEarnings),
      icon: DollarSign,
      accent: 'text-amazon-green',
    },
    {
      label: 'Available for Payout',
      value: formatCurrencyWithContext(availableForPayout),
      icon: DollarSign,
      accent: 'text-amazon-green',
    },
    {
      label: 'Pending Commission',
      value: formatCurrencyWithContext(pendingAmount),
      icon: DollarSign,
      accent: 'text-amazon-orange',
    },
    {
      label: 'Pending Payouts',
      value: formatCurrencyWithContext(pendingPayouts),
      icon: DollarSign,
      accent: 'text-amazon-orange',
    },
    {
      label: 'Paid Commission',
      value: formatCurrencyWithContext(paidAmount),
      icon: DollarSign,
      accent: 'text-amazon-blue',
    },
    {
      label: 'Total Sales',
      value: formatCurrencyWithContext(totalSales),
      icon: ShoppingCart,
      accent: 'text-amazon-link-primary',
    },
    {
      label: 'Ordered Items',
      value: (reports?.summary?.orderedItems ?? totalReferrals).toLocaleString(),
      icon: Target,
      accent: 'text-amazon-link-primary',
    },
    {
      label: 'Conversion Rate',
      value: conversionRate ? `${conversionRate.toFixed(1)}%` : '—',
      icon: TrendingUp,
      accent: 'text-amazon-link-primary',
    },
  ]

  return (
    <div className="min-h-screen bg-amazon-bg-light">
      <div className="mx-auto flex w-full max-w-7xl gap-amazon-4xl px-amazon-xl py-amazon-3xl">
        <aside className="hidden w-56 flex-shrink-0 rounded-xl bg-amazon-secondary text-white lg:flex">
          <div className="flex w-full flex-col gap-amazon px-amazon-xl py-amazon-3xl">
            <nav className="space-y-amazon-sm">
              {navItems.map((item) => (
                <Link
                  key={`${item.href}-${item.label}`}
                  href={item.href}
                  className="flex items-center gap-amazon text-amazon-sm text-white/80 transition-colors hover:text-white"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
            {stats?.affiliateCode && (
              <div className="mt-auto rounded-lg border border-white/10 bg-white/5 px-amazon py-amazon-sm text-amazon-xs text-white/70">
                Affiliate code: <span className="font-semibold text-white">{stats.affiliateCode}</span>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 space-y-amazon-4xl">
          <header className="flex flex-wrap items-start justify-between gap-amazon-lg">
            <div>
              <h1 className="text-amazon-2xl font-bold amazon-text-primary mb-amazon-sm">Affiliate Dashboard</h1>
              <p className="amazon-text-secondary">Track your earnings and performance</p>
            </div>
            <div className="flex flex-wrap gap-amazon-sm">
              {timeRanges.map((item) => (
                <Button
                  key={item.value}
                  asChild
                  variant={range === item.value ? 'default' : 'outline'}
                  size="sm"
                >
                  <Link href={`/account/affiliate/dashboard?range=${item.value}`}>
                    {item.label}
                  </Link>
                </Button>
              ))}
            </div>
          </header>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-amazon-lg mb-amazon-xl">
              <div>
                <p className="text-amazon-sm uppercase tracking-wide amazon-text-secondary">All-time</p>
                <h2 className="text-amazon-lg font-semibold amazon-text-primary">Performance overview</h2>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/account/affiliate/products">
                  <Package className="mr-2 h-4 w-4" />
                  Browse Affiliate Products
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-amazon-lg">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-amazon-background rounded-lg p-amazon-3xl border border-amazon-border-light shadow-amazon-subtle hover:shadow-amazon transition-shadow duration-200"
                >
                  <div className="flex items-center mb-amazon-lg">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amazon-bg-light mr-amazon">
                      <card.icon className={`h-5 w-5 ${card.accent}`} />
                    </div>
                    <h3 className="text-amazon-sm font-medium amazon-text-secondary">{card.label}</h3>
                  </div>
                  <p className={`text-amazon-2xl font-bold ${card.accent}`}>
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-amazon-background rounded-lg border border-amazon-border-light shadow-amazon-subtle">
            <div className="flex items-center justify-between px-amazon-3xl py-amazon-xl border-b border-amazon-border-light">
              <div>
                <h2 className="text-amazon-lg font-semibold amazon-text-primary">Recent affiliate activity</h2>
                <p className="amazon-text-secondary text-amazon-sm">
                  Commission details will appear here once orders are tracked.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/account/affiliate/dashboard">View reports</Link>
              </Button>
            </div>
            <div className="px-amazon-3xl py-amazon-3xl">
              <div className="overflow-hidden rounded-lg border border-amazon-border-light">
                <div className="grid grid-cols-7 gap-amazon-sm bg-amazon-bg-light px-amazon-lg py-amazon-sm text-amazon-xs font-semibold uppercase tracking-wide amazon-text-secondary">
                  <div>Reference</div>
                  <div>Order</div>
                  <div>Commission</div>
                  <div className="col-span-2">Product</div>
                  <div>Status</div>
                  <div>Date</div>
                </div>
                {activityRows.length === 0 ? (
                  <div className="px-amazon-lg py-amazon-3xl text-center">
                    <Target className="h-10 w-10 text-amazon-text-muted mb-amazon mx-auto" />
                    <p className="amazon-text-primary font-medium">No activity yet</p>
                    <p className="amazon-text-secondary text-amazon-sm max-w-md mx-auto">
                      Once your links generate purchases, we will show order totals, commission rates, and payout status here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-amazon-border-light">
                    {activityRows.map((row) => (
                      <div
                        key={row.reference}
                        className="grid grid-cols-7 gap-amazon-sm px-amazon-lg py-amazon text-amazon-sm amazon-text-primary"
                      >
                        <div className="font-medium">{row.reference}</div>
                        <div>{row.orderTotal}</div>
                        <div>{row.commissionAmount}</div>
                        <div className="col-span-2">{row.productTitle}</div>
                        <div className="text-amazon-text-secondary">{row.status}</div>
                        <div className="text-amazon-text-secondary">{row.date}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {totalEarnings <= 0 && pendingAmount <= 0 && paidAmount <= 0 && (
            <Alert className="bg-amazon-bg-light border-amazon-border-light">
              <AlertCircle className="h-4 w-4 text-amazon-link-primary" />
              <AlertDescription className="text-amazon-text-primary">
                <strong>Ready to start earning?</strong> Browse our affiliate products and share your links to see your earnings grow.
              </AlertDescription>
            </Alert>
          )}
        </main>
      </div>
    </div>
  )
}
