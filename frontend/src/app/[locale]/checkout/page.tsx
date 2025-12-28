

// src/app/checkout/page.tsx
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import useCartStore from '@/hooks/use-cart-store';
import { useUser } from '@/components/providers/client-user-provider';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency as formatCurrencyUtil } from '@/utils/currency';
import api from '@/utils/axios';
import { FiAlertCircle, FiArrowLeft } from 'react-icons/fi';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { PaymentMethod } from '@/types';
import type { OrderCreatePayload, OrderCreateResponse } from '@/types/';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import OrderSummary from './order-summary';
import CheckoutForm from './checkout-form';


// --- Constants ---
const LOGIN_PATH = '/sign-in';

// --- Component ---
export default function CheckoutPage() {
    // --- Hooks ---
    const { items, clearCart } = useCartStore();
    const { isAuthenticated, isLoading: isLoadingAuth } = useUser();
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
    const [country, setCountry] = useState('Tunisia'); // ✅ DEFAULT TO TUNISIA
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

    // ✅ PRE-FLIGHT STOCK CHECK
    useEffect(() => {
        if (!isClient || items.length === 0) return;
        
        const stockIssues = items.filter(item => item.quantity > item.product.stock);
        if (stockIssues.length > 0) {
            const errorMessages = stockIssues.map(item => 
                `"${item.product.title}": Available ${item.product.stock}, Requested ${item.quantity}`
            );
            const errorMsg = `Stock issues detected on page load:\n${errorMessages.join('\n')}\n\nPlease update your cart before proceeding.`;
            setError(errorMsg);
        }
    }, [isClient, items]);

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
        // ✅ IMPROVED PHONE VALIDATION - Strip non-digits first
        const phoneDigits = phoneNumber?.replace(/\D/g, '') || '';
        if (!phoneDigits || phoneDigits.length < 8) {
            setError('A valid phone number with at least 8 digits is required.');
            return;
        }
        
        if (items.length === 0) {
            setError('Your cart is empty.');
            router.push('/cart');
            return;
        }

        if (hasStockIssue) {
            const stockErrorItems = items.filter(item => item.quantity > item.product.stock);
            const errorMessages = stockErrorItems.map(item => 
                `"${item.product.title}": Available ${item.product.stock}, Requested ${item.quantity}`
            );
            const errorMsg = `Stock issues found:\n${errorMessages.join('\n')}\n\nPlease update your cart quantities.`;
            console.warn("Frontend stock check failed before API call:", errorMsg);
            setError(errorMsg);
            return;
        }

        setIsLoading(true);

        // --- Prepare API Payload ---
        const shippingAddress = buildAddressString;
        const billingAddress = useShippingForBilling ? shippingAddress : shippingAddress; // For now, same as shipping

        const orderPayload: OrderCreatePayload = {
            items: items.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
            })),
            shipping_address: shippingAddress,
            billing_address: billingAddress,
            payment_method: paymentMethod,
            phone_number: phoneNumber || '', // ✅ FIX: Ensure string type 
        };

        console.log("Sending order payload:", JSON.stringify(orderPayload, null, 2));

        // --- API Call ---
        try {
            const response = await api.post<OrderCreateResponse>('/orders/create/', orderPayload);
            console.log("Order creation response:", response.data);

            if (response.status === 201 && response.data?.order_id) {
                const orderId = response.data.order_id;

                // ✅ ONLY CLEAR CART AFTER SUCCESSFUL API RESPONSE
                clearCart();

                if (paymentMethod === 'STRIPE' && response.data.stripe_checkout_url) {
                    window.location.href = response.data.stripe_checkout_url;
                } else if (paymentMethod === 'COD') {
                    console.log(`COD Order ${orderId} created successfully.`);
                    router.push(`/checkout/${orderId}`);
                } else {
                    console.error("Order created, but payment initiation failed or response format unexpected:", response.data);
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
                
                // ✅ BETTER STOCK ERROR HANDLING
                if (responseData.detail && responseData.detail.includes('Insufficient stock')) {
                    errorMessage = `${responseData.detail}\n\nPlease update your cart and try again.`;
                }
                else if (responseData.detail) {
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
        <div className="min-h-screen bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <Link 
                                href="/cart" 
                                className="flex items-center text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <FiArrowLeft className="h-5 w-5 mr-2" />
                                Back to Cart
                            </Link>
                        </div>
                        <h1 className="text-3xl font-bold text-foreground">Checkout</h1>
                        <div className="w-24"></div>
                    </div>
                </div>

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
                        <Alert variant="destructive">
                            <FiAlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                <div className="space-y-2">
                                    <div className="font-semibold">Stock Issue Detected:</div>
                                    <div className="whitespace-pre-line text-sm">{error}</div>
                                    <Link href="/cart" className="inline-flex items-center font-medium text-primary hover:text-primary/80 underline">
                                        Update Cart →
                                    </Link>
                                </div>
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
            </div>

            {/* Global Styles */}
            {/* <style jsx global>{`
                .PhoneInputInput {
                    width: 100%;
                    padding: 0.75rem 1rem;
                    border: 1px solid hsl(var(--border));
                    border-radius: 0.5rem;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                    height: auto;
                    line-height: inherit;
                    font-size: 0.875rem;
                    transition: all 0.2s;
                    background-color: hsl(var(--background));
                    color: hsl(var(--foreground));
                }
                .PhoneInputInput:focus {
                    outline: 2px solid transparent;
                    outline-offset: 2px;
                    border-color: hsl(var(--primary));
                    box-shadow: 0 0 0 3px hsl(var(--primary) / 0.1);
                }
                .PhoneInputInput:disabled {
                    background-color: hsl(var(--muted));
                    cursor: not-allowed;
                }
            `}</style> */}
        </div>
    );
}