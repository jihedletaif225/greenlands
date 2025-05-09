
// src\app\affiliate\products\page.tsx
'use client'; // Mark as a Client Component

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import api from '@/utils/axios';

import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner'; // Using sonner for toasts
import { Product, PaginatedResponse as ApiPaginatedResponse } from '@/types/api'; // Use specific types from api.ts
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Info } from 'lucide-react'; // Added Info icon
import ProductCardSkeleton from '@/components/products/ProductCardSkeleton';
import AffiliateProductCard from '@/components/products/AffiliateProductCard';
import { formatCurrency, formatPercentage } from '@/utils/formatters';
import { Input } from '@/components/ui/input';
import { Loader2, Copy, Check } from 'lucide-react';
import { useDebouncedValue } from '@mantine/hooks'; // For debouncing search input
import { cn } from '@/lib/utils'; // Import cn for conditional class names

const PRODUCTS_PER_PAGE = 12; // Define how many products to load per page

const AffiliateProductsPage: React.FC = () => {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    console.log("User object:", user);

    const [products, setProducts] = useState<Product[]>([]); // Holds the list of fetched products
    const [isLoading, setIsLoading] = useState<boolean>(true); // Combined loading state
    const [error, setError] = useState<string | null>(null);
    const [copiedLinkProductId, setCopiedLinkProductId] = useState<number | null>(null); // Track which product's link is copied
    const [currentPage, setCurrentPage] = useState<number>(1); // Start at page 1
    const [hasMore, setHasMore] = useState<boolean>(true); // Assume more pages initially
    const [totalProducts, setTotalProducts] = useState<number>(0);
    const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false); // State for loading more products
    
    // --- Search State ---
    const [searchTerm, setSearchTerm] = useState(''); // State for search term
    const [debouncedSearchTerm] = useDebouncedValue(searchTerm, 400); // Debounce search input

    useEffect(() => {
        // Fetch initial batch or refetch when auth status changes or search term changes (debounced)
        // Reset state completely on these changes
        setProducts([]);
        setCurrentPage(1); // Reset to page 1
        setHasMore(true); // Assume more pages initially
        setError(null);
        setIsLoading(true); // Set loading true for initial fetch
        fetchProducts(1, true); // Fetch page 1 and reset product list
    }, [isAuthenticated, debouncedSearchTerm]); // Dependencies: auth status and debounced search term

    // Function to fetch affiliate-enabled products for a specific page
    const fetchProducts = useCallback(async (page: number, resetList: boolean = false) => {
        if (page === 1) {
            setIsLoading(true); // Full loading state for the first page
        } else {
            setIsLoadingMore(true); // Specific loading state for subsequent pages
        }
        setError(null); // Clear previous errors

        try {
            const params = new URLSearchParams();
            params.append('affiliate_enabled', 'true');
            params.append('page', page.toString());
            params.append('page_size', PRODUCTS_PER_PAGE.toString());
            if (debouncedSearchTerm) {
                params.append('search', debouncedSearchTerm); // Add search term if present
            }

            const response = await api.get<ApiPaginatedResponse<Product>>('/products/', { params });
            const { results, next, count } = response.data;

            const productResults = Array.isArray(results) ? results : [];

            setProducts(prevProducts => resetList ? productResults : [...prevProducts, ...productResults]); // Append or reset based on 'resetList' flag
            setHasMore(next !== null); // Check if there's a next page
            setTotalProducts(count); // Store total count
            setCurrentPage(page); // Update current page

        } catch (err: any) {
            console.error('Error fetching products:', err);
            const errorMessage = err.response?.data?.detail || 'Failed to load products.';
            setError(errorMessage); // Set error state
        } finally {
            setIsLoading(false); // Always turn off initial loading state
            setIsLoadingMore(false); // Always turn off 'load more' loading state
        }
    }, [debouncedSearchTerm]); // Dependency: debounced search term

    const loadMoreProducts = () => {
        if (!isLoadingMore && hasMore) {
            fetchProducts(currentPage + 1);
        }
    };
    

    const handleGetAffiliateLink = (product: Product) => { // Accept the whole product object
        console.log("Attempting to get link for product:", product.id);
        console.log("User authenticated:", isAuthenticated);
        console.log("User object:", user);

        if (!isAuthenticated) {
            toast.error('Please log in first to generate an affiliate link.');
            return;
        }
        if (!user?.affiliate_code) {
            console.error("User is logged in but affiliate_code is missing:", user);
            toast.error('Affiliate code not found for your account.');
            return;
        }
        const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
        const productUrl = `${baseUrl}/products/${product.slug ?? product.id}`; // Use slug if available, otherwise fallback to ID
        const affiliateLink = `${productUrl}?ref=${user.affiliate_code}`;
        
        console.log("Constructed affiliate link:", affiliateLink); // Log the link itself

        // --- Clipboard API Fix ---
        // Check if Clipboard API is available and in a secure context (HTTPS or localhost)
        if (navigator.clipboard && window.isSecureContext) {
            console.log("Attempting to copy to clipboard via Clipboard API...");
            navigator.clipboard.writeText(affiliateLink)
                .then(() => { // No need for async here
                    console.log("Clipboard API success!");
                    toast.success('Affiliate link copied!');
                    setCopiedLinkProductId(product.id);
                    setTimeout(() => setCopiedLinkProductId(null), 2500); // Reset indicator
                })
                .catch((err) => {
                    console.error("Clipboard API failed:", err);
                    toast.error('Could not copy link automatically. Please try again.');
                });
        } else {
            console.warn("Clipboard API not available or context is insecure.");
            toast.error('Cannot copy automatically. Please copy the link manually.');
            // Consider showing the link in a read-only input or modal here for manual copying
            };
    };

    // Handle initial auth loading separately
    if (authLoading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
    }

    // Handle Error State during initial load with Retry
    // Show this only if there's an error AND no products have been loaded yet.
    if (error && products.length === 0) {
        return (
            <div className="container mx-auto px-4 py-8 flex flex-col items-center justify-center min-h-[60vh]">
                <Alert variant="destructive" className="max-w-md w-full mb-4">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Error Loading Products</AlertTitle>
                  <AlertDescription>
                    {error || 'An unexpected error occurred.'}
                  </AlertDescription>
                </Alert>
                <Button onClick={() => fetchProducts(1, true)} variant="outline"> {/* Pass page=1 and resetList=true */}
                    Try Again
                </Button>
            </div>
        );
    }

    // Show loading skeletons only during the *initial* load (when products list is empty)
    if (isLoading && products.length === 0) {
        return (
             <div className="container mx-auto px-4 py-8 max-w-7xl"> {/* Added max-w-7xl */}
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {Array.from({ length: 8 }).map((_, index) => ( // Show 8 skeletons initially
                        <ProductCardSkeleton key={index} />
                    ))}
                 </div>
             </div>
         );
     }

    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl"> {/* Added max-w-7xl */}
            <h1 className="text-3xl font-bold mb-6 text-gray-800">Affiliate Products</h1>
            <Alert variant="default" className="mb-6 bg-blue-50 border-blue-200"> {/* Informational Alert */}
              <Info className="h-4 w-4 !text-blue-800" /> {/* Use Info icon */}
              <AlertTitle>Your Affiliate Links</AlertTitle>
              <AlertDescription>
                {!isAuthenticated ? (
                    'Please log in to generate affiliate links.'
                ) : !user?.affiliate_code ? (
                    'Your account is active, but an affiliate code is not assigned. Please contact support if you believe this is an error.'
                ) : (
                    'Browse products below and click "Get Affiliate Link" to generate your unique referral link for sharing.'
                )
                }
              </AlertDescription>
            </Alert>

            {/* Search Input */}
            <div className="mb-6">
                <Input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                />
            </div>

            {/* Message if no products found after loading (and no search term) */}
            {!isLoading && products.length === 0 && !error && !debouncedSearchTerm && (
                 <p className="text-center text-gray-500 py-10">No affiliate-enabled products found.</p>
            )}

            {/* Display products in a grid */}
            {products.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8"> {/* Added mb-8 */}
                    {/* Map over the 'products' state directly */}
                    {products.map((product) => {
                        return (
                            <AffiliateProductCard
                                key={product.id}
                                product={product}
                                affiliateCode={user?.affiliate_code || null}
                                copiedLinkProductId={copiedLinkProductId} // Pass the state directly
                                onGetAffiliateLink={handleGetAffiliateLink}
                            />
                        );
                    })}
                </div>
            )}

            {/* Message if no products match search */}
             {!isLoading && products.length === 0 && debouncedSearchTerm && (
                 <p className="text-center text-gray-500 py-10">No products match your search.</p>
            )}

            {/* Load More Button */}
            {!isLoading && hasMore && products.length > 0 && ( // Show only if not initially loading, more pages exist, and products are displayed
                <div className="flex justify-center mt-8">
                    <Button
                        onClick={loadMoreProducts}
                        disabled={isLoadingMore}
                        variant="outline"
                    >
                        {isLoadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {isLoadingMore ? 'Loading More...' : 'Load More Products'}
                    </Button>
                </div>
            )}
        </div>
    );
};


export default AffiliateProductsPage;
