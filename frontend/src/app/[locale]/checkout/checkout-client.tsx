'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import useCartStore from '@/hooks/use-cart-store';
import { useUser } from '@/components/providers/client-user-provider';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency as formatCurrencyUtil } from '@/lib/utils';
import { clientApi } from '@/lib/api/client';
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

// validation
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckoutFormSchema } from '@/lib/validator';
import * as z from 'zod';

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';
const LOGIN_PATH = '/sign-in';

// --- Helper Functions ---
const getImageUrl = (images: ProductImage[] | undefined): string => {
    const validImage = images?.find(img => img.imageUrl);
    return validImage?.imageUrl || PLACEHOLDER_IMAGE_PATH;
};

// --- Component ---
export default function CheckoutClient() {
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
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isClient, setIsClient] = useState(false);

    const form = useForm<z.infer<typeof CheckoutFormSchema>>({
        resolver: zodResolver(CheckoutFormSchema),
        defaultValues: {
            fullName: '',
            street: '',
            city: '',
            province: '',
            country: 'Tunisia',
            postalCode: '',
            phoneNumber: '',
            useShippingForBilling: true,
            paymentMethod: 'COD',
        }
    });

    const paymentMethod = form.watch('paymentMethod') as PaymentMethod;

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

    // --- Callbacks ---
    const onSubmit = useCallback(async (data: z.infer<typeof CheckoutFormSchema>) => {
        setError(null);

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
        const parts = [data.street, data.city, data.province, data.postalCode, data.country].filter(Boolean);
        const shippingAddress = parts.join(', ');
        const billingAddress = data.useShippingForBilling ? shippingAddress : shippingAddress;

        const orderPayload: OrderCreatePayload = {
            items: items.map(item => ({
                productId: item.product.id,
                quantity: item.quantity,
            })),
            shippingAddress: shippingAddress,
            billingAddress: billingAddress,
            paymentMethod: data.paymentMethod as PaymentMethod,
            phoneNumber: data.phoneNumber,
        };

        console.log("Sending order payload:", JSON.stringify(orderPayload, null, 2));

        // --- API Call ---
        try {
            const response = await clientApi.post<OrderCreateResponse>('orders/create/', orderPayload);
            console.log("Order creation response:", response.data);

            if (response.status === 201 && response.data?.orderId) {
                const orderId = response.data.orderId;

                if (data.paymentMethod === 'STRIPE' && response.data.stripeCheckoutUrl) {
                    clearCart();
                    window.location.href = response.data.stripeCheckoutUrl;
                } else if (data.paymentMethod === 'COD') {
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
            let errorMessage = err.message || "An unexpected error occurred.";

            if (err.response?.status === 401 || err.response?.status === 403) {
                errorMessage = "Authentication failed. Please log in again.";
            }

            setError(errorMessage);
            setIsLoading(false);
        }
    }, [
        items, router, clearCart, hasStockIssue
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

            <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">

                    <CheckoutForm isLoading={isLoading} />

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
            </FormProvider>
        </>
    );
}
