// 'use client'

// import {
//   PayPalButtons,
//   PayPalScriptProvider,
//   usePayPalScriptReducer,
// } from '@paypal/react-paypal-js'
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
// import { useToast } from '@/hooks/use-toast'
// import {
//   approvePayPalOrder,
//   createPayPalOrder,
// } from '@/lib/actions/order.actions'
// import { IOrder } from '@/lib/db/models/order.model'
// import { formatDateTime } from '@/lib/utils'

// import CheckoutFooter from '../checkout-footer'
// import { redirect, useRouter } from 'next/navigation'
// import { Button } from '@/components/ui/button'
// import ProductPrice from '@/components/shared/product/product-price'
// import StripeForm from './stripe-form'
// import { Elements } from '@stripe/react-stripe-js'
// import { loadStripe } from '@stripe/stripe-js'
// import Image from 'next/image';

// const stripePromise = loadStripe(
//   process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string
// )
// export default function OrderDetailsForm({
//   order,
//   paypalClientId,
//   clientSecret,
// }: {
//   order: IOrder
//   paypalClientId: string
//   isAdmin: boolean
//   clientSecret: string | null
// }) {
//   const router = useRouter()
//   const {
//     shippingAddress,
//     items,
//     itemsPrice,
//     taxPrice,
//     shippingPrice,
//     totalPrice,
//     paymentMethod,
//     expectedDeliveryDate,
//     isPaid,
//   } = order
//   const { toast } = useToast()

//   if (isPaid) {
//     redirect(`/account/orders/${order._id}`)
//   }
//   function PrintLoadingState() {
//     const [{ isPending, isRejected }] = usePayPalScriptReducer()
//     let status = ''
//     if (isPending) {
//       status = 'Loading PayPal...'
//     } else if (isRejected) {
//       status = 'Error in loading PayPal.'
//     }
//     return status
//   }
//   const handleCreatePayPalOrder = async () => {
//     const res = await createPayPalOrder(order._id)
//     if (!res.success)
//       return toast({
//         description: res.message,
//         variant: 'destructive',
//       })
//     return res.data
//   }
//   const handleApprovePayPalOrder = async (data: { orderID: string }) => {
//     const res = await approvePayPalOrder(order._id, data)
//     toast({
//       description: res.message,
//       variant: res.success ? 'default' : 'destructive',
//     })
//   }

//   const CheckoutSummary = () => (
//     <Card className="border-border">
//       <CardHeader className="px-6 py-4 border-b border-border bg-muted">
//         <CardTitle className="text-lg font-semibold text-foreground">Order Summary</CardTitle>
//       </CardHeader>
//       <CardContent className='p-4'>
//         <div>
//           <div className='text-lg font-bold text-foreground'>Order Summary</div>
//           <div className='space-y-2'>
//             <div className='flex justify-between'>
//               <span className="text-muted-foreground">Items:</span>
//               <span className="text-foreground">
//                 {' '}
//                 <ProductPrice price={itemsPrice} plain />
//               </span>
//             </div>
//             <div className='flex justify-between'>
//               <span className="text-muted-foreground">Shipping & Handling:</span>
//               <span className="text-foreground">
//                 {shippingPrice === undefined ? (
//                   '--'
//                 ) : shippingPrice === 0 ? (
//                   'FREE'
//                 ) : (
//                   <ProductPrice price={shippingPrice} plain />
//                 )}
//               </span>
//             </div>
//             <div className='flex justify-between'>
//               <span className="text-muted-foreground"> Tax:</span>
//               <span className="text-foreground">
//                 {taxPrice === undefined ? (
//                   '--'
//                 ) : (
//                   <ProductPrice price={taxPrice} plain />
//                 )}
//               </span>
//             </div>
//             <div className='flex justify-between pt-1 font-bold text-lg border-t border-border'>
//               <span className="text-foreground"> Order Total:</span>
//               <span className="text-foreground">
//                 {' '}
//                 <ProductPrice price={totalPrice} plain />
//               </span>
//             </div>

//             {!isPaid && paymentMethod === 'PayPal' && (
//               <div>
//                 <PayPalScriptProvider options={{ clientId: paypalClientId }}>
//                   <PrintLoadingState />
//                   <PayPalButtons
//                     createOrder={handleCreatePayPalOrder}
//                     onApprove={handleApprovePayPalOrder}
//                   />
//                 </PayPalScriptProvider>
//               </div>
//             )}
//             {!isPaid && paymentMethod === 'Stripe' && clientSecret && (
//               <Elements
//                 options={{
//                   clientSecret,
//                 }}
//                 stripe={stripePromise}
//               >
//                 <StripeForm
//                   priceInCents={Math.round(order.totalPrice * 100)}
//                   orderId={order._id}
//                 />
//               </Elements>
//             )}

//             {!isPaid && paymentMethod === 'Cash On Delivery' && (
//               <Button
//                 className='w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90'
//                 onClick={() => router.push(`/account/orders/${order._id}`)}
//               >
//                 View Order
//               </Button>
//             )}
//           </div>
//         </div>
//       </CardContent>
//     </Card>
//   )

//   return (
//     <main className='max-w-6xl mx-auto bg-background'>
//       <div className='grid md:grid-cols-4 gap-6'>
//         <div className='md:col-span-3'>
//           {/* Shipping Address */}
//           <div>
//             <div className='grid md:grid-cols-3 my-3 pb-3'>
//               <div className='text-lg font-bold text-foreground'>
//                 <span>Shipping Address</span>
//               </div>
//               <div className='col-span-2'>
//                 <p className="text-muted-foreground">
//                   {shippingAddress.fullName} <br />
//                   {shippingAddress.street} <br />
//                   {`${shippingAddress.city}, ${shippingAddress.province}, ${shippingAddress.postalCode}, ${shippingAddress.country}`}
//                 </p>
//               </div>
//             </div>
//           </div>

//           {/* payment method */}
//           <div className='border-y border-border'>
//             <div className='grid md:grid-cols-3 my-3 pb-3'>
//               <div className='text-lg font-bold text-foreground'>
//                 <span>Payment Method</span>
//               </div>
//               <div className='col-span-2'>
//                 <p className="text-muted-foreground">{paymentMethod}</p>
//               </div>
//             </div>
//           </div>

//           <div className='grid md:grid-cols-3 my-3 pb-3'>
//             <div className='flex text-lg font-bold text-foreground'>
//               <span>Items and shipping</span>
//             </div>
//             <div className='col-span-2'>
//               <div className="space-y-3">
//                 {items?.map((item: any) => (
//                   <div key={item._id} className="flex items-center space-x-3 p-3 bg-muted rounded border border-border">
//                     <div className="flex-shrink-0 w-12 h-12 relative rounded border border-border overflow-hidden bg-background">
//                       <Image
//                         src={item.image || '/images/placeholder.png'}
//                         alt={item.name}
//                         className="object-contain p-1 w-full h-full"
//                       />
//                     </div>
//                     <div className="flex-1 min-w-0">
//                       <p className="text-sm font-medium text-foreground truncate">
//                         {item.name}
//                       </p>
//                       <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
//                     </div>
//                     <div className="text-sm font-semibold text-foreground">
//                       <ProductPrice price={item.price * item.quantity} plain />
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Sidebar */}
//         <div className='md:col-span-1'>
//           <CheckoutSummary />
//         </div>
//       </div>

//       <CheckoutFooter />
//     </main>
//   )
// }
