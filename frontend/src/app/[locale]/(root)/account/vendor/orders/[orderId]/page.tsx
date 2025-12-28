
// src/app/account/vendor/orders/[orderId]/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import axios, { AxiosError } from 'axios';
import { formatAddress } from '@/utils/formatters';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image'; // Import next/image
import { useUser } from '@/components/providers/client-user-provider';
import { useLanguage } from '@/contexts/LanguageContext';
import api from '@/utils/axios'; // Your configured axios instance
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge'; // Import Badge
import { Loader2, AlertCircle, ArrowLeft, ImageOff } from "lucide-react"; // Added ImageOff icon
import { format } from 'date-fns';
import { formatCurrency as formatCurrencyUtil } from '@/utils/currency';

import type { VendorOrder } from '@/types/'; // Types are imported

export default function VendorOrderDetailPage() {
    // `useParams()` may return `null` if this component is rendered outside of a dynamic route.
    const params = useParams<{ orderId?: string }>() ?? null;
    const router = useRouter();
    const { user, isLoading } = useUser();
    const { currentCurrency } = useLanguage();
    const [order, setOrder] = useState<VendorOrder | null>(null);
    const [dataLoading, setDataLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Safely access the dynamic segment – will be `null` if params is `null` or `orderId` is missing.
    const orderId = params?.orderId ?? null;

    useEffect(() => {
        // ... (fetch logic remains the same) ...
        if (isLoading) return;
        if (!user || user.role !== 'VENDOR') {
            router.push('/sign-in');
            return;
        }
        if (!orderId) {
            setError("Order ID not found in URL.");
            setDataLoading(false);
            return;
        }
        const fetchOrderDetails = async () => {
            setDataLoading(true);
            setError(null);
            try {
                const response = await api.get<VendorOrder>(`/my/orders/${orderId}/`);
                setOrder(response.data);
            } catch (err) {
                console.error(`Error fetching order details for ID ${orderId}:`, err);
                
                if (axios.isAxiosError(err)) {
                    const axiosError = err as AxiosError<{detail?: string}>;
                    
                    if (axiosError.response?.status === 404) {
                        setError(`Order #${orderId} not found or you do not have permission to view it.`);
                    } else {
                        setError(axiosError.response?.data?.detail || "Failed to fetch order details. Please try again.");
                    }
                } else {
                    setError("Failed to fetch order details. Please try again.");
                }
            } finally {
                setDataLoading(false);
            }
        };
        fetchOrderDetails();
    }, [user, isLoading, orderId, router]);

    const formatCurrency = (value: string | number): string => {
        const numberValue = typeof value === 'string' ? parseFloat(value) : value;
        if (isNaN(numberValue)) return 'N/A';
        return formatCurrencyUtil(numberValue, currentCurrency);
    };

    // --- ADDED: Helper function for badge variants ---
    const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'default'; // Or 'secondary'
            case 'processing': return 'secondary';
            case 'shipped': return 'outline'; // Default theme makes outline green-ish
            case 'delivered': return 'default'; // Consider a different color/variant if needed
            case 'cancelled': return 'destructive';
            default: return 'secondary';
        }
    };
    // --- END ADDED ---

    // --- Render Logic ---
    if (isLoading || dataLoading) {
        // ... (loading spinner remains the same) ...
         return (
            <div className="flex justify-center items-center min-h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Loading order details...</span>
            </div>
        );
    }

    if (error) {
        // ... (error display remains the same) ...
        return (
            <Card>
                <CardHeader><CardTitle>Error</CardTitle></CardHeader>
                <CardContent>
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Failed to load order</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                    <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Button>
                </CardContent>
            </Card>
        );
    }

    if (!order) {
        // ... (not found display remains the same) ...
         return (
             <Card>
                <CardHeader><CardTitle>Order Not Found</CardTitle></CardHeader>
                <CardContent>
                    <p>The requested order could not be displayed.</p>
                     <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Button>
                </CardContent>
            </Card>
        );
    }

    // --- Display Order Details ---
    return (
        <div className="space-y-6">
            {/* --- Back Button --- */}
            <Button variant="outline" size="sm" asChild className="mb-4">
                <Link href="/account/vendor/orders">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders List
                </Link>
            </Button>

            {/* --- Order Summary Card --- */}
            <Card>
                <CardHeader>
                    <CardTitle>Order #{order.id}</CardTitle>
                    <CardDescription>
                        Placed on: {format(new Date(order.created_at), 'PPp')} | Status:{' '}
                        {/* --- MODIFIED: Use Badge for Status --- */}
                        <Badge variant={getStatusVariant(order.status)} className="ml-1 align-middle">
                            {order.status}
                        </Badge>
                        {/* --- END MODIFIED --- */}
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                    <div>
                        <h3 className="font-semibold mb-2">Shipping Information</h3>
                        <p className="text-sm text-muted-foreground whitespace-pre-line">{formatAddress(order.shipping_address)}</p>
                        <p className="text-sm text-muted-foreground mt-1">Phone: {order.phone_number}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2">Payment & Customer</h3>
                        <p className="text-sm text-muted-foreground">Method: {order.payment_method}</p>
                        {/* --- ADDED: Display Customer Name --- */}
                        {order.customer_name && (
                            <p className="text-sm text-muted-foreground mt-1">Name: {order.customer_name}</p>
                        )}
                        {/* --- END ADDED --- */}
                        <p className="text-sm text-muted-foreground mt-1">Customer ID: {order.customer_id ?? 'N/A'}</p>
                    </div>
                </CardContent>
                {/* TODO: Add Order Status Update controls here later */}
                {/* TODO: Display Billing Address / Order Notes if added */}
            </Card>

            {/* --- Items Card --- */}
            <Card>
                <CardHeader>
                    <CardTitle>Your Items in this Order</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {/* --- ADDED: Image Column --- */}
                                <TableHead className="w-[60px]">Image</TableHead>
                                {/* --- END ADDED --- */}
                                <TableHead>Product</TableHead>
                                {/* --- ADDED: SKU Column --- */}
                                <TableHead>SKU</TableHead>
                                {/* --- END ADDED --- */}
                                <TableHead className="text-center">Quantity</TableHead>
                                <TableHead className="text-right">Price (Unit)</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {order.items.map((item) => {
                                // Calculate price outside of the component to avoid hook rules violation
                                const displayPrice = parseFloat(item.price);
                                
                                return (
                                    <TableRow key={item.id}>
                                        {/* --- ADDED: Image Cell --- */}
                                        <TableCell>
                                            {item.product_image_url ? (
                                                <Image
                                                    src={item.product_image_url}
                                                    alt={item.product_title || 'Product image'}
                                                    width={40}
                                                    height={40}
                                                    className="rounded border object-cover" // Added border
                                                />
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded border bg-secondary text-secondary-foreground">
                                                    <ImageOff size={18} /> {/* Placeholder Icon */}
                                                </div>
                                            )}
                                        </TableCell>
                                        {/* --- END ADDED --- */}
                                        <TableCell className="font-medium">{item.product_title}</TableCell>
                                        {/* --- ADDED: SKU Cell --- */}
                                        <TableCell className="text-muted-foreground">{item.product_sku ?? 'N/A'}</TableCell>
                                        {/* --- END ADDED --- */}
                                        <TableCell className="text-center">{item.quantity}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(displayPrice)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(displayPrice * item.quantity)}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-end font-semibold">
                    Your Subtotal: {formatCurrency(order.items.reduce((sum, item) => {
                        const itemPrice = parseFloat(item.price);
                        return sum + (itemPrice * item.quantity);
                    }, 0))}
                </CardFooter>
            </Card>
        </div>
    );
}
