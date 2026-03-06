'use client'

import React, { useState, useEffect, Suspense, use } from 'react'
import Link from 'next/link'
import { useUser } from '@/components/providers/client-user-provider'
import { useLanguage } from '@/contexts/LanguageContext'
import { clientApi } from '@/lib/api/client'
import { Order as OrderType, OrderItem as OrderItemType } from '@/types'
import { formatDate, formatAddress, formatCurrency as formatCurrencyUtil } from '@/lib/utils'
import { getStatusStyles } from '@/lib/utils/uiHelpers'
import { SHIPPING_CONFIG } from '@/lib/constants'
import { getCurrentPrice } from '@/lib/utils/price'
import { FiAlertCircle, FiLoader, FiArrowLeft, FiEye } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

// --- Loading Component ---
function OrderConfirmationLoading() {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
                <FiLoader className="animate-spin mx-auto h-10 w-10 text-primary mb-4" />
                <p className="text-lg text-muted-foreground">Loading your order details...</p>
            </div>
        </div>
    );
}

// --- Main Component Content ---
function OrderConfirmationContent({ orderId }: { orderId: string }) {
    const { isLoading: isLoadingAuth } = useUser();
    const { currentCurrency } = useLanguage();
    const [order, setOrder] = useState<OrderType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Helper function for currency formatting
    const formatCurrency = (amount: string | number): string | null => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount) || numericAmount <= 0) return null;
        return formatCurrencyUtil(numericAmount, currentCurrency);
    };

    useEffect(() => {
        const isValidOrderId = orderId && /^\d+$/.test(orderId);
        if (isLoadingAuth) return;
        if (!isValidOrderId) {
            setError(orderId ? `Invalid Order ID format: "${orderId}".` : "Order ID missing from URL.");
            setIsLoading(false); setOrder(null); return;
        }
        const fetchOrder = async () => {
            setIsLoading(true); setError(null); setOrder(null);
            console.log(`Fetching order details for ID: ${orderId}`);
            try {
                const response = await clientApi.get<OrderType>(`orders/${orderId}/`);
                console.log("Order data received:", response.data);
                if (!response.data || typeof response.data.id === 'undefined') {
                    throw new Error("Received invalid order data format from API.");
                }
                setOrder(response.data);
            } catch (err: unknown) {
                console.error("Failed to fetch order:", err);
                let userMessage = "Failed to load order details. Please try again later.";
                
                if (err && typeof err === 'object' && 'response' in err) {
                    const errorResponse = err as { response?: { status?: number } };
                    switch (errorResponse.response?.status) {
                        case 404: userMessage = `Order with ID ${orderId} not found...`; break;
                        case 403: case 401: userMessage = "You are not authorized..."; break;
                        default: userMessage = `Error ${errorResponse.response?.status}: Failed to load...`;
                    }
                } else if (err && typeof err === 'object' && 'message' in err) {
                    const errorMessage = err as { message?: string };
                    if (errorMessage.message === "Received invalid order data format from API.") { 
                        userMessage = errorMessage.message + "...";
                    }
                } else if (err && typeof err === 'object' && 'request' in err) { 
                    userMessage = "Could not connect..."; 
                }
                setError(userMessage);
            } finally { 
                setIsLoading(false); 
            }
        };
        fetchOrder();
    }, [orderId, isLoadingAuth]);

    // --- Render Logic ---
    if (isLoading || isLoadingAuth) return <OrderConfirmationLoading />;
    
    if (error) {
        return (
            <div className="container mx-auto px-4 py-12 text-center min-h-[60vh] flex flex-col items-center justify-center">
                <FiAlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-semibold text-destructive mb-4">Error Loading Order</h1>
                <p className="text-muted-foreground mb-8 max-w-md">{error}</p>
                <Link href="/" className="text-primary hover:text-primary/80 font-medium">Go to Homepage</Link>
            </div>
        );
    }
    
    if (!order) {
        return (
            <div className="container mx-auto px-4 py-12 text-center min-h-[60vh] flex flex-col items-center justify-center">
                <FiAlertCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h1 className="text-xl font-semibold text-foreground mb-4">Order Not Found</h1>
                <p className="text-muted-foreground mb-8">We could not find the details for this order.</p>
                <Link href="/" className="text-primary hover:text-primary/80 font-medium">Go to Homepage</Link>
            </div>
        );
    }

    // --- Successful Order Display ---
    return (
        <main className='max-w-6xl mx-auto bg-background'>
            <div className='grid md:grid-cols-4 gap-6'>
                <div className='md:col-span-3'>
                    {/* Order Header */}
                    <div className='grid md:grid-cols-3 my-3 pb-3'>
                        <div className='text-lg font-bold text-foreground'>
                            <span>Order Details</span>
                        </div>
                        <div className='col-span-2'>
                            <div className="text-center">
                                <p className="text-sm text-muted-foreground">Order ID: <span className="font-medium text-foreground">{order.id}</span></p>
                                <p className="text-sm text-muted-foreground">Placed on: <span className="font-medium text-foreground">{formatDate(order.createdAt)}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Shipping Address */}
                    <div>
                        <div className='grid md:grid-cols-3 my-3 pb-3'>
                            <div className='text-lg font-bold text-foreground'>
                                <span>Shipping Address</span>
                            </div>
                            <div className='col-span-2'>
                                <p className="text-sm text-muted-foreground whitespace-pre-line">
                                    {formatAddress(order.shippingAddress)}
                                </p>
                                {order.phoneNumber && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Phone: <span className="font-medium text-foreground">{order.phoneNumber}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Payment Method */}
                    <div className='border-y border-border'>
                        <div className='grid md:grid-cols-3 my-3 pb-3'>
                            <div className='text-lg font-bold text-foreground'>
                                <span>Payment Method</span>
                            </div>
                            <div className='col-span-2'>
                                <p className="text-sm text-muted-foreground">
                                    {order.paymentMethod === 'STRIPE' ? 'Credit Card (Stripe)' : 'Cash on Delivery'}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Status: <span className={`font-medium px-2.5 py-0.5 rounded-full text-xs ${getStatusStyles(order.status)}`}>
                                        {order.status?.replace(/_/g, ' ') ?? 'Unknown'}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Items Ordered */}
                    <div className='grid md:grid-cols-3 my-3 pb-3'>
                        <div className='flex text-lg font-bold text-foreground'>
                            <span>Items Ordered</span>
                        </div>
                        <div className='col-span-2'>
                            <div className="space-y-3">
                                {order.items?.map((item: OrderItemType) => {
                                    let productTitle: string | undefined = item.productTitle;
                                    let displayPrice: number = Number(item.price ?? 0);
                                    const productDetails = item.productDetails ?? null;
                                    const productObject = (item as any).product && typeof (item as any).product === 'object'
                                        ? (item as any).product
                                        : null;

                                    // Prefer nested product details or product object if available
                                    const productForPrice = productDetails || productObject;
                                    if (productForPrice) {
                                        productTitle = productForPrice.title || productTitle;
                                        displayPrice = getCurrentPrice(productForPrice);
                                    }

                                    return (
                                        <div key={item.id} className="flex items-center space-x-3 p-3 bg-muted rounded border border-border">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-foreground truncate">
                                                    {productTitle || 'Unknown Product'}
                                                </p>
                                                <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                                                {formatCurrency(displayPrice) && (
                                                    <p className="text-xs text-muted-foreground">Price: {formatCurrency(displayPrice)}</p>
                                                )}
                                            </div>
                                            <div className="text-sm font-semibold text-foreground">
                                                {formatCurrency(displayPrice * item.quantity) || 'Price not available'}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className='border-t border-border'>
                        <div className='grid md:grid-cols-3 my-3 pb-3'>
                            <div className='text-lg font-bold text-foreground'>
                                <span>Order Summary</span>
                            </div>
                            <div className='col-span-2'>
                                <div className="space-y-2">
                                    {/* Calculate subtotal from current prices for display */}
                                    {(() => {
                                        const subtotal = order.items?.reduce((sum, item) => {
                                            let itemPrice = Number(item.price ?? 0); // Default to order price
                                            const productDetails = item.productDetails ?? null;
                                            const productObject = (item as any).product && typeof (item as any).product === 'object'
                                                ? (item as any).product
                                                : null;

                                            const productForPrice = productDetails || productObject;
                                            if (productForPrice) {
                                                itemPrice = getCurrentPrice(productForPrice);
                                            }
                                            
                                            return sum + (itemPrice * item.quantity);
                                        }, 0) || 0;
                                        
                                        return (
                                            <>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Subtotal:</span>
                                                    <span className="text-foreground">{formatCurrency(subtotal)}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Shipping:</span>
                                                    <span className={subtotal >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "text-brand-primary font-medium" : "text-muted-foreground"}>
                                                        {subtotal >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "FREE" : "Calculated later"}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Taxes:</span>
                                                    <span className="text-muted-foreground">Calculated later</span>
                                                </div>
                                                <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                                                    <span className="text-foreground">Total:</span>
                                                    <span className="text-foreground">{formatCurrency(subtotal) || 'Price not available'}</span>
                                                </div>
                                            </>
                                        );
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className='md:col-span-1'>
                    <Card className="sticky top-8 border-border">
                        <CardHeader className="px-6 py-4 border-b border-border bg-muted">
                            <CardTitle className="text-lg font-semibold text-foreground">Order Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            <Button asChild className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                                <Link href={`/account/customer/orders/${order.id}`}>
                                    <FiEye className="h-4 w-4 mr-2" />
                                    View Order Details
                                </Link>
                            </Button>
                            
                            <Button asChild variant="outline" className="w-full">
                                <Link href="/">
                                    <FiArrowLeft className="h-4 w-4 mr-2" />
                                    Continue Shopping
                                </Link>
                            </Button>
                            
                            <div className="text-center text-sm text-muted-foreground">
                                <p>Questions about your order?</p>
                                <Link href="/page/contact-us" className="text-primary hover:text-primary/80 font-medium">
                                    Contact Support
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </main>
    );
}

// --- Main Component ---
export default function CheckoutPaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: orderId } = use(params);
    
    return (
        <Suspense fallback={<OrderConfirmationLoading />}>
            <OrderConfirmationContent orderId={orderId} />
        </Suspense>
    );
}

