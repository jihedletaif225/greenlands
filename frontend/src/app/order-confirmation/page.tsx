
// app/order-confirmation/page.tsx
'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/axios';
import {
    Order as OrderType,
    OrderItem as OrderItemType,
    ProductImage,
    OrderStatus,
    Address // <<< Make sure Address type is imported or defined correctly
} from '@/types';
import { FiCheckCircle, FiAlertCircle, FiLoader, FiArrowLeft, FiEye } from 'react-icons/fi';

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';

// --- Helper Functions ---
const formatCurrency = (amount: number | string): string => {
    // ... (implementation as before) ...
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numericAmount)) return 'N/A';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numericAmount);
};

const formatDate = (dateString: string | undefined): string => {
    // ... (implementation as before) ...
    if (!dateString) return 'N/A';
    try {
        return new Date(dateString).toLocaleString('en-US', {
            dateStyle: 'medium', timeStyle: 'short'
        });
    } catch (e) {
        console.error("Error formatting date:", e);
        return dateString;
    }
};

const getImageUrl = (images: ProductImage[] | undefined): string => {
    // ... (implementation as before) ...
    if (!images || images.length === 0) return PLACEHOLDER_IMAGE_PATH;
    const validImage = images.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

const getStatusStyles = (status: OrderStatus | undefined): string => {
    // ... (implementation as before) ...
    switch (status) {
        case 'COMPLETED': case 'DELIVERED': return 'bg-green-100 text-green-800';
        case 'PENDING': case 'AWAITING_PAYMENT': return 'bg-yellow-100 text-yellow-800';
        case 'PAID': case 'PROCESSING': case 'SHIPPED': return 'bg-blue-100 text-blue-800';
        case 'CANCELLED': case 'FAILED': case 'REFUNDED': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

// --- ADDED: Helper to format Address object or string ---
const formatAddress = (address: Address | string | null | undefined): string => {
    if (!address) {
        return 'Not provided';
    }
    // If it's already a string, return it directly
    if (typeof address === 'string') {
        return address;
    }
    // If it's an Address object, format it
    // Ensure all expected fields exist on the Address type
    const parts = [
        address.street,
        address.city,
        address.state,
        address.postal_code,
        address.country,
    ];
    // Filter out null/undefined/empty parts and join
    return parts.filter(part => part).join(', ');
};
// --- END ADDED HELPER ---


// --- Loading Component ---
function OrderConfirmationLoading() {
    // ... (implementation as before) ...
     return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
                <FiLoader className="animate-spin mx-auto h-10 w-10 text-indigo-600 mb-4" />
                <p className="text-lg text-gray-600">Loading your order details...</p>
            </div>
        </div>
    );
}

// --- Main Component Content ---
function OrderConfirmationContent() {
    // ... (state, hooks, useEffect as before) ...
    const { user, isLoading: isLoadingAuth } = useAuth();
    const searchParams = useSearchParams();
    const orderId = searchParams.get('orderId');
    const paymentIssue = searchParams.get('payment_issue') === 'true';

    const [order, setOrder] = useState<OrderType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
                const response = await api.get<OrderType>(`/orders/${orderId}/`);
                console.log("Order data received:", response.data);
                if (!response.data || typeof response.data.id === 'undefined') {
                    throw new Error("Received invalid order data format from API.");
                }
                setOrder(response.data);
            } catch (err: any) {
                console.error("Failed to fetch order:", err);
                let userMessage = "Failed to load order details. Please try again later.";
                if (err.response) { /* ... error handling logic ... */
                    switch (err.response.status) {
                        case 404: userMessage = `Order with ID ${orderId} not found...`; break;
                        case 403: case 401: userMessage = "You are not authorized..."; break;
                        default: userMessage = `Error ${err.response.status}: Failed to load...`;
                    }
                } else if (err.message === "Received invalid order data format from API.") { userMessage = err.message + "...";
                } else if (err.request) { userMessage = "Could not connect..."; }
                setError(userMessage);
            } finally { setIsLoading(false); }
        };
        fetchOrder();
    }, [orderId, isLoadingAuth]);


    // --- Render Logic ---
    if (isLoading || isLoadingAuth) return <OrderConfirmationLoading />;
    if (error) { /* ... Error state JSX ... */
        return (
            <div className="container mx-auto px-4 py-12 text-center min-h-[60vh] flex flex-col items-center justify-center">
                <FiAlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
                <h1 className="text-xl font-semibold text-red-700 mb-4">Error Loading Order</h1>
                <p className="text-gray-600 mb-8 max-w-md">{error}</p>
                <Link href="/" className="text-indigo-600 hover:text-indigo-800 font-medium">Go to Homepage</Link>
            </div>
        );
    }
    if (!order) { /* ... Fallback Order Not Found JSX ... */
         return (
            <div className="container mx-auto px-4 py-12 text-center min-h-[60vh] flex flex-col items-center justify-center">
                 <FiAlertCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                 <h1 className="text-xl font-semibold text-gray-700 mb-4">Order Not Found</h1>
                 <p className="text-gray-600 mb-8">We could not find the details for this order.</p>
                 <Link href="/" className="text-indigo-600 hover:text-indigo-800 font-medium">Go to Homepage</Link>
            </div>
        );
    }

    // --- Successful Order Display ---
    return (
        <div className="bg-gray-50 min-h-screen py-8 md:py-12">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="p-6 md:p-8 text-center bg-gradient-to-r from-green-50 to-teal-50 border-b border-gray-200">
                        {/* ... Header content ... */}
                        <FiCheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
                        <h1 className="text-2xl md:text-3xl font-semibold text-gray-800 mb-2">{paymentIssue ? 'Order Placed!' : 'Thank You For Your Order!'}</h1>
                        {user && <p className="text-lg text-gray-600">Hi { user.username}, your order details are below.</p>}
                        <p className="text-sm text-gray-500 mt-2">Order ID: <span className="font-medium text-gray-700">{order.id}</span></p>
                        <p className="text-sm text-gray-500">Placed on: <span className="font-medium text-gray-700">{formatDate(order.created_at)}</span></p>
                        {paymentIssue && ( /* ... payment issue note ... */ <p>...</p> )}
                    </div>

                    <div className="p-6 md:p-8">
                        {/* Order Details Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-6">
                            {/* Shipping Info */}
                            <div>
                                <h3 className="text-base font-semibold text-gray-800 mb-2 border-b pb-1">Shipping Address</h3>
                                {/* --- USE formatAddress HELPER --- */}
                                <p className="text-sm text-gray-600 whitespace-pre-line">
                                    {formatAddress(order.shipping_address)}
                                </p>
                                {/* --- ADDED: Display Phone Number --- */}
                                {order.phone_number && ( // Check if phone number exists
                                    <p className="text-sm text-gray-600">
                                        Phone: <span className="font-medium">{order.phone_number}</span>
                                    </p>
                                )}
                                {/* --- END ADDED --- */}
                                {/* --- END USE --- */}
                            </div>
                            {/* Payment Info */}
                            <div>
                                {/* ... Payment & Status content ... */}
                                <h3 className="text-base font-semibold text-gray-800 mb-2 border-b pb-1">Payment & Status</h3>
                                <p className="text-sm text-gray-600 mb-1">Method: <span className="font-medium">{order.payment_method === 'STRIPE' ? 'Credit Card (Stripe)' : 'Cash on Delivery'}</span></p>
                                <p className="text-sm text-gray-600">Status: {' '}<span className={`font-medium px-2.5 py-0.5 rounded-full text-xs ${getStatusStyles(order.status)}`}>{order.status?.replace(/_/g, ' ') ?? 'Unknown'}</span></p>
                            </div>
                        </div>

                        {/* Items Ordered */}
                        <h3 className="text-base font-semibold text-gray-800 mb-3 border-t pt-6">Items Ordered</h3>
                        <ul role="list" className="divide-y divide-gray-200 border-b mb-6">
                        // Inside the OrderConfirmationContent component, within the return statement:

{order.items?.map((item: OrderItemType) => {
    // --- REVISED Type Narrowing using 'if' block ---
    let productTitle: string | undefined = item.product_title; // Start with fallback
    let productImages: ProductImage[] | undefined = undefined;

    // Check if item.product is the object shape we expect
    if (item.product && typeof item.product === 'object') {
        // Inside this block, TypeScript knows item.product is the object, not null or number
        productTitle = item.product.title; // Safely access .title
        productImages = item.product.images; // Safely access .images
    }
    // --- End REVISED Type Narrowing ---

    // Now use the derived productTitle and productImages variables below
    return (
        <li key={item.id} className="py-4 flex items-center space-x-4">
            <div className="flex-shrink-0 w-16 h-16 relative rounded border border-gray-200 overflow-hidden bg-gray-50">
                <Image
                    // Use the variables derived above
                    src={getImageUrl(productImages)}
                    alt={productTitle || 'Product Image'}
                    fill sizes="64px" className="object-contain p-1"
                    onError={(e) => { e.currentTarget.src = PLACEHOLDER_IMAGE_PATH; }}
                />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 line-clamp-2">
                    {/* Use the variable derived above */}
                    {productTitle || 'Product Title Unavailable'}
                </p>
                <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
            </div>
            <div className="text-right flex-shrink-0 pl-2">
                <p className="text-sm font-medium text-gray-800">{formatCurrency(parseFloat(item.price) * item.quantity)}</p>
                <p className="text-xs text-gray-500">({formatCurrency(item.price)} each)</p>
            </div>
        </li>
    );
})}

                        </ul>

                        {/* Order Total */}
                        <div className="flex justify-end">
                            {/* ... Totals rendering ... */}
                            <div className="text-right space-y-1 max-w-xs w-full">
                                <div className="flex justify-between text-sm text-gray-600"><span>Subtotal:</span><span className="font-medium text-gray-800">{formatCurrency(order.total_amount)}</span></div>
                                <div className="flex justify-between text-base font-semibold text-gray-900 pt-2 mt-2 border-t"><span>Order Total:</span><span>{formatCurrency(order.total_amount)}</span></div>
                            </div>
                        </div>

                        {/* Action Links */}
                        <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col sm:flex-row justify-center items-center gap-4">
                            {/* ... Links ... */}
                            <Link href="/dashboard/orders" className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"><FiEye className="mr-2 h-4 w-4" /> View My Orders</Link>
                            <Link href="/" className="inline-flex items-center justify-center w-full sm:w-auto px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"><FiArrowLeft className="mr-2 h-4 w-4" /> Continue Shopping</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// --- Main Export with Suspense ---
export default function OrderConfirmationPageWrapper() {
    return (
        <Suspense fallback={<OrderConfirmationLoading />}>
            <OrderConfirmationContent />
        </Suspense>
    );
}
