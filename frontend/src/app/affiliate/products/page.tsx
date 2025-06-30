
// src\app\affiliate\products\page.tsx
'use client'; // Mark as a Client Component

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import api from '@/utils/axios';

import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner'; // Using sonner for toasts
import { Product, PaginatedResponse as ApiPaginatedResponse } from '@/types/api'; // Use specific types from api.ts
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton'; // Added for stats loading
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Info, Loader2, Copy, Check, PackageOpen, SearchX, RefreshCw, Frown, BarChart3, Users, ShoppingCart, TrendingUp, DollarSign as DollarSignIcon } from 'lucide-react';
// ProductCardSkeleton import is no longer needed
import AffiliateProductCard from '@/components/products/AffiliateProductCard';
import { formatCurrency, formatPercentage } from '@/utils/formatters';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@mantine/hooks'; // For debouncing search input
import { cn } from '@/lib/utils'; // Import cn for conditional class names

// Interface for individual referral details (matching backend AffiliateReferralSerializer)
interface ReferralDetail {
    id: number;
    commission_amount: string;
    status: string;
    created_at: string;
}
interface AffiliatePerformanceStats {
    affiliate_code: string;
    referral_link_base: string;
    total_referrals: number;
    total_sales_from_referrals: string; // Formatted string from backend
    pending_commission: string; // Formatted string from backend
    approved_commission: string; // Formatted string from backend
    paid_commission: string; // Formatted string from backend
    referrals: ReferralDetail[]; // List of recent referrals
}

// Helper function to determine badge variant based on status
const getStatusVariant = (status: string): 'default' | 'secondary' | 'outline' | 'destructive' => {
    switch (status.toUpperCase()) {
        case 'COMPLETED':
            return 'default'; // Or another style for "earned"
        case 'APPROVED':
            return 'secondary'; // e.g., a green-like color
        case 'CANCELLED':
        case 'FAILED':
            return 'destructive';
        case 'PENDING':
        default:
            return 'outline';
    }
};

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
    
    const [manualCopyLink, setManualCopyLink] = useState<string | null>(null); // For displaying link if auto-copy fails
    // --- Search State ---
    const [searchTerm, setSearchTerm] = useState(''); // State for search term
    const [debouncedSearchTerm] = useDebouncedValue(searchTerm, 400); // Debounce search input

    // --- Affiliate Performance Stats State ---
    const [affiliateStats, setAffiliateStats] = useState<AffiliatePerformanceStats | null>(null);
    const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);
    const [statsError, setStatsError] = useState<string | null>(null);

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

    useEffect(() => {
        const fetchAffiliatePerformance = async () => {
            if (isAuthenticated && user?.affiliate_code) {
                setIsLoadingStats(true);
                setStatsError(null);
                try {
                    // Endpoint from affiliates/urls.py
                    const response = await api.get<AffiliatePerformanceStats>('/affiliates/dashboard/');
                    setAffiliateStats(response.data);
                } catch (err: any) {
                    console.error('Error fetching affiliate stats:', err);
                    setStatsError(err.response?.data?.detail || 'Failed to load your affiliate performance data.');
                } finally {
                    setIsLoadingStats(false);
                }
            } else {
                setAffiliateStats(null); // Clear stats if not authenticated or no affiliate code
            }
        };
        fetchAffiliatePerformance();
    }, [isAuthenticated, user?.affiliate_code]); // Re-fetch if auth status or affiliate code changes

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
            const message = 'Cannot copy automatically. The link is shown below for manual copying.';
            toast.error(message);
            setManualCopyLink(affiliateLink); // Store the link to display it
            setTimeout(() => setManualCopyLink(null), 15000); // Auto-dismiss the manual copy UI after 15 seconds
            };
    };

    // Handle initial auth loading separately
    if (authLoading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
    }

    // Handle Error State during initial load with Retry
    // Show this only if there's an error AND no products have been loaded yet.
    if (error && products.length === 0) {
        return (
            <div className="container mx-auto px-4 py-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
                <Frown className="w-20 h-20 text-destructive mb-6" />
                <h2 className="text-3xl font-semibold mb-3 text-foreground">Oops! Something Went Wrong</h2>
                <p className="text-muted-foreground mb-8 max-w-md">
                    {error || 'An unexpected error occurred while trying to load products. Please check your connection and try again.'}
                </p>
                <Button onClick={() => fetchProducts(1, true)} variant="default" size="lg">
                    <RefreshCw className="mr-2 h-5 w-5" />
                    Try Again
                </Button>
            </div>
        );
    }

    // Show loading skeletons only during the *initial* load (when products list is empty)
    if (isLoading && products.length === 0) {
        return (
             <div className="container mx-auto px-4 py-8 max-w-7xl"> {/* Added max-w-7xl */}
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8"> {/* Consistent gap */}
                    {Array.from({ length: PRODUCTS_PER_PAGE }).map((_, index) => ( // Show skeletons based on PRODUCTS_PER_PAGE
                        <AffiliateProductCard
                            key={`skeleton-${index}`}
                            isLoading={true}
                        />
                    ))}
                 </div>
             </div>
         );
     }

    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl"> {/* Added max-w-7xl */}
            <h1 className="text-3xl font-bold mb-8 text-foreground">Affiliate Hub</h1>

            {/* Affiliate Performance Stats Section */}
            {isAuthenticated && user?.affiliate_code && (
                <Card className="mb-8 shadow-lg border-border/60">
                    <CardHeader className="pb-4">
                        <CardTitle className="flex items-center text-2xl text-primary">
                            <BarChart3 className="mr-3 h-7 w-7" />
                            Your Affiliate Performance
                        </CardTitle>
                        <CardDescription>
                            Track sales, referrals, and commissions generated through your unique links.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoadingStats && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="p-4 border rounded-lg bg-background">
                                        <Skeleton className="h-5 w-3/5 mb-2 rounded bg-muted" />
                                        <Skeleton className="h-8 w-4/5 rounded bg-muted" />
                                    </div>
                                ))}
                            </div>
                        )}
                        {statsError && !isLoadingStats && (
                            <Alert variant="destructive">
                                <Terminal className="h-4 w-4" />
                                <AlertTitle>Error Loading Stats</AlertTitle>
                                <AlertDescription>{statsError}</AlertDescription>
                            </Alert>
                        )}
                        {affiliateStats && !isLoadingStats && !statsError && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <StatCard
                                    icon={Users}
                                    title="Total Referrals"
                                    value={(affiliateStats.total_referrals ?? 0).toString()}
                                />
                                <StatCard
                                    icon={ShoppingCart}
                                    title="Sales via Your Links"
                                    value={formatCurrency(affiliateStats.total_sales_from_referrals ?? "0.00")}
                                />
                                <StatCard
                                    icon={TrendingUp}
                                    title="Pending Commission"
                                    value={formatCurrency(affiliateStats.pending_commission ?? "0.00")} className="text-amber-600 dark:text-amber-500"
                                />
                                <StatCard
                                    icon={DollarSignIcon}
                                    title="Approved Commission"
                                    value={formatCurrency(affiliateStats.approved_commission ?? "0.00")} className="text-green-600 dark:text-green-500"
                                />
                                {/* You could also add paid_commission or a sum */}
                            </div>
                        )}
                         {!affiliateStats && !isLoadingStats && !statsError && (
                            <p className="text-muted-foreground text-center py-4">Your affiliate performance data will appear here once available.</p>
                        )}
                        {affiliateStats?.referrals && affiliateStats.referrals.length > 0 && (
                            <div className="mt-6">
                                <h4 className="text-lg font-semibold mb-3 text-foreground">Recent Referrals</h4>
                                <ul className="space-y-2 text-sm">
                                    {affiliateStats.referrals.map(ref => (
                                        <li key={ref.id} className="flex justify-between items-center p-2.5 border rounded-md bg-background hover:bg-muted/50 transition-colors">
                                            <span>Commission: <span className="font-medium">{formatCurrency(ref.commission_amount)}</span></span>
                                            <Badge variant={getStatusVariant(ref.status)} className={cn(ref.status === 'PAID' && 'bg-green-100 text-green-700 border-green-300 dark:bg-green-700/30 dark:text-green-300 dark:border-green-600')}>
                                                {ref.status}
                                            </Badge>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <Alert variant="default" className="mb-8 bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-300" role="alert">
              <Info className="h-5 w-5 text-blue-700 dark:text-blue-400" />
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

            {/* UI for Manual Link Copying */}
            {manualCopyLink && (
                <Alert variant="default" className="mb-6 bg-yellow-50 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300">
                    <Terminal className="h-5 w-5" />
                    <AlertTitle className="font-semibold">Manual Copy Required</AlertTitle>
                    <AlertDescription className="mt-2 space-y-2">
                        <p>Your browser couldn't copy the link automatically. Please copy it from the field below (Ctrl+C or Cmd+C):</p>
                        <Input
                            type="text"
                            value={manualCopyLink}
                            readOnly
                            className="w-full bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 focus:ring-indigo-500 focus:border-indigo-500"
                            onFocus={(e) => e.target.select()} // Auto-select text on focus
                            aria-label="Affiliate link to copy manually"
                        />
                        <div className="text-right">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setManualCopyLink(null)} // Dismiss button
                                className="text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
                            >
                                Dismiss
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Search Input */}
            <div className="mb-8">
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
                 <div className="flex flex-col items-center justify-center min-h-[40vh] text-center py-10">
                    <PackageOpen className="w-20 h-20 text-muted-foreground/70 mb-6" />
                    <h2 className="text-2xl font-semibold mb-2 text-foreground">No Products Available</h2>
                    <p className="text-muted-foreground max-w-md">
                        It seems there are no affiliate-enabled products to display right now. Please check back later!
                    </p>
                 </div>
            )}

            {/* Display products in a grid */}
            {products.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 mb-8"> {/* Optional: Adjusted gap from 6 to 8 */}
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
                 <div className="flex flex-col items-center justify-center min-h-[40vh] text-center py-10">
                    <SearchX className="w-20 h-20 text-muted-foreground/70 mb-6" />
                    <h2 className="text-2xl font-semibold mb-2 text-foreground">No Matching Products</h2>
                    <p className="text-muted-foreground max-w-md">
                        Your search for "<span className="font-medium text-foreground">{debouncedSearchTerm}</span>" didn't find any products. Try using different keywords.
                    </p>
                 </div>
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

// Helper component for Stat Cards
interface StatCardProps {
    icon: React.ElementType;
    title: string;
    value: string;
    className?: string;
}
const StatCard: React.FC<StatCardProps> = ({ icon: Icon, title, value, className }) => (
    <div className="p-4 border rounded-lg bg-card shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center text-muted-foreground mb-1.5">
            <Icon className="h-5 w-5 mr-2" />
            <span className="text-sm font-medium">{title}</span>
        </div>
        <p className={cn("text-2xl font-bold text-foreground", className)}>{value}</p>
    </div>
);

export default AffiliateProductsPage;
