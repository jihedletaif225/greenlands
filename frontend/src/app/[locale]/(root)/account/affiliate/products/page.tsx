import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { PackageOpen, RefreshCw, BarChart3, LayoutDashboard, Link2, Package } from 'lucide-react'
import ProductCard from '@/components/shared/product/product-card'
import { getSession } from '@/lib/actions/auth.actions'
import { getAffiliateProducts } from '@/lib/actions/affiliate.actions'
import { PAGINATION } from '@/lib/constants'

// Handled via PAGINATION_CONFIG

export default async function AffiliateProductsPage(props: {
  searchParams: Promise<{ page?: string }>
}) {
  const searchParams = await props.searchParams
  const page = Math.max(1, Number(searchParams.page || '1') || 1)
  const user = await getSession()

  if (!user) {
    redirect('/sign-in?callbackUrl=/account/affiliate/products')
  }

  const { results, hasMore, error } = await getAffiliateProducts({
    page,
    pageSize: PAGINATION.PRODUCTS_PER_PAGE,
  })

  const navItems = [
    { label: 'Dashboard', href: '/account/affiliate/dashboard', icon: LayoutDashboard },
    { label: 'Affiliate Products', href: '/account/affiliate/products', icon: Package },
    { label: 'Affiliate Links', href: '/account/affiliate/products', icon: Link2 },
    { label: 'Reports', href: '/account/affiliate/dashboard', icon: BarChart3 },
  ]

  if (error && results.length === 0) {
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
              {user?.affiliateCode && (
                <div className="mt-auto rounded-lg border border-white/10 bg-white/5 px-amazon py-amazon-sm text-amazon-xs text-white/70">
                  Affiliate code: <span className="font-semibold text-white">{user.affiliateCode}</span>
                </div>
              )}
            </div>
          </aside>
          <main className="flex-1 min-w-0">
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amazon-border-light bg-amazon-bg-light mb-amazon-lg">
                <RefreshCw className="h-8 w-8 text-amazon-red" />
              </div>
              <h2 className="text-amazon-xl font-semibold mb-amazon-sm amazon-text-primary">Something went wrong</h2>
              <p className="amazon-text-secondary mb-amazon-2xl max-w-md">{error}</p>
              <Button asChild variant="default">
                <Link href="/account/affiliate/products">Try Again</Link>
              </Button>
            </div>
          </main>
        </div>
      </div>
    )
  }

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
            {user?.affiliateCode && (
              <div className="mt-auto rounded-lg border border-white/10 bg-white/5 px-amazon py-amazon-sm text-amazon-xs text-white/70">
                Affiliate code: <span className="font-semibold text-white">{user.affiliateCode}</span>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="mb-amazon-4xl">
            <div className="flex items-center justify-between mb-amazon-xl">
              <div>
                <h1 className="text-amazon-2xl font-bold amazon-text-primary mb-amazon-sm">Affiliate Products</h1>
                <p className="amazon-text-secondary">Copy affiliate links and start earning commissions</p>
              </div>
              <Button asChild variant="outline">
                <Link href="/account/affiliate/dashboard">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
            </div>
          </div>

          {results.length === 0 && !error && (
            <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amazon-border-light bg-amazon-bg-light mb-amazon-lg">
                <PackageOpen className="h-8 w-8 text-amazon-text-muted" />
              </div>
              <h2 className="text-amazon-lg font-semibold mb-amazon-sm amazon-text-primary">No products available</h2>
              <p className="amazon-text-secondary max-w-md">
                There are no affiliate-enabled products at the moment. Please check back later.
              </p>
            </div>
          )}

          {results.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-amazon-lg mb-amazon-4xl">
                {results.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="affiliate"
                    affiliateCommissionRate={product.affiliateCommissionRate ?? undefined}
                    affiliateCode={user.affiliateCode ?? undefined}
                  />
                ))}
              </div>

              <div className="flex justify-center gap-amazon-lg">
                <Button asChild variant="outline" disabled={page <= 1}>
                  <Link href={`/account/affiliate/products?page=${Math.max(1, page - 1)}`}>Previous</Link>
                </Button>
                <Button asChild variant="outline" disabled={!hasMore}>
                  <Link href={`/account/affiliate/products?page=${page + 1}`}>Next</Link>
                </Button>
              </div>
            </>
          )}

          {error && results.length > 0 && (
            <Alert className="mt-amazon-2xl">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </main>
      </div>
    </div>
  )
}
