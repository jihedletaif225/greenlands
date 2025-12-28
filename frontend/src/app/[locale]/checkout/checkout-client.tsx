'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import useCartStore from '@/hooks/use-cart-store';
import { useUser } from '@/components/providers/client-user-provider';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency as formatCurrencyUtil } from '@/utils/currency';
import api from '@/utils/axios';
import { FiAlertCircle } from 'react-icons/fi';
import Link from 'next/link';

import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    ProductImage,
    PaymentMethod,
} from '@/types';
import type { OrderCreatePayload, OrderCreateResponse } from '@/types/';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import OrderSummary from './order-summary';
import CheckoutForm from './checkout-form';
import dynamic from 'next/dynamic';

// Lazy load heavy components
// const PaymentForm = dynamic(() => import('./payment-form'), {
//   loading: () => <div>Loading payment form...</div>,
//   ssr: false
// });

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';
const LOGIN_PATH = '/sign-in';

// --- Helper Functions ---
const getImageUrl = (images: ProductImage[] | undefined): string => {
    const validImage = images?.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

// --- Component ---
export default function CheckoutClient() {
    // --- Hooks ---
    const { items, clearCart } = useCartStore();
    const { user, isAuthenticated, isLoading: isLoadingAuth } = useUser();
    const { currentCurrency } = useLanguage();
    const router = useRouter();

    // --- Helper function for currency formatting ---
    const formatCurrency = (amount: number | string): string => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount)) return 'N/A';
        return formatCurrencyUtil(numericAmount, currentCurrency);
    };

    // --- Memoized Values ---
    const totalPrice = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);
    const hasStockIssue = useMemo(() => {
        return items.some(item => item.quantity > item.product.stock);
    }, [items]);

    // --- State ---
    const [fullName, setFullName] = useState('');
    const [street, setStreet] = useState('');
    const [city, setCity] = useState('');
    const [province, setProvince] = useState('');
    const [country, setCountry] = useState('');
    const [postalCode, setPostalCode] = useState('');
    const [phoneNumber, setPhoneNumber] = useState<string | undefined>('');
    const [useShippingForBilling, setUseShippingForBilling] = useState(true);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isClient, setIsClient] = useState(false);

    // --- Effects ---
    useEffect(() => {
        setIsClient(true);
    }, []);

    // --- Authentication & Cart Check Effect ---
    useEffect(() => {
        if (!isClient || isLoadingAuth) {
            return;
        }

        if (!isAuthenticated) {
            console.log("Checkout Effect: User not authenticated, redirecting to login.");
            router.replace(`${LOGIN_PATH}?next=/checkout`);
            return;
        }

        if (items.length === 0 && !isLoading) {
            console.log("Checkout Effect: Cart is empty and not processing order, redirecting to cart page.");
            router.replace('/cart');
            return;
        }
    }, [
        isClient, isLoadingAuth, isAuthenticated, items, router, isLoading
    ]);

    // --- Helper function to build address string ---
    const buildAddressString = useMemo(() => {
        const parts = [street, city, province, postalCode, country].filter(Boolean);
        return parts.join(', ');
    }, [street, city, province, postalCode, country]);

    // --- Callbacks ---
    const handlePlaceOrder = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);

        // --- Frontend Validation ---
        if (!fullName.trim()) {
            setError('Full name is required.');
            return;
        }
        if (!street.trim()) {
            setError('Street address is required.');
            return;
        }
        if (!city.trim()) {
            setError('City is required.');
            return;
        }
        if (!province.trim()) {
            setError('Province/State is required.');
            return;
        }
        if (!country.trim()) {
            setError('Country is required.');
            return;
        }
        if (!postalCode.trim()) {
            setError('Postal code is required.');
            return;
        }
        if (!phoneNumber || phoneNumber.length !== 12) {
            setError('A valid 8-digit phone number is required.');
            return;
        }
        
        if (items.length === 0) {
            setError('Your cart is empty.');
            router.push('/cart');
            return;
        }

        if (hasStockIssue) {
            const stockErrorItem = items.find(item => item.quantity > item.product.stock);
            const errorMsg = stockErrorItem
                ? `Insufficient stock for "${stockErrorItem.product.title}". Available: ${stockErrorItem.product.stock}. Please adjust quantity in your cart.`
                : 'One or more items in your cart have stock issues. Please review your cart.';
            console.warn("Frontend stock check failed before API call:", errorMsg);
            setError(errorMsg);
            return;
        }

        setIsLoading(true);

        // --- Prepare API Payload ---
        const shippingAddress = buildAddressString;
        const billingAddress = useShippingForBilling ? shippingAddress : shippingAddress;

        const orderPayload: OrderCreatePayload = {
            items: items.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
            })),
            shipping_address: shippingAddress,
            billing_address: billingAddress,
            payment_method: paymentMethod,
            phone_number: phoneNumber, 
        };

        console.log("Sending order payload:", JSON.stringify(orderPayload, null, 2));

        // --- API Call ---
        try {
            const response = await api.post<OrderCreateResponse>('/orders/create/', orderPayload);
            console.log("Order creation response:", response.data);

            if (response.status === 201 && response.data?.order_id) {
                const orderId = response.data.order_id;

                if (paymentMethod === 'STRIPE' && response.data.stripe_checkout_url) {
                    clearCart();
                    window.location.href = response.data.stripe_checkout_url;
                } else if (paymentMethod === 'COD') {
                    console.log(`COD Order ${orderId} created successfully.`);
                    clearCart();
                    router.push(`/checkout/${orderId}`);
                } else {
                    console.error("Order created, but payment initiation failed or response format unexpected:", response.data);
                    clearCart();
                    router.push(`/checkout/${orderId}`);
                }
            } else {
                console.error("Unexpected success response format (Missing order_id?):", response);
                setError('Order submitted, but failed to get confirmation details. Please contact support.');
                setIsLoading(false);
            }
        } catch (err: any) {
            console.error("Order creation failed:", err);
            console.error("Raw error response data:", JSON.stringify(err.response?.data, null, 2));

            let errorMessage = 'An unexpected error occurred while placing your order.';
            if (err.response?.data) {
                const responseData = err.response.data;
                if (responseData.detail) {
                     errorMessage = responseData.detail;
                }
                else if (responseData.phone_number && Array.isArray(responseData.phone_number) && responseData.phone_number.length > 0) {
                    errorMessage = `Phone Number: ${responseData.phone_number[0]}`;
               }
                 else if (typeof responseData === 'string') {
                    errorMessage = responseData;
                } else if (typeof responseData === 'object') {
                    const firstErrorKey = Object.keys(responseData)[0];
                    if (firstErrorKey && Array.isArray(responseData[firstErrorKey]) && responseData[firstErrorKey].length > 0) {
                        const formattedKey = firstErrorKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                        errorMessage = `${formattedKey}: ${responseData[firstErrorKey][0]}`;
                    } else {
                         errorMessage = `An error occurred: ${JSON.stringify(responseData ?? '').substring(0, 150)}`;
                    }
                }
            } else if (err.message) {
                errorMessage = err.message;
            }
            if (err.response?.status === 401 || err.response?.status === 403) {
                errorMessage = "Authentication failed. Please log in again.";
            }

            setError(errorMessage);
            setIsLoading(false);
        }
    }, [
        items, fullName, street, city, province, country, postalCode, useShippingForBilling,
        paymentMethod, router, clearCart, hasStockIssue, phoneNumber, buildAddressString
    ]);

    // --- Render Logic ---
    if (!isClient || isLoadingAuth) {
        return <GlobalLoadingSpinner />;
    }

    if (!isAuthenticated) {
         return <GlobalLoadingSpinner />;
    }

    if (items.length === 0) {
         return (
             <div className="min-h-screen bg-background flex items-center justify-center">
                 <div className="text-center">
                     <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                     <p className="text-xl text-foreground">Your cart is empty. Redirecting...</p>
                 </div>
             </div>
         );
    }

    return (
        <>
            {/* Error Messages */}
            {error && !error.toLowerCase().includes('stock') && !error.toLowerCase().includes('address') && (
                <div className="mb-6 max-w-4xl mx-auto">
                    <Alert variant="destructive">
                        <FiAlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                </div>
            )}
            
            {error && error.toLowerCase().includes('stock') && (
                <div className="mb-6 max-w-4xl mx-auto">
                    <Alert>
                        <FiAlertCircle className="h-4 w-4" />
                        <AlertDescription>
                            {error}{' '}
                            <Link href="/cart" className="font-medium underline hover:text-foreground">
                                Update Cart
                            </Link>
                        </AlertDescription>
                    </Alert>
                </div>
            )}

            <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
               
            <CheckoutForm 
                formState={{ 
                fullName, 
                street, 
                city, 
                province, 
                country, 
                postalCode, 
                phoneNumber: phoneNumber ?? '',
                useShippingForBilling,
                paymentMethod
                }}
                setFormState={{
                setFullName,
                setStreet,
                setCity,
                setProvince,
                setCountry,
                setPostalCode,
                setPhoneNumber,
                setUseShippingForBilling,
                setPaymentMethod
                }}
                isLoading={isLoading}
            />

                {/* Order Summary Sidebar */}
                <OrderSummary
                    items={items}
                    totalPrice={totalPrice}
                    formatCurrency={formatCurrency}
                    hasStockIssue={hasStockIssue}
                    isLoading={isLoading}
                    paymentMethod={paymentMethod}
                    error={error}
                />
            </form>
        </>
    );
}