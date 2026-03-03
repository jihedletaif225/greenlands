'use client'

import Link from 'next/link'
import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Order } from '@/types'
import { cn, formatDateTime, formatAddress, formatCurrency } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import ProductPrice from '../product/product-price'
import ActionButton from '../action-button'
import { isOrderPaid, getOrderStatusInfo } from '@/lib/utils/order-status-utils'
import { useOrderUpdates } from '@/hooks/use-order-updates'


export default function OrderDetailsForm({
  order,
  isAdmin,
}: {
  order: Order
  isAdmin: boolean
}) {
  const [localOrder, setLocalOrder] = useState(order)
  const { updateStatus } = useOrderUpdates()

  // Use the utility functions for consistent status checking
  // Ensure we handle case-sensitivity from backend vs frontend
  const currentStatus = localOrder.status ? localOrder.status.toUpperCase() : '';
  const isPaid = isOrderPaid(currentStatus)
  const isDelivered = currentStatus === 'DELIVERED'
  const statusInfo = getOrderStatusInfo(currentStatus)

  // Enhanced action handlers with optimistic updates
  const handleMarkAsPaid = async () => {
    try {
      // Optimistic update
      setLocalOrder(prev => ({ ...prev, status: 'PAID' }))

      const result = await updateStatus(localOrder.id, 'PAID', 'mark-paid')
      if (!result.success) {
        // Revert on failure
        setLocalOrder(order)
        return { success: false, message: result.error || 'Failed to mark order as paid' }
      }
      return { success: true, message: 'Order marked as paid successfully' }
    } catch (error) {
      // Revert on error
      setLocalOrder(order)
      return { success: false, message: 'Failed to mark order as paid' }
    }
  }

  const handleMarkAsDelivered = async () => {
    try {
      // Optimistic update
      setLocalOrder(prev => ({ ...prev, status: 'DELIVERED' }))

      const result = await updateStatus(localOrder.id, 'DELIVERED', 'mark-delivered')
      if (!result.success) {
        // Revert on failure
        setLocalOrder(order)
        return { success: false, message: result.error || 'Failed to mark order as delivered' }
      }
      return { success: true, message: 'Order marked as delivered successfully' }
    } catch (error) {
      // Revert on error
      setLocalOrder(order)
      return { success: false, message: 'Failed to mark order as delivered' }
    }
  }

  return (
    <div className='grid md:grid-cols-3 md:gap-5'>
      <div className='overflow-x-auto md:col-span-2 space-y-4'>
        {/* Simple Order Status */}
        <Card>
          <CardContent className='p-4 gap-4'>
            <h2 className='text-xl pb-4'>Order Status</h2>
            <Badge
              className={`${statusInfo.color} ${statusInfo.bgColor} ${statusInfo.borderColor} border`}
              variant="outline"
            >
              {statusInfo.label}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className='p-4 gap-4'>
            <h2 className='text-xl pb-4'>Shipping Address</h2>
            <p className="whitespace-pre-line">{formatAddress(localOrder.shippingAddress)}</p>

            {isDelivered ? (
              <Badge>
                Delivered at {formatDateTime(new Date(localOrder.updatedAt)).dateTime}
              </Badge>
            ) : (
              <div>
                <Badge variant='destructive'>Not delivered</Badge>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className='p-4 gap-4'>
            <h2 className='text-xl pb-4'>Payment Method</h2>
            <p>{localOrder.paymentMethod}</p>
            {isPaid ? (
              <Badge>Paid at {formatDateTime(new Date(localOrder.updatedAt)).dateTime}</Badge>
            ) : (
              <Badge variant='destructive'>Not paid</Badge>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className='p-4 gap-4'>
            <h2 className='text-xl pb-4'>Order Items</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {localOrder.items?.map((item) => {
                  // Calculate price outside of the component to avoid hook rules violation
                  const itemPrice = typeof item.price === 'string' ? parseFloat(item.price) : item.price;
                  const displayPrice = item.productDetails && item.productDetails.currentPrice !== undefined
                    ? item.productDetails.currentPrice
                    : itemPrice;

                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link
                          href={`/products/${item.productDetails?.slug || item.product}`}
                          className='flex items-center'
                        >
                          <span className='px-2'>{item.productTitle}</span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <span className='px-2'>{item.quantity}</span>
                      </TableCell>
                      <TableCell>
                        <ProductPrice price={displayPrice} plain />
                      </TableCell>
                      <TableCell>
                        <ProductPrice price={displayPrice * item.quantity} plain />
                      </TableCell>
                    </TableRow>
                  );
                }) || (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center">No items found.</TableCell>
                    </TableRow>
                  )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <div>
        <Card>
          <CardContent className='p-4 space-y-4 gap-4'>
            <h2 className='text-xl pb-4'>Order Summary</h2>
            <div className='flex justify-between'>
              <div>Total</div>
              <div>
                <ProductPrice price={(() => {
                  // Calculate total using current prices for display
                  const total = (localOrder.items || []).reduce((sum, item) => {
                    let itemPrice = typeof item.price === 'string' ? parseFloat(item.price) : item.price; // Default to order price

                    // Use currentPrice if available (for display purposes)
                    if (item.productDetails && item.productDetails.currentPrice !== undefined) {
                      itemPrice = item.productDetails.currentPrice;
                    }

                    return sum + (itemPrice * item.quantity);
                  }, 0);

                  return total;
                })()} plain />
              </div>
            </div>

            {!isPaid && ['STRIPE', 'PAYPAL'].includes(localOrder.paymentMethod) && (
              <Link
                className={cn(buttonVariants(), 'w-full')}
                href={`/checkout/${localOrder.id}`}
              >
                Pay Order
              </Link>
            )}

            {isAdmin && !isPaid && localOrder.paymentMethod === 'COD' && (
              <ActionButton
                caption='Mark as paid'
                action={handleMarkAsPaid}
              />
            )}
            {isAdmin && isPaid && !isDelivered && (
              <ActionButton
                caption='Mark as delivered'
                action={handleMarkAsDelivered}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
