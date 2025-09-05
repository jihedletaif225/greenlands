
// src/app/account/vendor/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import axios, { AxiosError } from 'axios';
import api from '@/utils/axios'; // Your configured Axios instance
import { useAuth } from '@/contexts/AuthContext';
import RoleProtected from '@/components/auth/RoleProtected';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  FiPlus,
  FiAlertCircle,
  FiEdit,
  FiSettings,
  FiDollarSign,
  FiClock,
  FiShoppingCart,
  FiPackage,
  FiClipboard,
} from 'react-icons/fi';
import { BRAND_CONFIG } from '@/lib/constants';

// --- Type Definitions ---

interface VendorProductImage {
    id: number;
    image_url: string;
    alt_text?: string;
}

interface VendorProduct {
    id: number;
    title: string;
    price: string;
    stock: number;
    is_active: boolean; // Added is_active based on previous context
    created_at: string;
    images?: VendorProductImage[];
}

// Define the expected shape of the stats data from the API
interface VendorStats {
    totalSales: number;
    pendingOrders: number;
    itemsSold: number;
}

// --- Helper Function for Status Badge ---
const getProductStatusBadge = (isActive: boolean): React.ReactNode => (
    <Badge variant={isActive ? "default" : "secondary"}>
        {isActive ? 'Active' : 'Inactive'}
    </Badge>
);

// --- Component ---

export default function VendorDashboard() {
    const { user, isLoading } = useAuth();

    // State for products
    const [products, setProducts] = useState<VendorProduct[]>([]);
    const [isLoadingProducts, setIsLoadingProducts] = useState(true);
    const [productError, setProductError] = useState<string | null>(null);

    // State for statistics
    const [stats, setStats] = useState<VendorStats | null>(null);
    const [isLoadingStats, setIsLoadingStats] = useState(true);
    const [statsError, setStatsError] = useState<string | null>(null);

    // Combined loading state for initial full-page spinner
    const isInitialLoading = useMemo(() => isLoadingProducts || isLoadingStats, [isLoadingProducts, isLoadingStats]);

    // Set document title
    useEffect(() => {
        document.title = `Vendor Dashboard - ${BRAND_CONFIG.NAME}`;
    }, []);

    // Fetch data when vendorUser context is available
    useEffect(() => {
        // Guard clause: Don't fetch if user isn't loaded yet
        if (!user) {
            // If auth check is done but no user, maybe show error or wait
            // For now, assume RoleProtected handles redirection/blocking
            setIsLoadingProducts(false);
            setIsLoadingStats(false);
            return;
        }

        const fetchVendorData = async () => {
            // Reset states on new fetch attempt
            setIsLoadingProducts(true);
            setIsLoadingStats(true);
            setProductError(null);
            setStatsError(null);

            try {
                // Fetch products and stats in parallel for efficiency
                const [productsResponse, statsResponse] = await Promise.all([
                    // CORRECTED Endpoint: Fetch only vendor's products
                    api.get<VendorProduct[]>('/vendors/my/products/'),
                    // NEW Endpoint: Fetch vendor statistics
                    api.get<VendorStats>('/vendors/my/stats/')
                ]);

                setProducts(productsResponse.data || []);
                setStats(statsResponse.data); // Assuming API returns the object directly

            } catch (err) {
                console.error("Failed to fetch vendor dashboard data:", err);
                // Set a general error or handle specific errors if needed
                let errorMsg = "Could not load dashboard data.";
                
                if (axios.isAxiosError(err)) {
                    const axiosError = err as AxiosError<{detail?: string}>;
                    errorMsg = axiosError.response?.data?.detail || errorMsg;
                } else if (err instanceof Error) {
                    errorMsg = err.message || errorMsg;
                }
                
                // Apply error to both sections for simplicity, or handle separately
                setProductError(errorMsg);
                setStatsError(errorMsg);
            } finally {
                // Ensure both loading states are set to false
                setIsLoadingProducts(false);
                setIsLoadingStats(false);
            }
        };

        fetchVendorData();
    }, [user]); // Re-run effect if vendorUser changes

    // --- Render Product Table Rows ---
    const productRows = products.map((product) => {
        const imageUrl = product.images?.[0]?.image_url;
        const imageAlt = product.images?.[0]?.alt_text || product.title;

        return (
            <TableRow key={product.id}>
                <TableCell>
                    {imageUrl ? (
                        <Image src={imageUrl} alt={imageAlt} width={40} height={40} className="object-cover rounded" />
                    ) : (
                        <div className="w-[40px] h-[40px] flex items-center justify-center bg-muted rounded border border-border">
                            <FiPackage className="h-5 w-5 text-muted-foreground" />
                        </div>
                    )}
                </TableCell>
                <TableCell className="text-foreground font-medium">{product.title}</TableCell>
                <TableCell className="text-foreground">${parseFloat(product.price).toFixed(2)}</TableCell>
                <TableCell className="text-foreground">{product.stock}</TableCell>
                <TableCell>{getProductStatusBadge(product.is_active)}</TableCell>
                <TableCell>
                    <Button
                        asChild
                        variant="outline"
                        size="sm"
                    >
                        <Link href={`/account/vendor/products/edit/${product.id}`}>
                            <FiEdit className="mr-2 h-4 w-4" />
                            Edit
                        </Link>
                    </Button>
                </TableCell>
            </TableRow>
        );
    });

    // --- Render Summary Stat Cards ---
    const renderSummaryCards = () => {
        // Show loading placeholders or nothing while loading stats
        if (isLoadingStats) {
            return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    {[...Array(3)].map((_, i) => ( // Render 3 placeholders
                        <Card key={i} className="animate-pulse">
                            <CardContent className="p-4">
                                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                                <div className="h-8 bg-muted rounded w-1/2"></div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            );
        }
        // Show error specific to stats if it occurred
        if (statsError) {
            return (
                <Alert variant="destructive" className="mb-6">
                    <FiAlertCircle className="h-4 w-4" />
                    <AlertDescription>Could not load summary statistics.</AlertDescription>
                </Alert>
            );
        }
        // Render stats if loaded successfully
        if (stats) {
            return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    <Card className="border-border">
                        <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase">Total Sales</p>
                                    <p className="text-2xl font-bold text-foreground mt-2">${stats.totalSales.toFixed(2)}</p>
                                </div>
                                <FiDollarSign className="h-6 w-6 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-border">
                        <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase">Pending Orders</p>
                                    <p className="text-2xl font-bold text-foreground mt-2">{stats.pendingOrders}</p>
                                </div>
                                <FiClock className="h-6 w-6 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-border">
                        <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-xs font-bold text-muted-foreground uppercase">Items Sold</p>
                                    <p className="text-2xl font-bold text-foreground mt-2">{stats.itemsSold}</p>
                                </div>
                                <FiShoppingCart className="h-6 w-6 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            );
        }
        // Fallback if no stats and no error (shouldn't usually happen with current logic)
        return null;
    };

    // --- Main Component Return ---
    return (
        <RoleProtected allowedRoles={['VENDOR']}>
            <div className="max-w-6xl mx-auto px-4 py-8 bg-background">
                {/* Header Section */}
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-foreground">Vendor Dashboard</h1>
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <Link href="/account/profile">
                                <FiSettings className="mr-2 h-4 w-4" />
                                Settings
                            </Link>
                        </Button>
                        <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                            <Link href="/account/vendor/products/new">
                                <FiPlus className="mr-2 h-4 w-4" />
                                Add New Product
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Welcome Message */}
                {user && <p className="text-muted-foreground mb-6">Welcome back, Vendor {user.username}!</p>}

                {/* Initial Loading Spinner */}
                {isInitialLoading && <GlobalLoadingSpinner />}

                {/* Summary Section */}
                {!isInitialLoading && (
                    <>
                        <h2 className="text-xl font-semibold text-foreground mb-4 mt-8">Sales Overview</h2>
                        {renderSummaryCards()}
                    </>
                )}

                {/* Product List Section */}
                <h2 className="text-xl font-semibold text-foreground mb-4 mt-8">My Products</h2>
                {!isLoadingProducts && productError && ( // Show product error only if not loading products
                    <Alert variant="destructive" className="mb-6">
                        <FiAlertCircle className="h-4 w-4" />
                        <AlertDescription>{productError}</AlertDescription>
                    </Alert>
                )}
                {!isInitialLoading && !productError && products.length > 0 && ( // Show table only if not initial loading, no error, and products exist
                    <Card className="border-border">
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="text-foreground">Image</TableHead>
                                        <TableHead className="text-foreground">Title</TableHead>
                                        <TableHead className="text-foreground">Price</TableHead>
                                        <TableHead className="text-foreground">Stock</TableHead>
                                        <TableHead className="text-foreground">Status</TableHead>
                                        <TableHead className="text-foreground">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>{productRows}</TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}
                {!isInitialLoading && !productError && products.length === 0 && ( // Show empty state only if not initial loading, no error, and no products
                    <Card className="border-border">
                        <CardContent className="p-8 text-center">
                            <FiClipboard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground mb-4">You haven't added any products yet.</p>
                            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                                <Link href="/account/vendor/products/new">
                                    <FiPlus className="mr-2 h-4 w-4" />
                                    Add Your First Product
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Optional: Link to view all vendor orders */}
                <div className="mt-8">
                    <Button asChild variant="outline">
                        <Link href="/account/vendor/orders">
                            View My Orders
                        </Link>
                    </Button>
                </div>
            </div>
        </RoleProtected>
    );
}
