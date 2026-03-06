// // frontend/src/components/shared/order/enhanced-order-details.tsx
// 'use client';

// import React from 'react';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Order } from '@/lib/actions/order.actions';
// import { formatDateTime, formatCurrency } from '@/lib/utils';
// import { formatAddress } from '@/lib/utils/formatters';
// import OrderStatusBadge from './order-status-badge';
// import OrderTimeline from './order-timeline';
// import OrderActions from './order-actions';
// import ProductPrice from '../product/product-price';
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from '@/components/ui/table';
// import Link from 'next/link';

// interface EnhancedOrderDetailsProps {
//   order: Order;
//   isAdmin: boolean;
//   onOrderUpdate?: (updatedOrder: Order) => void;
// }

// export default function EnhancedOrderDetails({ 
//   order, 
//   isAdmin, 
//   onOrderUpdate 
// }: EnhancedOrderDetailsProps) {
//   return (
//     <div className="grid md:grid-cols-3 md:gap-6 space-y-6 md:space-y-0">
//       {/* Main Content */}
//       <div className="md:col-span-2 space-y-6">
//         {/* Order Status & Timeline */}
//         <Card>
//           <CardHeader>
//             <CardTitle className="flex items-center justify-between">
//               <span>Order Status</span>
//               <OrderStatusBadge status={order.status} size="lg" />
//             </CardTitle>
//           </CardHeader>
//           <CardContent>
//             <OrderTimeline currentStatus={order.status} />
//           </CardContent>
//         </Card>

//         {/* Shipping Information */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Shipping Information</CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <div>
//               <h4 className="font-medium text-foreground mb-2">Delivery Address</h4>
//               <p className="text-muted-foreground whitespace-pre-line">
//                 {formatAddress(order.shipping_address)}
//               </p>
//             </div>
            
//             <div>
//               <h4 className="font-medium text-foreground mb-2">Phone Number</h4>
//               <p className="text-muted-foreground">{order.phone_number}</p>
//             </div>

//             {order.status === 'DELIVERED' && (
//               <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-lg p-4">
//                 <p className="text-green-800 font-medium">
//                   ✅ Delivered on {formatDateTime(new Date(order.updated_at)).dateTime}
//                 </p>
//               </div>
//             )}
//           </CardContent>
//         </Card>

//         {/* Payment Information */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Payment Information</CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <div className="flex justify-between items-center">
//               <span className="text-muted-foreground">Payment Method</span>
//               <span className="font-medium">{order.payment_method}</span>
//             </div>
            
//             <div className="flex justify-between items-center">
//               <span className="text-muted-foreground">Payment Status</span>
//               <OrderStatusBadge 
//                 status={['PAID', 'DELIVERED'].includes(order.status) ? 'PAID' : 'PENDING'} 
//                 size="sm" 
//               />
//             </div>

//             {order.stripe_payment_intent_id && (
//               <div className="flex justify-between items-center">
//                 <span className="text-muted-foreground">Payment ID</span>
//                 <span className="font-mono text-sm">{order.stripe_payment_intent_id}</span>
//               </div>
//             )}
//           </CardContent>
//         </Card>

//         {/* Order Items */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Order Items</CardTitle>
//           </CardHeader>
//           <CardContent>
//             <Table>
//               <TableHeader>
//                 <TableRow>
//                   <TableHead>Item</TableHead>
//                   <TableHead className="text-center">Quantity</TableHead>
//                   <TableHead className="text-right">Price</TableHead>
//                   <TableHead className="text-right">Total</TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody>
//                 {order.items.map((item) => {
//                   const itemPrice = parseFloat(item.price);
//                   const displayPrice = item.product && typeof item.product === 'object' && item.product.current_price !== undefined 
//                     ? parseFloat(item.product.current_price) 
//                     : itemPrice;
                  
//                   return (
//                     <TableRow key={item.id}>
//                       <TableCell>
//                         <Link
//                           href={`/products/${item.product.id}`}
//                           className="flex items-center hover:text-primary transition-colors"
//                         >
//                           <div>
//                             <p className="font-medium">{item.product_title}</p>
//                             {item.product.sku && (
//                               <p className="text-sm text-muted-foreground">
//                                 SKU: {item.product.sku}
//                               </p>
//                             )}
//                           </div>
//                         </Link>
//                       </TableCell>
//                       <TableCell className="text-center">
//                         <span className="inline-flex items-center justify-center w-8 h-8 bg-muted rounded-full text-sm font-medium">
//                           {item.quantity}
//                         </span>
//                       </TableCell>
//                       <TableCell className="text-right">
//                         <ProductPrice price={displayPrice} plain />
//                       </TableCell>
//                       <TableCell className="text-right font-medium">
//                         <ProductPrice price={displayPrice * item.quantity} plain />
//                       </TableCell>
//                     </TableRow>
//                   );
//                 })}
//               </TableBody>
//             </Table>
//           </CardContent>
//         </Card>
//       </div>

//       {/* Sidebar */}
//       <div className="space-y-6">
//         {/* Order Summary */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Order Summary</CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4">
//             <div className="space-y-3">
//               <div className="flex justify-between text-sm">
//                 <span className="text-muted-foreground">Order ID</span>
//                 <span className="font-mono">#{order.id}</span>
//               </div>
              
//               <div className="flex justify-between text-sm">
//                 <span className="text-muted-foreground">Order Date</span>
//                 <span>{formatDateTime(new Date(order.created_at)).dateOnly}</span>
//               </div>
              
//               <div className="flex justify-between text-sm">
//                 <span className="text-muted-foreground">Items</span>
//                 <span>{order.items.length} item{order.items.length !== 1 ? 's' : ''}</span>
//               </div>
              
//               <div className="border-t pt-3">
//                 <div className="flex justify-between font-medium text-lg">
//                   <span>Total</span>
//                   <ProductPrice price={parseFloat(order.total_amount)} plain />
//                 </div>
//               </div>
//             </div>
//           </CardContent>
//         </Card>

//         {/* Actions */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Actions</CardTitle>
//           </CardHeader>
//           <CardContent>
//             <OrderActions 
//               order={order} 
//               isAdmin={isAdmin} 
//               onOrderUpdate={onOrderUpdate}
//             />
//           </CardContent>
//         </Card>

//         {/* Order History (if admin) */}
//         {isAdmin && (
//           <Card>
//             <CardHeader>
//               <CardTitle>Order History</CardTitle>
//             </CardHeader>
//             <CardContent>
//               <div className="space-y-3 text-sm">
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">Created</span>
//                   <span>{formatDateTime(new Date(order.created_at)).dateTime}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">Last Updated</span>
//                   <span>{formatDateTime(new Date(order.updated_at)).dateTime}</span>
//                 </div>
//                 {/* Add more history items as needed */}
//               </div>
//             </CardContent>
//           </Card>
//         )}
//       </div>
//     </div>
//   );
// }
