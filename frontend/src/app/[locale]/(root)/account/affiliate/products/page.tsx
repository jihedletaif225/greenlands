'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useUser } from '@/components/providers/client-user-provider'
import { Product, PaginatedResponse as ApiPaginatedResponse } from '@/types'
import { Button } from '@/components/ui/button'
import { 
  Loader2, 
  RefreshCw, 
  PackageOpen,
  BarChart3
} from 'lucide-react'
import { toast } from 'sonner'
import ProductCard from '@/components/shared/product/product-card'
import RoleProtected from '@/components/auth/RoleProtected'
import api from '@/utils/axios'
import Link from 'next/link'

const PRODUCTS_PER_PAGE = 20

const AffiliateProductsPage: React.FC = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useUser()
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedLinkProductId, setCopiedLinkProductId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [hasMore, setHasMore] = useState<boolean>(true)
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false)

  const fetchProducts = useCallback(async (page: number, resetList: boolean = false) => {
    if (page === 1) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('affiliate_enabled', 'true')
      params.append('page', page.toString())
      params.append('page_size', PRODUCTS_PER_PAGE.toString())

      const response = await api.get<ApiPaginatedResponse<Product>>('/products/', { params })
      const { results, next } = response.data
      const productResults = Array.isArray(results) ? results : []

      setProducts(prevProducts => resetList ? productResults : [...prevProducts, ...productResults])
      setHasMore(next !== null)
      setCurrentPage(page)

    } catch (err: unknown) {
      console.error('Error fetching products:', err)
      const errorMessage = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to load products.'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      setProducts([])
      setCurrentPage(1)
      setHasMore(true)
      setError(null)
      setIsLoading(true)
      fetchProducts(1, true)
    }
  }, [isAuthenticated, fetchProducts])

  const loadMoreProducts = () => {
    if (!isLoadingMore && hasMore) {
      fetchProducts(currentPage + 1)
    }
  }

  const handleCopyAffiliateLink = (product: Product) => {
    if (!isAuthenticated) {
      toast.error('Please log in first to generate an affiliate link.')
      return
    }
    if (!user?.affiliate_code) {
      toast.error('Affiliate code not found for your account.')
      return
    }

    const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin
    const productUrl = `${baseUrl}/products/${product.slug ?? product.id}`
    const affiliateLink = `${productUrl}?ref=${user.affiliate_code}`

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(affiliateLink)
        .then(() => {
          toast.success('🎉 Affiliate link copied! Share it to start earning commissions.', {
            duration: 4000,
          })
          setCopiedLinkProductId(product.id)
          setTimeout(() => setCopiedLinkProductId(null), 3000)
        })
        .catch(() => {
          toast.error('Could not copy link automatically. Please try again.')
        })
    } else {
      toast.error('Cannot copy automatically. Please use a secure connection.')
    }
  }

  if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error && products.length === 0) {
    return (
      <div className="amazon-container amazon-p-md">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <RefreshCw className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-semibold mb-2 amazon-text-primary">Something went wrong</h2>
          <p className="amazon-text-secondary mb-6 max-w-md">{error}</p>
          <Button onClick={() => fetchProducts(1, true)} variant="default">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="amazon-container amazon-p-md">
      {/* Simple Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold amazon-text-primary mb-2">Affiliate Products</h1>
            <p className="amazon-text-secondary">
              Copy affiliate links and start earning commissions
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/account/affiliate/dashboard">
              <BarChart3 className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && products.length === 0 && (
        <div className="amazon-grid amazon-grid-cols-1 amazon-grid-sm-2 amazon-grid-md-4 amazon-grid-lg-5">
          {Array.from({ length: 12 }).map((_, index) => (
            <div key={`skeleton-${index}`} className="amazon-product-card affiliate-variant animate-pulse">
              <div className="p-4">
                <div className="amazon-product-image-affiliate bg-gray-200 rounded"></div>
              </div>
              <div className="px-3 pb-3 flex-1 flex flex-col">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="mt-auto flex gap-2">
                  <div className="h-8 bg-gray-200 rounded flex-1"></div>
                  <div className="h-8 w-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && products.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <PackageOpen className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold mb-2 amazon-text-primary">No products available</h2>
          <p className="amazon-text-secondary max-w-md">
            There are no affiliate-enabled products at the moment. Please check back later!
          </p>
        </div>
      )}

      {/* Products Grid - Responsive: Desktop 4-5, Tablet 2-3, Mobile 1-2 */}
      {products.length > 0 && (
        <>
          <div className="amazon-grid amazon-grid-cols-1 amazon-grid-sm-2 amazon-grid-md-4 amazon-grid-lg-5 mb-8">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="affiliate"
                affiliateCommissionRate={product.affiliate_commission_rate ?? undefined}
                onCopyAffiliateLink={handleCopyAffiliateLink}
                isLinkCopied={copiedLinkProductId === product.id}
              />
            ))}
          </div>

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center">
              <Button
                onClick={loadMoreProducts}
                disabled={isLoadingMore}
                variant="outline"
                size="lg"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'Load More Products'
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function AffiliateProductsPageWrapper() {
  return (
    <RoleProtected allowedRoles={['ADMIN', 'VENDOR', 'AFFILIATE', 'CUSTOMER']}>
      <AffiliateProductsPage />
    </RoleProtected>
  )
}