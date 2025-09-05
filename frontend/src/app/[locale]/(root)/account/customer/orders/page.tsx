'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useAuth } from '@/contexts/AuthContext'

// Lazy load heavy or non-critical components
const Pagination = dynamic(() => import('@/components/shared/pagination'), {
  loading: () => <span>Loading...</span>,
})

const ProductPrice = dynamic(() => import('@/components/shared/product/product-price'), {
  loading: () => <span>...</span>,
})

const BrowsingHistoryList = dynamic(() => import('@/components/shared/browsing-history-list'), {
  loading: () => <p>Loading browsing history...</p>,
  ssr: false,
})

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { getOrders, Order } from '@/lib/actions/order.actions'
import { formatDateTime } from '@/lib/utils'

const PAGE_TITLE = 'Your Orders'

export default function OrdersPage(props: {
  searchParams: Promise<{ page: string }>
}) {
  const { user, isLoading } = useAuth()
  const [orders, setOrders] = useState<{ data: Order[]; totalPages: number; totalCount: number }>({ data: [], totalPages: 0, totalCount: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  // Resolve URL params for pagination
  useEffect(() => {
    const resolveParams = async () => {
      const params = await props.searchParams
      setPage(Number(params.page) || 1)
    }
    resolveParams()
  }, [props.searchParams])

  // Fetch orders after user is authenticated
  useEffect(() => {
    const fetchOrders = async () => {
      if (!user || isLoading) return

      setLoading(true)
      try {
        const ordersData = await getOrders({ page, limit: 10 })
        setOrders(ordersData)
      } catch (error) {
        console.error('Failed to fetch orders:', error)
        setOrders({ data: [], totalPages: 0, totalCount: 0 })
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [user, isLoading, page])

  // Loading state for authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Not signed in
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Please sign in to view your orders.</p>
          <Link href="/sign-in" className="text-primary hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  // Orders Page UI
  return (
    <div>
      <div className="flex gap-2">
        <Link href="/account/customer">Your Account</Link>
        <span>›</span>
        <span>{PAGE_TITLE}</span>
      </div>
      <h1 className="h1-bold pt-4">{PAGE_TITLE}</h1>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Paid</TableHead>
              <TableHead>Delivered</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading orders...</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : orders.data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  You have no orders.
                </TableCell>
              </TableRow>
            ) : (
              orders.data.map((order: Order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <Link href={`/account/customer/orders/${order.id}`}>
                      #{order.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {formatDateTime(new Date(order.created_at)).dateTime}
                  </TableCell>
                  <TableCell>
                    <ProductPrice price={order.total_amount} plain />
                  </TableCell>
                  <TableCell>
                    {['PAID', 'DELIVERED'].includes(order.status) ? 'Yes' : 'No'}
                  </TableCell>
                  <TableCell>
                    {order.status === 'DELIVERED' ? 'Yes' : 'No'}
                  </TableCell>
                  <TableCell>
                    <Link href={`/account/customer/orders/${order.id}`}>
                      <span className="px-2">Details</span>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {orders.totalPages > 1 && (
          <Pagination page={page} totalPages={orders.totalPages} />
        )}
      </div>

      {/* Lazy loaded component */}
      <BrowsingHistoryList className="mt-16" />
    </div>
  )
}
