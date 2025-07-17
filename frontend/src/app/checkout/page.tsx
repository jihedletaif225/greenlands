
// src/app/checkout/page.tsx
'use client';

import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import useCartStore from '@/hooks/use-cart-store';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatCurrency as formatCurrencyUtil } from '@/utils/currency';
import api from '@/utils/axios';
import { SHIPPING_CONFIG } from '@/lib/constants';
import { FiShoppingCart, FiCreditCard, FiLoader, FiAlertCircle, FiArrowLeft,FiMapPin, FiUser, FiCheck } from 'react-icons/fi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    ProductImage,
    PaymentMethod,
} from '@/types';
import type { OrderCreatePayload, OrderCreateResponse } from '@/types/';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';
const LOGIN_PATH = '/sign-in';

// --- Helper Functions ---
const getImageUrl = (images: ProductImage[] | undefined): string => {
    const validImage = images?.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

// --- Component ---
export default function CheckoutPage() {
    // --- Hooks ---
    const { items, clearCart } = useCartStore();
    const { user, isAuthenticated, isLoading: isLoadingAuth } = useAuth();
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
    const [phoneNumber, setPhoneNumber] = useState('');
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
        
        const trimmedPhoneNumber = phoneNumber ? phoneNumber.trim() : '';
        if (!trimmedPhoneNumber) {
            setError('Phone number is required.');
            return;
        }
        if (!isValidPhoneNumber(trimmedPhoneNumber)) {
            setError('Please enter a valid phone number for the selected country.');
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
        const billingAddress = useShippingForBilling ? shippingAddress : shippingAddress; // For now, same as shipping

        const orderPayload: OrderCreatePayload = {
            items: items.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
            })),
            shipping_address: shippingAddress,
            billing_address: billingAddress,
            payment_method: paymentMethod,
            phone_number: phoneNumber.trim(), 
        };

        console.log("Sending order payload:", JSON.stringify(orderPayload, null, 2));

        // --- API Call ---
        try {
            const response = await api.post<OrderCreateResponse>('/orders/create/', orderPayload);
            console.log("Order creation response:", response.data);

            if (response.status === 201 && response.data?.order_id) {
                const orderId = response.data.order_id;

                if (paymentMethod === 'STRIPE' && response.data.stripe_checkout_url) {
                    clearCart(); // Clear cart before redirect
                    window.location.href = response.data.stripe_checkout_url;
                } else if (paymentMethod === 'COD') {
                    console.log(`COD Order ${orderId} created successfully.`);
                    clearCart(); // Clear cart before redirect
                    router.push(`/checkout/${orderId}`);
                } else {
                    console.error("Order created, but payment initiation failed or response format unexpected:", response.data);
                    clearCart(); // Clear cart before redirect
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
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Shipping Information */}
                        <Card className="overflow-hidden border-border">
                            <CardHeader className="px-6 py-4 border-b border-border bg-muted">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                        <FiMapPin className="h-4 w-4 text-primary" />
                                    </div>
                                    <CardTitle className="ml-3 text-lg font-semibold text-foreground">Shipping Information</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6 space-y-6">
                                {/* Full Name */}
                                <div>
                                    <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
                                        Full Name <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="fullName"
                                        type="text"
                                        placeholder="Enter your full name"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        required
                                        disabled={isLoading}
                                        className="mt-2 bg-background border-border text-foreground"
                                    />
                                </div>

                                {/* Street Address */}
                                <div>
                                    <Label htmlFor="street" className="text-sm font-medium text-foreground">
                                        Street Address <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="street"
                                        type="text"
                                        placeholder="Enter your street address"
                                        value={street}
                                        onChange={(e) => setStreet(e.target.value)}
                                        required
                                        disabled={isLoading}
                                        className="mt-2 bg-background border-border text-foreground"
                                    />
                                </div>

                                {/* City, Province, Country Row */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <Label htmlFor="city" className="text-sm font-medium text-foreground">
                                            City <span className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="city"
                                            type="text"
                                            placeholder="Enter city"
                                            value={city}
                                            onChange={(e) => setCity(e.target.value)}
                                            required
                                            disabled={isLoading}
                                            className="mt-2 bg-background border-border text-foreground"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="province" className="text-sm font-medium text-foreground">
                                            Province/State <span className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="province"
                                            type="text"
                                            placeholder="Enter province/state"
                                            value={province}
                                            onChange={(e) => setProvince(e.target.value)}
                                            required
                                            disabled={isLoading}
                                            className="mt-2 bg-background border-border text-foreground"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="country" className="text-sm font-medium text-foreground">
                                            Country <span className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="country"
                                            type="text"
                                            placeholder="Enter country"
                                            value={country}
                                            onChange={(e) => setCountry(e.target.value)}
                                            required
                                            disabled={isLoading}
                                            className="mt-2 bg-background border-border text-foreground"
                                        />
                                    </div>
                                </div>

                                {/* Postal Code and Phone Number Row */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="postalCode" className="text-sm font-medium text-foreground">
                                            Postal Code <span className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="postalCode"
                                            type="text"
                                            placeholder="Enter postal code"
                                            value={postalCode}
                                            onChange={(e) => setPostalCode(e.target.value)}
                                            required
                                            disabled={isLoading}
                                            className="mt-2 bg-background border-border text-foreground"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="phoneNumberInput" className="text-sm font-medium text-foreground">
                                            Phone Number <span className="text-destructive">*</span>
                                        </Label>
                                        <PhoneInput
                                            id="phoneNumberInput"
                                            placeholder="Enter phone number"
                                            value={phoneNumber}
                                            onChange={(value) => setPhoneNumber(value || '')}
                                            international
                                            countryCallingCodeEditable={false}
                                            defaultCountry="TN"
                                            className="phone-input-container mt-2"
                                            disabled={isLoading}
                                        />
                                        <p className="mt-2 text-xs text-muted-foreground">Needed for delivery confirmation</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Billing Information */}
                        <Card className="overflow-hidden border-border">
                            <CardHeader className="px-6 py-4 border-b border-border bg-muted">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                        <FiUser className="h-4 w-4 text-primary" />
                                    </div>
                                    <CardTitle className="ml-3 text-lg font-semibold text-foreground">Billing Information</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="flex items-start mb-4">
                                    <input
                                        id="useShippingForBilling"
                                        name="useShippingForBilling"
                                        type="checkbox"
                                        className="h-4 w-4 text-primary focus:ring-primary border-border rounded mt-1"
                                        checked={useShippingForBilling}
                                        onChange={(e) => setUseShippingForBilling(e.target.checked)}
                                        disabled={isLoading}
                                    />
                                    <Label htmlFor="useShippingForBilling" className="ml-3 text-sm text-foreground">
                                        Billing address is the same as shipping address
                                    </Label>
                                </div>

                                {!useShippingForBilling && (
                                    <div className="space-y-4">
                                        <p className="text-sm text-muted-foreground">Billing address fields would go here if different from shipping</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Payment Method */}
                        <Card className="overflow-hidden border-border">
                            <CardHeader className="px-6 py-4 border-b border-border bg-muted">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                                        <FiCreditCard className="h-4 w-4 text-primary" />
                                    </div>
                                    <CardTitle className="ml-3 text-lg font-semibold text-foreground">Payment Method</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6">
                                <RadioGroup
                                    value={paymentMethod}
                                    onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
                                    className="space-y-4"
                                >
                                    {/* <div 
                                        className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                                            paymentMethod === 'STRIPE' 
                                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                                                : 'border-border hover:border-muted-foreground hover:bg-muted'
                                        }`}
                                        onClick={() => !isLoading && setPaymentMethod('STRIPE')}
                                    >
                                        <div className="flex items-center">
                                            <RadioGroupItem
                                                value="STRIPE"
                                                id="stripe"
                                                className="h-4 w-4 text-primary focus:ring-primary border-border"
                                                disabled={isLoading}
                                            />
                                            <Label htmlFor="stripe" className="ml-3 flex items-center cursor-pointer">
                                                <FiCreditCard className="h-5 w-5 mr-2 text-muted-foreground" />
                                                <span className="font-medium text-foreground">Pay securely with Credit Card (via Stripe)</span>
                                            </Label>
                                        </div>
                                        {paymentMethod === 'STRIPE' && (
                                            <div className="absolute top-2 right-2">
                                                <FiCheck className="h-5 w-5 text-primary" />
                                            </div>
                                        )}
                                    </div> */}

                                    <div 
                                        className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                                            paymentMethod === 'COD' 
                                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                                                : 'border-border hover:border-muted-foreground hover:bg-muted'
                                        }`}
                                        onClick={() => !isLoading && setPaymentMethod('COD')}
                                    >
                                        <div className="flex items-center">
                                            <RadioGroupItem
                                                value="COD"
                                                id="cod"
                                                className="h-4 w-4 text-primary focus:ring-primary border-border"
                                                disabled={isLoading}
                                            />
                                            <Label htmlFor="cod" className="ml-3 flex items-center cursor-pointer">
                                                <FiShoppingCart className="h-5 w-5 mr-2 text-muted-foreground" />
                                                <span className="font-medium text-foreground">Cash on Delivery</span>
                                            </Label>
                                        </div>
                                        {paymentMethod === 'COD' && (
                                            <div className="absolute top-2 right-2">
                                                <FiCheck className="h-5 w-5 text-primary" />
                                            </div>
                                        )}
                                    </div>
                                </RadioGroup>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Order Summary Sidebar */}
                    <div className="lg:col-span-1">
                        <Card className="sticky top-8 border-border">
                            <CardHeader className="px-6 py-4 border-b border-border bg-muted">
                                <CardTitle className="text-lg font-semibold text-foreground">Order Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                {/* Cart Items */}
                                <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
                                    {items.map(({ product, quantity }) => {
                                        const itemHasStockIssue = quantity > product.stock;
                                        return (
                                            <div key={product.id} className={`flex items-center space-x-3 p-3 rounded-lg ${itemHasStockIssue ? 'bg-yellow-50 border border-yellow-200' : 'bg-muted'}`}>
                                                <div className="flex-shrink-0 w-16 h-16 relative rounded-lg border border-border overflow-hidden bg-background">
                                                    <Image
                                                        src={getImageUrl(product.images)}
                                                        alt={product.title}
                                                        fill 
                                                        sizes="64px" 
                                                        className="object-contain p-1"
                                                        onError={(e) => { e.currentTarget.src = PLACEHOLDER_IMAGE_PATH; }}
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-medium text-foreground truncate ${itemHasStockIssue ? 'text-yellow-900' : ''}`}>
                                                        {product.title}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">Qty: {quantity}</p>
                                                    {itemHasStockIssue && (
                                                        <p className="text-xs font-medium text-destructive">
                                                            Only {product.stock} in stock
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold text-foreground">
                                                    {formatCurrency(product.current_price * quantity)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Totals */}
                                <div className="border-t border-border pt-4 space-y-3">
                                    <div className="flex justify-between text-sm text-muted-foreground">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(totalPrice)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm text-muted-foreground">
                                        <span>Shipping</span>
                                        <span className={totalPrice >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "text-green-600 font-medium" : "text-muted-foreground"}>
                                            {totalPrice >= SHIPPING_CONFIG.FREE_SHIPPING_MIN_PRICE ? "FREE" : "Calculated later"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm text-muted-foreground">
                                        <span>Taxes</span>
                                        <span className="text-muted-foreground">Calculated later</span>
                                    </div>
                                    <div className="flex justify-between text-lg font-bold text-foreground pt-3 border-t border-border">
                                        <span>Order Total</span>
                                        <span>{formatCurrency(totalPrice)}</span>
                                    </div>
                                </div>

                                {/* Place Order Button */}
                                <div className="mt-6">
                                    <Button
                                        type="submit"
                                        disabled={
                                            isLoading ||
                                            items.length === 0 ||
                                            hasStockIssue ||
                                            (!!error && error.toLowerCase().includes('stock'))
                                        }
                                        className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                                        size="lg"
                                    >
                                        {isLoading ? (
                                            <div className="flex items-center justify-center">
                                                <FiLoader className="animate-spin h-5 w-5 mr-2" />
                                                Processing...
                                            </div>
                                        ) : (
                                            paymentMethod === 'STRIPE' ? 'Place Order & Proceed to Payment' : 'Place Order (Cash on Delivery)'
                                        )}
                                    </Button>
                                    
                                    {hasStockIssue && !isLoading && (
                                        <p className="mt-2 text-xs text-center text-destructive">Cannot proceed due to stock issues</p>
                                    )}
                                </div>

                                {/* Return to Cart */}
                                <div className="mt-4 text-center">
                                    <Link 
                                        href="/cart" 
                                        className="text-sm text-primary hover:text-primary/80 font-medium transition-colors"
                                    >
                                        Return to Cart
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </form>
            </div>

            {/* Global Styles */}
            <style jsx global>{`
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
            `}</style>
        </div>
    );
}
