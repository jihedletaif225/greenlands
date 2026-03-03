import Link from 'next/link'
import { getOrderById } from '@/lib/actions/order.actions'
import { formatId } from '@/lib/utils'
import OrderDetailsForm from '@/components/shared/order/order-details-form'

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params

  try {
    const order = await getOrderById(orderId)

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
          isAdmin={false}
        />
      </>
    )
  } catch {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <div className='text-center'>
          <p className='text-muted-foreground'>Failed to fetch order</p>
          <Link href='/account/customer/orders' className='text-primary hover:underline'>
            Back to Orders
          </Link>
        </div>
      </div>
    )
  }
}
