'use client';

// src/app/account/vendor/orders/[orderId]/page.tsx
import React, { useState, useEffect } from 'react';
import axios, { AxiosError } from 'axios';
import { formatCurrency, formatAddress, formatDate } from '@/lib/utils';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useUser } from '@/components/providers/client-user-provider';
import { useLanguage } from '@/contexts/LanguageContext';
import { clientApi as api } from '@/lib/api/client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertCircle, ArrowLeft, ImageOff } from "lucide-react";
import { format } from 'date-fns';

import type { VendorOrder } from '@/types/';

export default function VendorOrderDetailPage() {
    const params = useParams<{ orderId?: string }>() ?? null;
    const router = useRouter();
    const { user, isLoading } = useUser();
    const { currentCurrency } = useLanguage();
    const [order, setOrder] = useState<VendorOrder | null>(null);
    const [dataLoading, setDataLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const orderId = params?.orderId ?? null;

    useEffect(() => {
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
                    const axiosError = err as AxiosError<{ detail?: string }>;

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

    const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'default';
            case 'processing': return 'secondary';
            case 'shipped': return 'outline';
            case 'delivered': return 'default';
            case 'cancelled': return 'destructive';
            default: return 'secondary';
        }
    };

    if (isLoading || dataLoading) {
        return (
            <div className="flex justify-center items-center min-h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Loading order details...</span>
            </div>
        );
    }

    if (error) {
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

    return (
        <div className="space-y-6">
            <Button variant="outline" size="sm" asChild className="mb-4">
                <Link href="/account/vendor/orders">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Orders List
                </Link>
            </Button>

            <Card>
                <CardHeader>
                    <CardTitle>Order #{order.id}</CardTitle>
                    <CardDescription>
                        Placed on: {format(new Date(order.createdAt), 'PPp')} | Status:{' '}
                        <Badge variant={getStatusVariant(order.status)} className="ml-1 align-middle">
                            {order.status}
                        </Badge>
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                    <div>
                        <h3 className="font-semibold mb-2">Shipping Information</h3>
                        <p className="text-sm text-muted-foreground whitespace-pre-line">{formatAddress(order.shippingAddress)}</p>
                        <p className="text-sm text-muted-foreground mt-1">Phone: {order.phoneNumber}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2">Payment & Customer</h3>
                        <p className="text-sm text-muted-foreground">Method: {order.paymentMethod}</p>
                        {order.customerName && (
                            <p className="text-sm text-muted-foreground mt-1">Name: {order.customerName}</p>
                        )}
                        <p className="text-sm text-muted-foreground mt-1">Customer ID: {order.customerId ?? 'N/A'}</p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Your Items in this Order</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[60px]">Image</TableHead>
                                <TableHead>Product</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead className="text-center">Quantity</TableHead>
                                <TableHead className="text-right">Price (Unit)</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {order.items.map((item) => {
                                const displayPrice = item.price; // It's already a number

                                return (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            {item.productImageUrl ? (
                                                <Image
                                                    src={item.productImageUrl}
                                                    alt={item.productTitle || 'Product image'}
                                                    width={40}
                                                    height={40}
                                                    className="rounded border object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded border bg-secondary text-secondary-foreground">
                                                    <ImageOff size={18} />
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-medium">{item.productTitle}</TableCell>
                                        <TableCell className="text-muted-foreground">{item.productSku ?? 'N/A'}</TableCell>
                                        <TableCell className="text-center">{item.quantity}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(displayPrice, currentCurrency || 'USD')}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(displayPrice * item.quantity, currentCurrency || 'USD')}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex justify-end font-semibold">
                    Your Subtotal: {formatCurrency(order.items.reduce((sum, item) => {
                        const itemPrice = item.price; // It's already a number
                        return sum + (itemPrice * item.quantity);
                    }, 0), currentCurrency || 'USD')}
                </CardFooter>
            </Card>
        </div>
    );
}
