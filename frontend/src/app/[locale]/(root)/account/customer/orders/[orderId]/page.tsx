'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useUser } from '@/components/providers/client-user-provider'
import { formatId } from '@/lib/utils'
import OrderDetailsForm from '@/components/shared/order/order-details-form'
import { getOrderById, Order } from '@/lib/actions/order.actions'
import { useOrderUpdates } from '@/hooks/use-order-updates'

export default function OrderDetailsPage(props: {
  params: Promise<{
    orderId: string
  }>
}) {
  const { user, isLoading } = useUser()
  const [orderId, setOrderId] = useState<string | null>(null)

  // Use the new order updates hook for better state management
  const { order, isLoading: orderLoading, error, refetch } = useOrderUpdates({
    orderId: orderId ? parseInt(orderId) : undefined,
    enablePolling: false, // Disable polling for now, can be enabled later
  })

  // ✅ FIX: Resolve params once and store orderId
  useEffect(() => {
    const resolveParams = async () => {
      const params = await props.params
      setOrderId(params.orderId)
    }
    resolveParams()
  }, [props.params])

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

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Please sign in to view your order details.</p>
          <Link href="/sign-in" className="text-primary hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  if (orderLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading order details...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">{error || 'Order not found'}</p>
          <Link href="/account/customer/orders" className="text-primary hover:underline">
            Back to Orders
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className='flex gap-2'>
        <Link href='/account/customer'>Your Account</Link>
        <span>›</span>
        <Link href='/account/customer/orders'>Your Orders</Link>
        <span>›</span>
        <span>Order {formatId(order.id.toString())}</span>
      </div>
      <h1 className='h1-bold py-4'>Order {formatId(order.id.toString())}</h1>
      <OrderDetailsForm
        order={order}
        isAdmin={false} // Customer view is always read-only
      />
    </>
  )
}