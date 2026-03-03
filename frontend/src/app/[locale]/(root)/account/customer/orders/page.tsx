import Link from 'next/link'
import dynamic from 'next/dynamic'

// Lazy load heavy or non-critical components
const Pagination = dynamic(() => import('@/components/shared/pagination'), {
  loading: () => <span>Loading...</span>,
})

const ProductPrice = dynamic(() => import('@/components/shared/product/product-price'), {
  loading: () => <span>...</span>,
})

const BrowsingHistoryList = dynamic(() => import('@/components/shared/browsing-history-list'), {
  loading: () => <p>Loading browsing history...</p>,
})

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { getOrders } from '@/lib/actions/order.actions'
import { Order } from '@/types'
import { formatDateTime } from '@/lib/utils'
import { getOrderStatusInfo } from '@/lib/utils/order-status-utils'
import { Badge } from '@/components/ui/badge'

const PAGE_TITLE = 'Your Orders'

export default async function OrdersPage(props: {
  searchParams: Promise<{ page: string }>
}) {
  const searchParams = await props.searchParams
  const page = Number(searchParams.page) || 1

  let orders: { data: Order[]; totalPages: number; totalCount: number } = { data: [], totalPages: 0, totalCount: 0 }
  let error: string | null = null

  try {
    orders = await getOrders({ page, limit: 10 })
  } catch (err: any) {
    console.error('Failed to fetch orders:', err)
    if (err.message?.includes('Authentication required')) {
      error = 'Please sign in to view your orders.'
    } else {
      error = 'You have no orders yet.'
    }
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">{error}</p>
          {error.includes('sign in') ? (
            <Link href="/sign-in" className="text-primary hover:underline">
              Sign In
            </Link>
          ) : (
            <Link href="/products" className="text-primary hover:underline">
              Start Shopping
            </Link>
          )}
        </div>
      </div>
    )
  }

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
              <TableHead>Status</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">
                  <p>You have no orders yet.</p>
                  <Link href="/products" className="text-primary hover:underline">
                    Start Shopping
                  </Link>
                </TableCell>
              </TableRow>
            ) : (
              orders.data.map((order: Order) => {
                const statusInfo = getOrderStatusInfo(order.status);
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link href={`/account/customer/orders/${order.id}`} className="font-medium text-primary hover:underline">
                        #{order.id}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {formatDateTime(new Date(order.createdAt)).dateOnly}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`${statusInfo.color} ${statusInfo.bgColor} ${statusInfo.borderColor} border`}
                        variant="outline"
                      >
                        {statusInfo.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <ProductPrice price={order.totalAmount} plain />
                    </TableCell>
                    <TableCell>
                      <Link href={`/account/customer/orders/${order.id}`} className="text-primary hover:underline">
                        View Details
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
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
