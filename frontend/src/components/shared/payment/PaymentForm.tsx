// 'use client'

// import React from 'react'
// import {
//   PayPalButtons,
//   PayPalScriptProvider,
//   usePayPalScriptReducer,
// } from '@paypal/react-paypal-js'
// import { Card, CardContent } from '@/components/ui/card'
// import { useToast } from '@/hooks/use-toast'
// import {
//   approvePayPalOrder,
//   createPayPalOrder,
// } from '@/lib/actions/order.actions'
// import { IOrder } from '@/lib/db/models/order.model'
// import { formatDateTime } from '@/lib/utils'
// import { redirect, useRouter } from 'next/navigation'
// import { Button } from '@/components/ui/button'
// import ProductPrice from '@/components/shared/product/product-price'
// import StripeForm from '@/app/checkout/[id]/stripe-form'
// import { Elements } from '@stripe/react-stripe-js'
// import { loadStripe } from '@stripe/stripe-js'
// import { FiMapPin, FiCreditCard, FiTruck, FiCheckCircle, FiPackage } from 'react-icons/fi'
// import Image from 'next/image'

// const stripePromise = loadStripe(
//   process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string
// )

// interface PaymentFormProps {
//   order: IOrder
//   paypalClientId: string
//   clientSecret: string | null
//   isAdmin?: boolean
//   showOrderDetails?: boolean
//   className?: string
// }

// export default function PaymentForm({
//   order,
//   paypalClientId,
//   clientSecret,
//   isAdmin = false,
//   showOrderDetails = true,
//   className = '',
// }: PaymentFormProps) {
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
//     // For paid orders, show confirmation instead of payment form
//     return (
//       <div className={`min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 ${className}`}>
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//           {/* Header */}
//           <div className="mb-8">
//             <div className="flex items-center justify-between">
//               <div className="flex items-center space-x-4">
//                 <Button
//                   variant="ghost"
//                   onClick={() => router.back()}
//                   className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
//                 >
//                   ← Back
//                 </Button>
//               </div>
//               <h1 className="text-3xl font-bold text-gray-900">Order Confirmation</h1>
//               <div className="w-24"></div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
//             {/* Main Content */}
//             <div className="lg:col-span-2 space-y-6">
//               {/* Success Header */}
//               <Card className="overflow-hidden">
//                 <div className="p-6 md:p-8 text-center bg-gradient-to-r from-green-50 to-teal-50 border-b border-gray-200">
//                   <FiCheckCircle className="mx-auto h-16 w-16 text-brand-primary mb-4" />
//                   <h2 className="text-2xl md:text-3xl font-semibold text-gray-800 mb-2">
//                     Thank You For Your Order!
//                   </h2>
//                   <p className="text-sm text-gray-500 mt-2">Order ID: <span className="font-medium text-gray-700">{order._id}</span></p>
//                 </div>
//               </Card>

//               {/* Order Details */}
//               <Card className="overflow-hidden">
//                 <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                   <div className="flex items-center">
//                     <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                       <FiMapPin className="h-4 w-4 text-indigo-600" />
//                     </div>
//                     <h2 className="ml-3 text-lg font-semibold text-gray-900">Shipping Address</h2>
//                   </div>
//                 </div>
//                 <CardContent className="p-6">
//                   <div className="space-y-2">
//                     <p className="text-sm text-gray-900 font-medium">
//                       {shippingAddress.fullName}
//                     </p>
//                     <p className="text-sm text-gray-600">
//                       {shippingAddress.street}
//                     </p>
//                     <p className="text-sm text-gray-600">
//                       {`${shippingAddress.city}, ${shippingAddress.province}, ${shippingAddress.postalCode}, ${shippingAddress.country}`}
//                     </p>
//                   </div>
//                 </CardContent>
//               </Card>

//               {/* Payment Method */}
//               <Card className="overflow-hidden">
//                 <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                   <div className="flex items-center">
//                     <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                       <FiCreditCard className="h-4 w-4 text-indigo-600" />
//                     </div>
//                     <h2 className="ml-3 text-lg font-semibold text-gray-900">Payment Method</h2>
//                   </div>
//                 </div>
//                 <CardContent className="p-6">
//                   <div className="flex items-center space-x-3">
//                     <div className="flex-shrink-0 w-6 h-6 bg-brand-primary/10 rounded-full flex items-center justify-center">
//                       <FiCheckCircle className="h-3 w-3 text-brand-secondary" />
//                     </div>
//                     <span className="text-sm font-medium text-gray-900">{paymentMethod}</span>
//                   </div>
//                 </CardContent>
//               </Card>

//               {/* Items */}
//               <Card className="overflow-hidden">
//                 <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                   <div className="flex items-center">
//                     <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                       <FiPackage className="h-4 w-4 text-indigo-600" />
//                     </div>
//                     <h2 className="ml-3 text-lg font-semibold text-gray-900">Items Ordered</h2>
//                   </div>
//                 </div>
//                 <CardContent className="p-6">
//                   <div className="space-y-4">
//                     {items.map((item) => (
//                       <div key={item.slug} className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
//                         <div className="flex-shrink-0 w-16 h-16 relative rounded-lg border border-gray-200 overflow-hidden bg-white">
//                           <Image
//                             src={item.image || '/images/placeholder.png'}
//                             alt={item.name}
//                             fill
//                             sizes="64px"
//                             className="object-contain p-1"
//                           />
//                         </div>
//                         <div className="flex-1 min-w-0">
//                           <p className="text-sm font-medium text-gray-900 truncate">
//                             {item.name}
//                           </p>
//                           <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
//                         </div>
//                         <div className="text-sm font-semibold text-gray-900">
//                           <ProductPrice price={item.price} plain />
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 </CardContent>
//               </Card>
//             </div>

//             {/* Order Summary Sidebar */}
//             <div className="lg:col-span-1">
//               <OrderSummary />
//             </div>
//           </div>
//         </div>
//       </div>
//     )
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

//   const OrderSummary = () => (
//     <Card className="overflow-hidden">
//       <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//         <h2 className="text-lg font-semibold text-gray-900">Order Summary</h2>
//       </div>
//       <CardContent className="p-6">
//         <div className="space-y-4">
//           {/* Order Items */}
//           <div className="space-y-3 max-h-48 overflow-y-auto">
//             {items.map((item) => (
//               <div key={item.slug} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
//                 <div className="flex-shrink-0 w-12 h-12 relative rounded border border-gray-200 overflow-hidden bg-white">
//                   <Image
//                     src={item.image || '/images/placeholder.png'}
//                     alt={item.name}
//                     fill
//                     sizes="48px"
//                     className="object-contain p-1"
//                   />
//                 </div>
//                 <div className="flex-1 min-w-0">
//                   <p className="text-sm font-medium text-gray-900 truncate">
//                     {item.name}
//                   </p>
//                   <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
//                 </div>
//                 <div className="text-sm font-semibold text-gray-900">
//                   <ProductPrice price={item.price} plain />
//                 </div>
//               </div>
//             ))}
//           </div>

//           {/* Totals */}
//           <div className="border-t pt-4 space-y-2">
//             <div className="flex justify-between text-sm text-gray-600">
//               <span>Items:</span>
//               <span>
//                 <ProductPrice price={itemsPrice} plain />
//               </span>
//             </div>
//             <div className="flex justify-between text-sm text-gray-600">
//               <span>Shipping & Handling:</span>
//               <span>
//                 {shippingPrice === undefined ? (
//                   '--'
//                 ) : shippingPrice === 0 ? (
//                   'FREE'
//                 ) : (
//                   <ProductPrice price={shippingPrice} plain />
//                 )}
//               </span>
//             </div>
//             <div className="flex justify-between text-sm text-gray-600">
//               <span>Tax:</span>
//               <span>
//                 {taxPrice === undefined ? (
//                   '--'
//                 ) : (
//                   <ProductPrice price={taxPrice} plain />
//                 )}
//               </span>
//             </div>
//             <div className="flex justify-between pt-2 font-bold text-lg border-t">
//               <span>Order Total:</span>
//               <span>
//                 <ProductPrice price={totalPrice} plain />
//               </span>
//             </div>
//           </div>

//           {/* Payment Methods */}
//           {!isPaid && paymentMethod === 'PayPal' && (
//             <div className="pt-4">
//               <PayPalScriptProvider options={{ clientId: paypalClientId }}>
//                 <PrintLoadingState />
//                 <PayPalButtons
//                   createOrder={handleCreatePayPalOrder}
//                   onApprove={handleApprovePayPalOrder}
//                 />
//               </PayPalScriptProvider>
//             </div>
//           )}

//           {!isPaid && paymentMethod === 'Stripe' && clientSecret && (
//             <div className="pt-4">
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
//             </div>
//           )}

//           {!isPaid && paymentMethod === 'Cash On Delivery' && (
//             <div className="pt-4">
//               <Button
//                 className="w-full"
//                 onClick={() => router.push(`/account/orders/${order._id}`)}
//               >
//                 View Order
//               </Button>
//             </div>
//           )}
//         </div>
//       </CardContent>
//     </Card>
//   )

//   return (
//     <div className={`min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 ${className}`}>
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Header */}
//         <div className="mb-8">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center space-x-4">
//               <Button
//                 variant="ghost"
//                 onClick={() => router.back()}
//                 className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
//               >
//                 ← Back
//               </Button>
//             </div>
//             <h1 className="text-3xl font-bold text-gray-900">Complete Your Order</h1>
//             <div className="w-24"></div>
//           </div>
//         </div>

//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
//           {/* Main Content */}
//           <div className="lg:col-span-2 space-y-6">
//             {showOrderDetails && (
//               <>
//                 {/* Shipping Address */}
//                 <Card className="overflow-hidden">
//                   <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                     <div className="flex items-center">
//                       <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                         <FiMapPin className="h-4 w-4 text-indigo-600" />
//                       </div>
//                       <h2 className="ml-3 text-lg font-semibold text-gray-900">Shipping Address</h2>
//                     </div>
//                   </div>
//                   <CardContent className="p-6">
//                     <div className="space-y-2">
//                       <p className="text-sm text-gray-900 font-medium">
//                         {shippingAddress.fullName}
//                       </p>
//                       <p className="text-sm text-gray-600">
//                         {shippingAddress.street}
//                       </p>
//                       <p className="text-sm text-gray-600">
//                         {`${shippingAddress.city}, ${shippingAddress.province}, ${shippingAddress.postalCode}, ${shippingAddress.country}`}
//                       </p>
//                     </div>
//                   </CardContent>
//                 </Card>

//                 {/* Payment Method */}
//                 <Card className="overflow-hidden">
//                   <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                     <div className="flex items-center">
//                       <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                         <FiCreditCard className="h-4 w-4 text-indigo-600" />
//                       </div>
//                       <h2 className="ml-3 text-lg font-semibold text-gray-900">Payment Method</h2>
//                     </div>
//                   </div>
//                   <CardContent className="p-6">
//                     <div className="flex items-center space-x-3">
//                       <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
//                         <FiCheckCircle className="h-3 w-3 text-brand-primary" />
//                       </div>
//                       <span className="text-sm font-medium text-gray-900">{paymentMethod}</span>
//                     </div>
//                   </CardContent>
//                 </Card>

//                 {/* Items and Shipping */}
//                 <Card className="overflow-hidden">
//                   <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
//                     <div className="flex items-center">
//                       <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
//                         <FiPackage className="h-4 w-4 text-indigo-600" />
//                       </div>
//                       <h2 className="ml-3 text-lg font-semibold text-gray-900">Items and Shipping</h2>
//                     </div>
//                   </div>
//                   <CardContent className="p-6">
//                     <div className="space-y-4">
//                       <div className="flex items-center space-x-3">
//                         <FiTruck className="h-5 w-5 text-brand-secondary" />
//                         <div>
//                           <p className="text-sm font-medium text-gray-900">
//                             Expected Delivery: {formatDateTime(expectedDeliveryDate).dateOnly}
//                           </p>
//                           <p className="text-xs text-gray-500">
//                             If you order in the next few hours
//                           </p>
//                         </div>
//                       </div>
                      
//                       <div className="space-y-2">
//                         {items.map((item) => (
//                           <div key={item.slug} className="flex items-center space-x-3 p-2 bg-gray-50 rounded">
//                             <div className="flex-shrink-0 w-8 h-8 relative rounded border border-gray-200 overflow-hidden bg-white">
//                               <Image
//                                 src={item.image || '/images/placeholder.png'}
//                                 alt={item.name}
//                                 fill
//                                 sizes="32px"
//                                 className="object-contain p-1"
//                               />
//                             </div>
//                             <div className="flex-1 min-w-0">
//                               <p className="text-sm font-medium text-gray-900 truncate">
//                                 {item.name}
//                               </p>
//                               <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
//                             </div>
//                             <div className="text-sm font-semibold text-gray-900">
//                               <ProductPrice price={item.price} plain />
//                             </div>
//                           </div>
//                         ))}
//                       </div>
//                     </div>
//                   </CardContent>
//                 </Card>
//               </>
//             )}
//           </div>

//           {/* Order Summary Sidebar */}
//           <div className="lg:col-span-1">
//             <OrderSummary />
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// } 
