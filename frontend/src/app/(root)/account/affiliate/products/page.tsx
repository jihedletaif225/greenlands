
// src\app\affiliate\products\page.tsx
'use client'; // Mark as a Client Component

import React, { useState, useEffect, useCallback } from 'react';
import api from '@/utils/axios';

import { useAuth } from '@/contexts/AuthContext';
import Price from '@/components/Price';
import { toast } from 'sonner'; // Using sonner for toasts
import { Product, PaginatedResponse as ApiPaginatedResponse } from '@/types/'; // Use specific types from api.ts
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton'; // Added for stats loading
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, Info, Loader2, Copy, Check, PackageOpen, SearchX, RefreshCw, Frown, Percent, ExternalLink, ImageOff, BarChart3 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@mantine/hooks'; // For debouncing search input
import RoleProtected from '@/components/auth/RoleProtected';
import Image from 'next/image';
import Link from 'next/link';

const PRODUCTS_PER_PAGE = 12;

const AffiliateProductsPage: React.FC = () => {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [copiedLinkProductId, setCopiedLinkProductId] = useState<number | null>(null);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [hasMore, setHasMore] = useState<boolean>(true);
    const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
    const [manualCopyLink, setManualCopyLink] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebouncedValue(searchTerm, 400);

    // Helper function for percentage formatting
    const formatPercentage = (value: number): string => {
        return `${value}%`;
    };

    const fetchProducts = useCallback(async (page: number, resetList: boolean = false) => {
        if (page === 1) {
            setIsLoading(true);
        } else {
            setIsLoadingMore(true);
        }
        setError(null);

        try {
            const params = new URLSearchParams();
            params.append('affiliate_enabled', 'true');
            params.append('page', page.toString());
            params.append('page_size', PRODUCTS_PER_PAGE.toString());
            if (debouncedSearchTerm) {
                params.append('search', debouncedSearchTerm);
            }

            const response = await api.get<ApiPaginatedResponse<Product>>('/products/', { params });
            const { results, next } = response.data;
            const productResults = Array.isArray(results) ? results : [];

            setProducts(prevProducts => resetList ? productResults : [...prevProducts, ...productResults]);
            setHasMore(next !== null);
            setCurrentPage(page);

        } catch (err: unknown) {
            console.error('Error fetching products:', err);
            const errorMessage = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to load products.';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [debouncedSearchTerm]);

    useEffect(() => {
        setProducts([]);
        setCurrentPage(1);
        setHasMore(true);
        setError(null);
        setIsLoading(true);
        fetchProducts(1, true);
    }, [isAuthenticated, debouncedSearchTerm, fetchProducts]);

    const loadMoreProducts = () => {
        if (!isLoadingMore && hasMore) {
            fetchProducts(currentPage + 1);
        }
    };
    
    const handleGetAffiliateLink = (product: Product) => {
        if (!isAuthenticated) {
            toast.error('Please log in first to generate an affiliate link.');
            return;
        }
        if (!user?.affiliate_code) {
            toast.error('Affiliate code not found for your account.');
            return;
        }
        
        const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
        const productUrl = `${baseUrl}/products/${product.slug ?? product.id}`;
        const affiliateLink = `${productUrl}?ref=${user.affiliate_code}`;
        
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(affiliateLink)
                .then(() => {
                    toast.success('Affiliate link copied!');
                    setCopiedLinkProductId(product.id);
                    setTimeout(() => setCopiedLinkProductId(null), 2500);
                })
                .catch((err) => {
                    console.error("Clipboard API failed:", err);
                    toast.error('Could not copy link automatically. Please try again.');
                });
        } else {
            toast.error('Cannot copy automatically. The link is shown below for manual copying.');
            setManualCopyLink(affiliateLink);
            setTimeout(() => setManualCopyLink(null), 15000);
        }
    };

    if (authLoading) {
        return <div className="flex justify-center items-center min-h-screen"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
    }

    if (error && products.length === 0) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-8 bg-background flex flex-col items-center justify-center min-h-[60vh] text-center">
                <Frown className="w-20 h-20 text-destructive mb-6" />
                <h2 className="text-3xl font-semibold mb-3 text-foreground">Oops! Something Went Wrong</h2>
                <p className="text-muted-foreground mb-8 max-w-md">{error}</p>
                <Button onClick={() => fetchProducts(1, true)} variant="default" size="lg">
                    <RefreshCw className="mr-2 h-5 w-5" />
                    Try Again
                </Button>
            </div>
        );
    }

    if (isLoading && products.length === 0) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                    {Array.from({ length: PRODUCTS_PER_PAGE }).map((_, index) => (
                        <Card key={`skeleton-${index}`} className="flex flex-col h-full bg-card text-card-foreground border border-border shadow-sm hover:shadow-lg transition-all">
                            <div className="relative w-full aspect-square overflow-hidden rounded-t-xl bg-muted group">
                                <Skeleton className="h-full w-full" />
                            </div>
                            <CardContent className="flex flex-col flex-grow p-4 gap-2">
                                <Skeleton className="h-5 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                                <div className="flex items-center gap-2 mt-1">
                                    <Skeleton className="h-4 w-4" />
                                    <Skeleton className="h-5 w-2/3" />
                                </div>
                                <Skeleton className="h-4 w-1/3" />
                            </CardContent>
                            <CardFooter className="flex flex-col sm:flex-row gap-2.5 border-t border-border p-4 mt-auto">
                                <Skeleton className="h-8 w-full sm:w-1/2" />
                                <Skeleton className="h-8 w-full sm:w-1/2" />
                            </CardFooter>
                        </Card>
                    ))}
                 </div>
             </div>
         );
     }

    return (
        <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-3xl font-bold text-foreground">Affiliate Products</h1>
                <Button asChild variant="outline" size="sm">
                    <Link href="/account/affiliate/dashboard">
                        <BarChart3 className="mr-2 h-4 w-4" />
                        Dashboard
                    </Link>
                </Button>
            </div>

            <Alert variant="default" className="mb-8 bg-primary/5 border border-primary/20 text-primary shadow-sm flex items-center gap-4">
                <Info className="h-7 w-7 text-primary flex-shrink-0" />
                <div>
                    <AlertTitle className="text-xl font-bold mb-1 text-foreground">Your Affiliate Links</AlertTitle>
                    <AlertDescription className="text-base font-medium text-muted-foreground">
                        Share & Earn: Click <b>Get Link</b> on any product below to generate your unique referral link.
                    </AlertDescription>
                            </div>
            </Alert>

            {manualCopyLink && (
                <Alert variant="default" className="mb-6 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
                    <Terminal className="h-5 w-5" />
                    <AlertTitle className="font-semibold">Manual Copy Required</AlertTitle>
                    <AlertDescription className="mt-2 space-y-2">
                        <p>Your browser couldn&apos;t copy the link automatically. Please copy it from the field below:</p>
                        <Input
                            type="text"
                            value={manualCopyLink}
                            readOnly
                            className="w-full bg-background border-border text-foreground"
                            onFocus={(e) => e.target.select()}
                        />
                        <div className="text-right">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setManualCopyLink(null)}
                                className="text-muted-foreground hover:bg-muted"
                            >
                                Dismiss
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            <div className="mb-8">
                <Input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm bg-background border-border text-foreground"
                />
            </div>

            {!isLoading && products.length === 0 && !error && !debouncedSearchTerm && (
                 <div className="flex flex-col items-center justify-center min-h-[40vh] text-center py-10">
                    <PackageOpen className="w-20 h-20 text-muted-foreground/70 mb-6" />
                    <h2 className="text-2xl font-semibold mb-2 text-foreground">No Products Available</h2>
                    <p className="text-muted-foreground max-w-md">
                        It seems there are no affiliate-enabled products to display right now. Please check back later!
                    </p>
                 </div>
            )}

            {!isLoading && products.length === 0 && debouncedSearchTerm && (
                <div className="flex flex-col items-center justify-center min-h-[40vh] text-center py-10">
                    <SearchX className="w-20 h-20 text-muted-foreground/70 mb-6" />
                    <h2 className="text-2xl font-semibold mb-2 text-foreground">No Matching Products</h2>
                    <p className="text-muted-foreground max-w-md">
                        Your search for &quot;<span className="font-medium text-foreground">{debouncedSearchTerm}</span>&quot; didn&apos;t find any products. Try using different keywords.
                    </p>
                 </div>
            )}

            {products.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 mb-8">
                    {products.map((product) => {
                        const commissionRate = product.affiliate_commission_rate;
                        let commissionInfo = null;
                        if (commissionRate && commissionRate > 0) {
                            const priceToUse = (product.sale_price && product.sale_price < product.price)
                                ? product.sale_price
                                : product.price;
                            if (!isNaN(priceToUse)) {
                                const commissionAmount = priceToUse * commissionRate;
                                commissionInfo = {
                                    amount: <Price amount={commissionAmount} />,
                                    rate: formatPercentage(commissionRate)
                                };
                            }
                        }
                        const primaryImage = product.images?.[0];
                        const imageUrl = primaryImage?.image_url || primaryImage?.image;
                        const productPageUrl = `/products/${product.slug || product.id}`;
                        
                        return (
                            <Card key={product.id} className="flex flex-col h-full min-h-[350px] border-border bg-card">
                                <Link
                                    href={productPageUrl}
                                    className="relative w-full aspect-square overflow-hidden rounded-t-xl bg-muted group"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`View product: ${product.title}`}
                                >
                                    {imageUrl ? (
                                        <Image
                                            src={imageUrl}
                                            alt={primaryImage?.alt_text || product.title}
                                            fill
                                            sizes="(max-width: 640px) 90vw, (max-width: 768px) 45vw, (max-width: 1024px) 30vw, 23vw"
                                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                                            priority={false}
                                            placeholder="blur"
                                            blurDataURL="/placeholder-image.png"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-muted/30 dark:bg-muted/10">
                                            <ImageOff className="h-12 w-12 text-muted-foreground/50" />
                                        </div>
                                    )}
                                </Link>
                                <CardContent className="flex flex-col flex-grow p-4 min-h-0">
                                    <h3 className="truncate text-base font-semibold text-foreground transition-colors group-hover:text-primary" title={product.title}>
                                        {product.title}
                                    </h3>
                                    {product.category && (
                                        <p className="truncate text-xs text-muted-foreground">{product.category.name}</p>
                                    )}
                                    <div className="flex items-center gap-2 mt-1">
                                        {product.sale_price && product.sale_price < product.price ? (
                                            <>
                                                <span className="text-lg font-bold text-destructive">
                                                    <Price amount={product.sale_price} />
                                                </span>
                                                <span className="text-xs text-muted-foreground line-through ml-2">
                                                    <Price amount={product.price} />
                                                </span>
                                            </>
                                        ) : (
                                            <span className="text-lg font-bold text-foreground">
                                                <Price amount={product.price} />
                                            </span>
                                        )}
                                    </div>
                                    {product.affiliate_enabled && (
                                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary mt-2">
                                            Affiliate Enabled
                                        </Badge>
                                    )}
                                    {commissionInfo && product.affiliate_enabled && (
                                        <div className="flex items-center text-xs text-green-700 dark:text-green-400 mt-1">
                                            <Percent className="h-4 w-4 mr-1" />
                                            <span className="font-medium">
                                                Comm: {commissionInfo.rate}
                                                <span className="text-muted-foreground"> (Est. {commissionInfo.amount})</span>
                                            </span>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="mt-auto flex flex-row gap-2 border-t border-border p-3 items-center justify-between min-h-0">
                                    {product.affiliate_enabled && user?.affiliate_code && (
                                        <Button
                                            onClick={() => handleGetAffiliateLink(product)}
                                            size="sm"
                                            className={`flex-1 flex items-center justify-center min-w-0 ${copiedLinkProductId === product.id
                                                ? 'bg-green-500 hover:bg-green-600 text-white'
                                                : 'bg-primary hover:bg-primary/90 text-primary-foreground'} transition-all`}
                                            disabled={!user?.affiliate_code || copiedLinkProductId === product.id}
                                        >
                                            {copiedLinkProductId === product.id ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                                            <span className="truncate">{copiedLinkProductId === product.id ? 'Link Copied!' : 'Get Link'}</span>
                                        </Button>
                                    )}
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 flex items-center justify-center min-w-0"
                                    >
                                        <Link
                                            href={productPageUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-center w-full"
                                        >
                                            <span className="truncate">View</span>
                                            <ExternalLink className="ml-1.5 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        )
                    })}
                 </div>
            )}

            {!isLoading && hasMore && products.length > 0 && (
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
    )
}

export default function AffiliateProductsPageWrapper() {
  return (
    <RoleProtected allowedRoles={['ADMIN', 'VENDOR', 'AFFILIATE', 'CUSTOMER']}>
      <AffiliateProductsPage />
    </RoleProtected>
  );
}
