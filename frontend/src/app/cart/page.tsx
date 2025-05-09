
// src/app/cart/page.tsx
'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react'; // Added useState, useEffect, useRef
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
// Import CartItem from CartContext as it's defined there using the Product type from api.ts
import { CartItem } from '@/contexts/CartContext'; // CartItem uses Product from api.ts internally
import { ProductImage } from '@/types/api'; // ProductImage is still useful for getImageUrl
import { FiTrash2, FiMinus, FiPlus, FiShoppingCart, FiArrowLeft, FiAlertTriangle, FiRefreshCw, FiLoader } from 'react-icons/fi'; // Added FiRefreshCw, FiLoader
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import api from '@/utils/axios'; // Import your axios instance

// --- Constants & Helpers ---
const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';

const formatCurrency = (amount: number | string): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numericAmount)) return 'N/A';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(numericAmount);
};

const getImageUrl = (images: ProductImage[] | undefined | null): string => { // Allow null for images
    const validImage = images?.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

// --- Component ---
export default function CartPage() {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    getCartTotal,
    clearCart,
    isLoading: isCartLoading,
    updateItemStock // *** ADDED: Get updateItemStock from context ***
  } = useCart();
  const router = useRouter();

  // --- State ---
  const [isStockChecking, setIsStockChecking] = useState(false); // Loading state for stock check
  const [stockCheckError, setStockCheckError] = useState<string | null>(null); // Error from stock check API
  const [checkoutError, setCheckoutError] = useState<string | null>(null); // Error for checkout button validation
  const hasFetchedStock = useRef(false); // Prevent re-fetching stock unnecessarily

  // --- Memoized Calculations ---
  const totalPrice = useMemo(() => getCartTotal(), [cartItems, getCartTotal]);

  // These calculations now use potentially updated stock values after the fetch
  const hasStockIssues = useMemo(() => {
      return cartItems.some(item => item.quantity > item.product.stock && item.product.stock > 0);
  }, [cartItems]);

  const hasOutOfStockItems = useMemo(() => {
      return cartItems.some(item => item.product.stock <= 0);
  }, [cartItems]);

  // --- Effects ---

  // Effect to fetch latest stock levels when cart loads
  useEffect(() => {
    // Run only once after initial cart load and if items exist
    if (!isCartLoading && cartItems.length > 0 && !hasFetchedStock.current) {
        const fetchStockLevels = async () => {
            setIsStockChecking(true);
            setStockCheckError(null);
            hasFetchedStock.current = true; // Mark as attempted
            console.log("Cart loaded, fetching latest stock levels...");

            const productIds = cartItems.map(item => item.product.id);

            try {
                const response = await api.post<{ stock_levels: { [key: string]: number } }>(
                    '/products/stock-check/', // Your new backend endpoint
                    { product_ids: productIds }
                );

                const stockLevels = response.data.stock_levels;
                console.log("Received stock levels:", stockLevels);

                let stockUpdated = false;
                // Update stock in context if it differs from current state
                cartItems.forEach(item => {
                    const fetchedStock = stockLevels[item.product.id.toString()];
                    if (fetchedStock !== undefined && fetchedStock !== item.product.stock) {
                        console.log(`Updating stock for ${item.product.title} (ID: ${item.product.id}) from ${item.product.stock} to ${fetchedStock}`);
                        updateItemStock(item.product.id, fetchedStock); // Call context function
                        stockUpdated = true;
                    }
                });
                if (!stockUpdated) {
                    console.log("No stock level changes detected.");
                }

            } catch (error: any) {
                console.error("Failed to fetch stock levels:", error);
                setStockCheckError("Could not verify current stock levels. Please try again later.");
                // Keep hasFetchedStock.current = true to avoid retrying automatically
            } finally {
                setIsStockChecking(false);
            }
        };

        fetchStockLevels();
    }
    // Dependency: Run when cart finishes loading or number of items changes
  }, [isCartLoading, cartItems, updateItemStock]); // Include updateItemStock

  // --- Handlers ---
  const handleQuantityChange = (productId: number, change: number) => {
    const item = cartItems.find(i => i.product.id === productId);
    if (item) {
      const newQuantity = item.quantity + change;
      // Context should handle clamping: 1 <= newQuantity <= item.product.stock
      updateQuantity(productId, newQuantity);
    }
  };

  // --- IMPROVED: handleCheckout uses state for errors ---
  const handleCheckout = () => {
    setCheckoutError(null); // Clear previous error

    // Re-evaluate stock issues based on potentially updated stock
    const currentStockErrorItem = cartItems.find(item => item.quantity > item.product.stock && item.product.stock > 0);
    const currentOutOfStockItem = cartItems.find(item => item.product.stock <= 0);

    if (currentOutOfStockItem) {
        setCheckoutError(`Error: "${currentOutOfStockItem.product.title}" is out of stock. Please remove it.`);
        return;
    }
    if (currentStockErrorItem) {
        setCheckoutError(`Error: Quantity for "${currentStockErrorItem.product.title}" (${currentStockErrorItem.quantity}) exceeds available stock (${currentStockErrorItem.product.stock}). Please update.`);
        return;
    }
    // Also check if the stock check API failed
    if (stockCheckError) {
        setCheckoutError("Cannot proceed until stock levels are verified. " + stockCheckError);
        return;
    }

    router.push('/checkout');
  };
  // --- END IMPROVEMENT ---

  // Manual refresh stock button handler (Optional but good UX)
  const handleManualStockRefresh = () => {
      hasFetchedStock.current = false; // Allow refetch
      // Trigger the useEffect again by slightly changing a dependency if needed,
      // or directly call a refetch function if extracted.
      // For simplicity, we reset the flag and rely on the effect logic.
      // A more direct way would be to extract fetchStockLevels and call it here.
      // Let's simulate a reload effect for now:
      window.location.reload(); // Simple way, but loses component state. Better to extract fetchStockLevels.
      // TODO: Extract fetchStockLevels into its own useCallback and call it here.
  };


  // --- Render Logic ---

  // Handle initial loading state from context hydration
  if (isCartLoading && !cartItems.length) { // Show spinner only if cart is truly empty initially
      return <GlobalLoadingSpinner />;
  }

  // --- Empty Cart State ---
  if (!isCartLoading && cartItems.length === 0) {
    // ... (Empty cart JSX remains the same) ...
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-white rounded-lg shadow-md p-8 md:p-12 max-w-md mx-auto">
            <FiShoppingCart className="mx-auto h-16 w-16 text-gray-400 mb-6" />
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Your Cart is Empty</h2>
            <p className="text-gray-600 mb-8">Looks like you haven't added anything to your cart yet.</p>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"
            >
              <FiArrowLeft className="mr-2 -ml-1 h-5 w-5" />
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- Cart with Items ---
  return (
    <div className="bg-gray-50 min-h-screen py-8 md:py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Title */}
        <h1 className="text-2xl md:text-3xl font-semibold text-gray-800 mb-6 md:mb-8 flex items-center">
          <FiShoppingCart className="mr-3 h-7 w-7 text-indigo-600" /> Your Shopping Cart
        </h1>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

          {/* Cart Items List (Left Column) */}
          <section aria-labelledby="cart-items-heading" className="lg:col-span-2 bg-white rounded-lg shadow-md overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center p-4 sm:p-6 border-b border-gray-200">
               <h2 id="cart-items-heading" className="text-lg font-medium text-gray-800">
                 Items ({cartItems.length})
               </h2>
               {/* Optional: Manual Stock Refresh Button */}
               {/* <button
                    onClick={handleManualStockRefresh}
                    disabled={isStockChecking}
                    className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center transition duration-150 ease-in-out disabled:opacity-50 disabled:cursor-wait"
                    aria-label="Refresh stock levels"
                >
                    {isStockChecking ? <FiLoader className="animate-spin mr-1 h-4 w-4" /> : <FiRefreshCw className="mr-1 h-4 w-4" />}
                    {isStockChecking ? 'Checking...' : 'Refresh Stock'}
                </button> */}
               <button
                  onClick={clearCart}
                  className="text-sm text-red-600 hover:text-red-800 font-medium flex items-center transition duration-150 ease-in-out"
                  aria-label="Clear all items from cart"
               >
                  <FiTrash2 className="mr-1 h-4 w-4" /> Clear Cart
               </button>
            </div>

            {/* Stock Warnings Area */}
            <div className="p-4 sm:p-6 space-y-3 border-b border-gray-200">
                {/* Display stock check loading/error status */}
                {isStockChecking && (
                    <div className="p-3 bg-blue-50 border border-blue-300 rounded-md text-sm text-blue-800 flex items-center gap-2">
                        <FiLoader className="animate-spin h-5 w-5 flex-shrink-0 mt-0.5 text-blue-600" aria-hidden="true" />
                        <span>Verifying current stock levels...</span>
                    </div>
                )}
                {stockCheckError && !isStockChecking && (
                     <div className="p-3 bg-red-50 border border-red-300 rounded-md text-sm text-red-700 flex items-start gap-2">
                        <FiAlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        <span>{stockCheckError}</span>
                    </div>
                )}
                {/* Display warnings based on potentially updated stock */}
                {!isStockChecking && hasStockIssues && (
                    <div className="p-3 bg-yellow-50 border border-yellow-300 rounded-md text-sm text-yellow-800 flex items-start gap-2">
                        <FiAlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-yellow-600" aria-hidden="true" />
                        <span>Some item quantities exceed available stock. Please adjust before checkout.</span>
                    </div>
                )}
                 {!isStockChecking && hasOutOfStockItems && (
                    <div className="p-3 bg-red-50 border border-red-300 rounded-md text-sm text-red-700 flex items-start gap-2">
                        <FiAlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        <span>Some items are out of stock and cannot be purchased. Remove them to proceed.</span>
                    </div>
                )}
                 {!isStockChecking && !stockCheckError && cartItems.length > 0 && (
                     <p className="text-xs text-gray-500 italic">Stock levels verified.</p>
                 )}
            </div>

            {/* List of Items */}
            <ul role="list" className="divide-y divide-gray-200">
              {cartItems.map(({ product, quantity }: CartItem) => {
                  // Use potentially updated stock value
                  const currentStock = product.stock;
                  const isOutOfStock = currentStock <= 0;
                  const quantityExceedsStock = quantity > currentStock && !isOutOfStock;
                  const hasIssue = isOutOfStock || quantityExceedsStock;

                  return (
                    <li key={product.id} className={`p-4 sm:p-6 transition-colors duration-200 ${hasIssue ? 'bg-opacity-50' : ''} ${isOutOfStock ? 'bg-red-50' : quantityExceedsStock ? 'bg-yellow-50' : ''}`}>
                      {/* ... (Item structure remains largely the same, but uses currentStock for checks) ... */}
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                        {/* Product Info (Image & Details) */}
                        <div className="flex items-start gap-4 flex-grow min-w-0">
                          <div className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 relative rounded border border-gray-200 overflow-hidden bg-gray-100">
                            <Image
                              src={getImageUrl(product.images)}
                              alt={product.title}
                              fill
                              sizes="(max-width: 640px) 80px, 96px"
                              className="object-contain p-1"
                              onError={(e) => { e.currentTarget.src = PLACEHOLDER_IMAGE_PATH; }}
                            />
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <Link href={`/products/${product.slug ?? product.id}`} className="text-base font-medium text-gray-800 hover:text-indigo-600 line-clamp-2">
                              {product.title}
                            </Link>
                            <p className="text-sm text-gray-500 mt-1">Unit Price: {formatCurrency(product.price)}</p>
                            {/* Stock Status using currentStock */}
                            <p className={`text-xs mt-1 font-semibold ${isOutOfStock ? 'text-red-600' : quantityExceedsStock ? 'text-yellow-700' : 'text-green-700'}`}>
                              {isOutOfStock ? 'Out of stock' : `${currentStock} in stock`}
                            </p>
                            {quantityExceedsStock && (
                              <span className="text-xs text-red-600 font-semibold block"> (Requested: {quantity})</span>
                            )}
                          </div>
                        </div>

                        {/* Quantity Controls & Actions (Right side) */}
                        <div className="flex sm:flex-col items-end sm:items-end justify-between sm:justify-start gap-4 sm:gap-2 w-full sm:w-auto mt-4 sm:mt-0 flex-shrink-0">
                           <div className="text-base font-medium text-gray-800 sm:order-1 sm:mb-2">
                             {formatCurrency(parseFloat(product.price) * quantity)}
                           </div>
                          <div className="inline-flex items-center border border-gray-300 rounded-md text-sm bg-gray-50 shadow-sm sm:order-2">
                            <button
                              onClick={() => handleQuantityChange(product.id, -1)}
                              disabled={quantity <= 1 || isOutOfStock || isStockChecking} // Disable during stock check
                              className="px-2 py-1 text-gray-600 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-l-md transition duration-150 ease-in-out"
                              aria-label={`Decrease quantity of ${product.title}`}
                            >
                              <FiMinus className="w-4 h-4" />
                            </button>
                            <span
                              className="w-10 text-center px-2 py-1 border-l border-r border-gray-300 bg-white"
                              aria-live="polite"
                              aria-label={`Current quantity of ${product.title}`}
                            >
                              {quantity}
                            </span>
                            <button
                              onClick={() => handleQuantityChange(product.id, 1)}
                              disabled={quantity >= currentStock || isOutOfStock || isStockChecking} // Use currentStock, disable during stock check
                              className="px-2 py-1 text-gray-600 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-r-md transition duration-150 ease-in-out"
                              aria-label={`Increase quantity of ${product.title}`}
                            >
                              <FiPlus className="w-4 h-4" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(product.id)}
                            disabled={isStockChecking} // Disable during stock check
                            className="text-red-500 hover:text-red-700 sm:order-3 sm:mt-2 transition duration-150 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label={`Remove ${product.title} from cart`}
                          >
                            <FiTrash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
              })}
            </ul>
          </section>

          {/* Order Summary (Right Column) */}
          <aside className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-8">
              <h2 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-3 mb-4">
                Order Summary
              </h2>
              {/* ... (Totals section remains the same) ... */}
              <div className="space-y-3">
                <div className="flex justify-between text-base text-gray-700">
                  <span>Subtotal</span>
                  <span>{formatCurrency(totalPrice)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Shipping</span>
                  <span className="italic">Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Taxes</span>
                  <span className="italic">Calculated at checkout</span>
                </div>
              </div>
              <div className="border-t border-gray-200 mt-4 pt-4">
                <div className="flex justify-between text-lg font-semibold text-gray-900">
                  <span>Order Total</span>
                  <span>{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              {/* Checkout Button & Warnings */}
              <div className="mt-6">
                 {/* --- IMPROVED: Display checkout error state --- */}
                 {checkoutError && (
                     <p className="mb-3 text-sm text-red-600 text-center font-medium" role="alert">
                         {checkoutError}
                     </p>
                 )}
                 {/* --- END IMPROVEMENT --- */}

                 {/* Display warning if checkout is disabled due to stock */}
                 {(hasStockIssues || hasOutOfStockItems) && !checkoutError && ( // Show only if no specific checkout error
                     <p className="mb-3 text-sm text-red-600 text-center font-medium">
                         {hasOutOfStockItems ? 'Remove out-of-stock items to proceed.' : 'Resolve stock issues before proceeding.'}
                     </p>
                 )}
                 {stockCheckError && !checkoutError && ( // Show if stock check API failed
                     <p className="mb-3 text-sm text-red-600 text-center font-medium">
                         Cannot proceed until stock levels are verified.
                     </p>
                 )}
                <button
                  onClick={handleCheckout}
                  // Disable if cart empty OR any stock issues exist OR stock check failed OR stock check in progress
                  disabled={
                      cartItems.length === 0 ||
                      hasStockIssues ||
                      hasOutOfStockItems ||
                      isStockChecking || // Disable during check
                      !!stockCheckError // Disable if check failed
                  }
                  className="w-full flex justify-center items-center px-6 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-150 ease-in-out"
                >
                  {isStockChecking ? (
                      <> <FiLoader className="animate-spin -ml-1 mr-3 h-5 w-5" /> Verifying Stock... </>
                  ) : (
                      'Proceed to Checkout'
                  )}
                </button>
              </div>

              {/* Continue Shopping Link */}
              <div className="mt-4 text-center">
                 <Link href="/" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition duration-150 ease-in-out">
                   or Continue Shopping
                 </Link>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
