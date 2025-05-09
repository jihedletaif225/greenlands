
// src/app/checkout/page.tsx
'use client';

import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css'; // Import default styles
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext'; // Ensure this path is correct
import { useAuth } from '@/contexts/AuthContext'; // Assuming you have an AuthContext
import api from '@/utils/axios'; // Your configured axios instance
import { FiShoppingCart, FiCreditCard, FiLoader, FiAlertCircle, FiArrowLeft, FiPhone } from 'react-icons/fi';
import {
    ProductImage,
    PaymentMethod,
} from '@/types/api';


import type { CreateOrderPayload, OrderCreateResponse } from '@/types/api'; // Use CreateOrderPayload
 
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

// --- Constants ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';
const LOGIN_PATH = '/login';

// --- Helper Functions ---
const formatCurrency = (amount: number | string): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numericAmount)) return 'N/A';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numericAmount);
};

const getImageUrl = (images: ProductImage[] | undefined): string => {
    const validImage = images?.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

// --- Component ---
export default function CheckoutPage() {
    // --- Hooks ---
    const { cartItems, getCartTotal, clearCart, isLoading: isCartLoading } = useCart(); // Added isCartLoading
    const { user, isAuthenticated, isLoading: isLoadingAuth } = useAuth();
    const router = useRouter();

    // --- Memoized Values ---
    const totalPrice = useMemo(() => getCartTotal(), [cartItems, getCartTotal]);
    // Check if any item's quantity exceeds available stock (based on frontend data)
    const hasStockIssue = useMemo(() => {
        return cartItems.some(item => item.quantity > item.product.stock);
    }, [cartItems]);

    // --- State ---
    const [shippingAddress, setShippingAddress] = useState('');
    const [billingAddress, setBillingAddress] = useState('');
    const [useShippingForBilling, setUseShippingForBilling] = useState(true);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('STRIPE');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isLoading, setIsLoading] = useState(false); // Loading state for placing order
    const [error, setError] = useState<string | null>(null);
    const [isClient, setIsClient] = useState(false);

    // --- Effects ---
    useEffect(() => {
        setIsClient(true);
    }, []);


    // --- Authentication & Cart Check Effect ---
    useEffect(() => {
        // Wait for client, auth context, and cart context to be ready
        if (!isClient || isLoadingAuth || isCartLoading) {
            return; // Wait if contexts are loading
        }

        // --- Authentication Check ---
        // Moved this check earlier for clarity
        if (!isAuthenticated) {
            console.log("Checkout Effect: User not authenticated, redirecting to login.");
            router.replace(`${LOGIN_PATH}?next=/checkout`);
            return; // Stop if not authenticated
        }

        // --- Cart Check ---
        // Redirect to cart ONLY if cart is empty AND we are NOT currently processing an order
        if (cartItems.length === 0 && !isLoading) { // <<< CRITICAL CHECK: !isLoading
            console.log("Checkout Effect: Cart is empty and not processing order, redirecting to cart page.");
            router.replace('/cart');
            return; // Stop if cart is empty and not loading order
        }

        // If authenticated and cart is not empty (or order is processing), do nothing here.

    }, [
        isClient, isLoadingAuth, isCartLoading, isAuthenticated, cartItems, router,
        isLoading // <<< CRITICAL DEPENDENCY: isLoading must be included
    ]);

    // --- Callbacks ---
    const handlePlaceOrder = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null); // Clear previous errors

        // --- Frontend Validation ---
        if (!shippingAddress.trim()) {
            setError('Shipping address is required.');
            return;
        }
        const finalBillingAddress = useShippingForBilling ? shippingAddress : billingAddress;
        if (!finalBillingAddress.trim()) {
            setError('Billing address is required.');
            return;
        }
        const trimmedPhoneNumber = phoneNumber ? phoneNumber.trim() : ''; // Handle potential undefined value from library
        if (!trimmedPhoneNumber) {
            setError('Phone number is required.');
            return;
        }
        // Use the library's validator
        if (!isValidPhoneNumber(trimmedPhoneNumber)) {
            setError('Please enter a valid phone number for the selected country.');
            return;
        }
        
        if (cartItems.length === 0) {
            setError('Your cart is empty.');
            router.push('/cart'); // Redirect just in case
            return;
        }

        // --- Frontend Stock Check (Crucial UX Improvement) ---
        // Re-check just before submitting, using the memoized value
        if (hasStockIssue) {
            const stockErrorItem = cartItems.find(item => item.quantity > item.product.stock);
            const errorMsg = stockErrorItem
                ? `Insufficient stock for "${stockErrorItem.product.title}". Available: ${stockErrorItem.product.stock}. Please adjust quantity in your cart.`
                : 'One or more items in your cart have stock issues. Please review your cart.';
            console.warn("Frontend stock check failed before API call:", errorMsg);
            setError(errorMsg); // Set the specific stock error message
            return; // Stop before API call
        }
        // --- End Stock Check ---

        setIsLoading(true);

        // --- Prepare API Payload ---
        const orderPayload: CreateOrderPayload = { // Use CreateOrderPayload
            items: cartItems.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
            })),
            shipping_address: shippingAddress.trim(),
            billing_address: finalBillingAddress.trim(),
            payment_method: paymentMethod,
            phone_number: phoneNumber.trim(), 

        };

        console.log("Sending order payload:", JSON.stringify(orderPayload, null, 2)); // Log clearly

        // --- API Call ---
        try {
            const response = await api.post<OrderCreateResponse>('/orders/create/', orderPayload);
            console.log("Order creation response:", response.data);

            // --- Handle Success ---
            if (response.status === 201 && response.data?.order_id) {
                const orderId = response.data.order_id;
                clearCart(); // Clear cart ONLY after successful order creation

                // --- Payment Method Specific Redirection ---
                if (paymentMethod === 'STRIPE' && response.data.stripe_checkout_url) {
                    // Redirect browser to Stripe's hosted checkout page
                    window.location.href = response.data.stripe_checkout_url;
                    // No need to set isLoading false here, page will navigate away
                } else if (paymentMethod === 'COD') {
                    // Redirect to an internal order confirmation page for COD orders
                    console.log(`COD Order ${orderId} created successfully.`);
                    router.push(`/order-confirmation?orderId=${orderId}`);
                } else {
                    // Handle unexpected success (e.g., Stripe chosen but no URL returned by backend)
                    console.error("Order created, but payment initiation failed or response format unexpected:", response.data);
                    // Redirect to confirmation page but indicate a potential issue
                    router.push(`/order-confirmation?orderId=${orderId}&payment_issue=true`);
                }
            } else {
                // Handle cases where API call succeeded (2xx) but didn't return expected data
                console.error("Unexpected success response format (Missing order_id?):", response);
                setError('Order submitted, but failed to get confirmation details. Please contact support.');
                setIsLoading(false); // Allow user interaction
            }
        } catch (err: any) {
            // --- Handle Errors (4xx, 5xx) ---
            console.error("Order creation failed:", err);
            // Log the raw response data for detailed debugging
            console.error("Raw error response data:", JSON.stringify(err.response?.data, null, 2));

            let errorMessage = 'An unexpected error occurred while placing your order.';
            if (err.response?.data) {
                const responseData = err.response.data;
                // Prioritize 'detail' key for specific backend messages (like stock errors)
                if (responseData.detail) {
                     errorMessage = responseData.detail;
                }
                else if (responseData.phone_number && Array.isArray(responseData.phone_number) && responseData.phone_number.length > 0) {
                    errorMessage = `Phone Number: ${responseData.phone_number[0]}`;
               // --- END ADDED ---
               }
                 else if (typeof responseData === 'string') {
                    errorMessage = responseData;
                } else if (typeof responseData === 'object') {
                    // Handle DRF validation errors (field names as keys)
                    const firstErrorKey = Object.keys(responseData)[0];
                    if (firstErrorKey && Array.isArray(responseData[firstErrorKey]) && responseData[firstErrorKey].length > 0) {
                        // Format like "Field Name: Error message"
                        const formattedKey = firstErrorKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                        errorMessage = `${formattedKey}: ${responseData[firstErrorKey][0]}`;
                    } else {
                         // Fallback for unexpected object format
                         errorMessage = `An error occurred: ${JSON.stringify(responseData).substring(0, 150)}`;
                    }
                }
            } else if (err.message) {
                errorMessage = err.message;
            }
            // Specific message for 401/403
            if (err.response?.status === 401 || err.response?.status === 403) {
                errorMessage = "Authentication failed. Please log in again.";
                // Optionally force redirect to login again
                // router.replace(`${LOGIN_PATH}?next=/checkout`);
            }

            setError(errorMessage);
            setIsLoading(false); // Re-enable form submission after error
        }
    }, [
        cartItems, shippingAddress, billingAddress, useShippingForBilling,
        paymentMethod, router, clearCart, hasStockIssue,phoneNumber // Added hasStockIssue dependency
        // Keep isAuthenticated if any logic *inside* the callback might depend on it later
        // isAuthenticated
    ]);

    // --- Render Logic ---

    // 1. Initial Client Load / Auth Loading / Cart Loading
    if (!isClient || isLoadingAuth || isCartLoading) {
        return <GlobalLoadingSpinner />;
    }

    // 2. If Auth check failed (handled by effect redirect, but prevents flicker)
    if (!isAuthenticated) {
         return <GlobalLoadingSpinner />; // Or a message "Redirecting to login..."
    }

    // 3. If Cart check failed (handled by effect redirect, but prevents flicker)
    if (cartItems.length === 0) {
         return (
             <div className="container mx-auto px-4 py-12 text-center bg-gray-50 min-h-screen">
                 <p className="text-xl text-gray-700 mb-6">Your cart is empty. Redirecting...</p>
                 <FiLoader className="animate-spin mx-auto h-10 w-10 text-indigo-600" />
             </div>
         );
    }

    // 4. Main Checkout Form Render
    return (
        <div className="bg-gray-50 min-h-screen py-8 md:py-12">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-2xl md:text-3xl font-semibold text-gray-800 mb-6 md:mb-8 text-center">Checkout</h1>

                {/* --- IMPROVED ERROR DISPLAY AREA --- */}
                {/* Display general error messages (not stock or address specific) */}
                 {error && !error.toLowerCase().includes('stock') && !error.toLowerCase().includes('address') && (
                    <div className="mb-6 max-w-3xl mx-auto p-4 bg-red-50 border border-red-300 rounded-md text-sm text-red-700 flex items-start" role="alert">
                        <FiAlertCircle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{error}</span>
                    </div>
                )}
                 {/* Display stock-specific error prominently */}
                 {error && error.toLowerCase().includes('stock') && (
                    <div className="mb-6 max-w-3xl mx-auto p-4 bg-yellow-50 border border-yellow-300 rounded-md text-sm text-yellow-800 flex items-start" role="alert">
                        <FiAlertCircle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {error} {' '}
                            <Link href="/cart" className="font-medium underline hover:text-yellow-900">
                                Update Cart
                            </Link>
                        </span>
                    </div>
                )}
                {/* --- END IMPROVED ERROR DISPLAY AREA --- */}

                <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    {/* --- Column 1 & 2: Shipping, Billing, Payment --- */}
                    <div className="lg:col-span-2 bg-white rounded-lg shadow p-6 space-y-6">
                        {/* Shipping Address */}
                        <fieldset>
                             <legend className="text-xl font-medium text-gray-900 border-b pb-3 mb-4">Shipping Information</legend>
                            <div>
                                <label htmlFor="shippingAddress" className="block text-sm font-medium text-gray-700 mb-1">
                                    Shipping Address <span className="text-red-600">*</span>
                                </label>
                                <textarea
                                    id="shippingAddress"
                                    name="shippingAddress"
                                    rows={4}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    placeholder="123 Main St, Anytown, USA 12345"
                                    value={shippingAddress}
                                    onChange={(e) => setShippingAddress(e.target.value)}
                                    required
                                    disabled={isLoading}
                                    // Link error message to input for accessibility
                                    aria-describedby={error?.toLowerCase().includes('shipping address') ? 'shipping-error' : undefined}
                                    aria-invalid={error?.toLowerCase().includes('shipping address') ? 'true' : 'false'}
                                />
                                {/* Display address-specific error */}
                                {error?.toLowerCase().includes('shipping address') && (
                                    <p id="shipping-error" className="mt-1 text-xs text-red-600">{error}</p>
                                )}
                            </div>
                            {/* --- ADDED: Phone Number Input --- */}
                            // Inside the form:
<div className="mt-4">
    <label htmlFor="phoneNumberInput" className="block text-sm font-medium text-gray-700 mb-1">
        Phone Number <span className="text-red-600">*</span>
    </label>
    <PhoneInput
        id="phoneNumberInput" // Add id for label association
        placeholder="Enter phone number"
        value={phoneNumber} // Keep using your phoneNumber state
        onChange={(value) => setPhoneNumber(value || '')} // Handle potential undefined value
        international // Use international format with country select
        countryCallingCodeEditable={false} // Usually better to not let users edit the code directly
        defaultCountry="US" // Set a default country (e.g., 'US', 'GB', 'PK')
        className="phone-input-container" // Add custom class for styling wrapper if needed
        // inputClassName="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100 disabled:cursor-not-allowed" // Style the actual input element
        disabled={isLoading}
        aria-describedby={error?.toLowerCase().includes('phone number') ? 'phone-error-msg' : undefined}
        aria-invalid={error?.toLowerCase().includes('phone number') ? 'true' : 'false'}
    />
     {/* Display phone-specific error directly below the input */}
     {error?.toLowerCase().includes('phone number') && (
        <p id="phone-error-msg" className="mt-1 text-xs text-red-600">{error}</p>
    )}
    <p className="mt-1 text-xs text-gray-500">Needed for delivery confirmation.</p>
</div>

{/* Add some basic styling if needed */}


                            {/* --- END ADDED --- */}

                        </fieldset>

                        {/* Billing Address */}
                        <fieldset className="mt-6">
                             <legend className="text-xl font-medium text-gray-900 border-b pb-3 mb-4">Billing Information</legend>
                            <div className="relative flex items-start mb-4">
                                {/* ... checkbox ... */}
                                <div className="flex items-center h-5">
                                    <input
                                        id="useShippingForBilling"
                                        name="useShippingForBilling"
                                        type="checkbox"
                                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded disabled:opacity-50"
                                        checked={useShippingForBilling}
                                        onChange={(e) => setUseShippingForBilling(e.target.checked)}
                                        disabled={isLoading}
                                    />
                                </div>
                                <div className="ml-3 text-sm">
                                    <label htmlFor="useShippingForBilling" className="font-medium text-gray-700">
                                        Billing address is the same as shipping address
                                    </label>
                                </div>
                            </div>

                            {!useShippingForBilling && (
                                <div>
                                    <label htmlFor="billingAddress" className="block text-sm font-medium text-gray-700 mb-1">
                                        Billing Address <span className="text-red-600">*</span>
                                    </label>
                                    <textarea
                                        id="billingAddress"
                                        name="billingAddress"
                                        rows={4}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                                        placeholder="123 Billing St, Anytown, USA 12345"
                                        value={billingAddress}
                                        onChange={(e) => setBillingAddress(e.target.value)}
                                        required={!useShippingForBilling}
                                        disabled={isLoading}
                                        // Link error message to input for accessibility
                                        aria-describedby={error?.toLowerCase().includes('billing address') ? 'billing-error' : undefined}
                                        aria-invalid={error?.toLowerCase().includes('billing address') ? 'true' : 'false'}
                                    />
                                     {/* Display address-specific error */}
                                     {error?.toLowerCase().includes('billing address') && (
                                        <p id="billing-error" className="mt-1 text-xs text-red-600">{error}</p>
                                    )}
                                </div>
                            )}
                        </fieldset>

                        {/* Payment Method */}
                        <fieldset className="mt-6">
                            <legend className="text-xl font-medium text-gray-900 border-b pb-3 mb-4">Payment Method</legend>
                            <div className="mt-4 space-y-4">
                                {/* Stripe Option */}
                                <div className={`flex items-center p-4 border rounded-md cursor-pointer transition-colors duration-150 ${paymentMethod === 'STRIPE' ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-300 hover:bg-gray-50'}`} onClick={() => !isLoading && setPaymentMethod('STRIPE')}>
                                     <input
                                        id="stripe"
                                        name="paymentMethod"
                                        type="radio"
                                        value="STRIPE"
                                        checked={paymentMethod === 'STRIPE'}
                                        onChange={() => setPaymentMethod('STRIPE')}
                                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                                        disabled={isLoading}
                                    />
                                    <label htmlFor="stripe" className={`ml-3 block text-sm font-medium cursor-pointer ${paymentMethod === 'STRIPE' ? 'text-indigo-800' : 'text-gray-700'}`}>
                                        <FiCreditCard className="inline mr-2 h-5 w-5" /> Pay securely with Credit Card (via Stripe)
                                    </label>
                                </div>

                                {/* Cash on Delivery Option */}
                                <div className={`flex items-center p-4 border rounded-md cursor-pointer transition-colors duration-150 ${paymentMethod === 'COD' ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-300 hover:bg-gray-50'}`} onClick={() => !isLoading && setPaymentMethod('COD')}>
                                     <input
                                        id="cod"
                                        name="paymentMethod"
                                        type="radio"
                                        value="COD"
                                        checked={paymentMethod === 'COD'}
                                        onChange={() => setPaymentMethod('COD')}
                                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                                        disabled={isLoading}
                                    />
                                    <label htmlFor="cod" className={`ml-3 block text-sm font-medium cursor-pointer ${paymentMethod === 'COD' ? 'text-indigo-800' : 'text-gray-700'}`}>
                                        <FiShoppingCart className="inline mr-2 h-5 w-5" /> Cash on Delivery
                                    </label>
                                </div>
                            </div>
                        </fieldset>
                    </div>

                    {/* --- Column 3: Order Summary --- */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-lg shadow p-6 sticky top-8">
                             <h2 className="text-xl font-medium text-gray-900 border-b pb-3 mb-4">Order Summary</h2>
                            {/* Scrollable item list */}
                            <div className="space-y-4 mb-4 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                                {cartItems.map(({ product, quantity }) => {
                                    // --- IMPROVED: Highlight stock issues in summary ---
                                    const itemHasStockIssue = quantity > product.stock;
                                    return (
                                        <div key={product.id} className={`flex justify-between items-center text-sm ${itemHasStockIssue ? 'p-2 bg-yellow-50 rounded' : ''}`}>
                                            <div className="flex items-center space-x-3 min-w-0">
                                                <div className="flex-shrink-0 w-12 h-12 relative rounded border border-gray-200 overflow-hidden bg-gray-50">
                                                    <Image
                                                        src={getImageUrl(product.images)}
                                                        alt={product.title}
                                                        fill sizes="48px" className="object-contain p-1"
                                                        onError={(e) => { e.currentTarget.src = PLACEHOLDER_IMAGE_PATH; }}
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-gray-700 font-medium truncate ${itemHasStockIssue ? 'text-yellow-900' : ''}`}>{product.title}</p>
                                                    <p className="text-gray-500">Qty: {quantity}</p>
                                                    {/* Show stock status clearly */}
                                                    <p className={`text-xs font-semibold ${itemHasStockIssue ? 'text-red-600' : 'text-gray-500'}`}>
                                                        {itemHasStockIssue ? `(Only ${product.stock} in stock)` : `(Stock: ${product.stock})`}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="font-medium text-gray-800 whitespace-nowrap pl-2">
                                                {formatCurrency(parseFloat(product.price) * quantity)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                            {/* Totals Section */}
                            <div className="border-t pt-4 space-y-2">
                                 <div className="flex justify-between text-base text-gray-600">
                                    <span>Subtotal</span>
                                    <span>{formatCurrency(totalPrice)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>Shipping</span>
                                    <span className="italic">Calculated later</span>
                                </div>
                                <div className="flex justify-between text-sm text-gray-500">
                                    <span>Taxes</span>
                                    <span className="italic">Calculated later</span>
                                </div>
                                <div className="flex justify-between text-lg font-semibold text-gray-900 pt-2 mt-2 border-t">
                                    <span>Order Total</span>
                                    <span>{formatCurrency(totalPrice)}</span>
                                </div>
                            </div>

                            {/* Action Button */}
                            <div className="mt-6">
                                <button
                                    type="submit"
                                    // --- IMPROVED: Disable button if loading OR cart empty OR frontend detects stock issue OR a stock error is displayed ---
                                    disabled={
                                        isLoading ||
                                        cartItems.length === 0 ||
                                        hasStockIssue || // Disable based on frontend data check
                                        (!!error && error.toLowerCase().includes('stock')) // Disable if backend reported stock error
                                    }
                                    className="w-full flex justify-center items-center px-6 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition duration-150 ease-in-out"
                                >
                                    {isLoading ? (
                                        <> <FiLoader className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" /> Processing... </>
                                    ) : (
                                        paymentMethod === 'STRIPE' ? 'Place Order & Proceed to Payment' : 'Place Order (Cash on Delivery)'
                                    )}
                                </button>
                                {/* Display reason if disabled due to stock */}
                                {hasStockIssue && !isLoading && (
                                    <p className="mt-2 text-xs text-center text-red-600">Cannot proceed due to stock issues.</p>
                                )}
                            </div>
                            {/* Return to Cart Link */}
                            <div className="mt-4 text-center">
                                <Link href="/cart" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                                    Return to Cart
                                </Link>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
            <style jsx global>{`
                .PhoneInputInput {
                     width: 100%;
                     padding-left: 0.75rem;
                     padding-right: 0.75rem;
                     padding-top: 0.5rem;
                     padding-bottom: 0.5rem;
                     border-width: 1px;
                     border-color: #D1D5DB; /* gray-300 */
                     border-radius: 0.375rem; /* rounded-md */
                     box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); /* shadow-sm */
                     /* Ensure it doesn't inherit weird heights */
                     height: auto;
                     line-height: inherit;
                }
                .PhoneInputInput:focus {
                     outline: 2px solid transparent;
                     outline-offset: 2px;
                     border-color: #4F46E5; /* indigo-500 */
                     --tw-ring-color: #6366F1; /* ring-indigo-500 */
                     --tw-ring-offset-shadow: var(--tw-ring-offset-width, 0px) 0 0 0 var(--tw-ring-offset-color, #fff), var(--tw-ring-shadow, 0 0 #0000);
                     --tw-ring-shadow: 0 0 0 calc(1px + var(--tw-ring-offset-width, 0px)) var(--tw-ring-color);
                     box-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000);
                }
                .PhoneInputCountrySelect {
                    /* Optional: Style the country dropdown */
                }
                /* Add any other global styles needed for PhoneInput here */
            `}</style>
            {/* Optional: Add custom scrollbar styles if needed */}
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 3px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #c4c4c4; border-radius: 3px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #a1a1a1; }
            `}</style>
        </div>
    );
}
