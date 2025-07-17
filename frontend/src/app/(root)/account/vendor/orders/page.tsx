
// src/app/account/vendor/orders/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/axios'; // Use the robust api instance from utils
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, AlertCircle } from "lucide-react";
import VendorOrdersTable from '@/components/vendor/VendorOrdersTable';
import type { VendorOrder } from '@/types/api'; // <-- Import the type

// --- Component ---
export default function VendorOrdersPage() {
    const { user, isLoading } = useAuth();
    // State type now uses the imported VendorOrder
    const [orders, setOrders] = useState<VendorOrder[]>([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isLoading) return;

        if (!user || user.role !== 'VENDOR') {
            setError("Access Denied. You must be a vendor to view this page.");
            setDataLoading(false);
            return;
        }

        const fetchOrders = async () => {
            setDataLoading(true);
            setError(null);
            try {
                // Type assertion uses the imported VendorOrder
                const response = await api.get<VendorOrder[]>('/my/orders/');
                setOrders(response.data);
            } catch (err: any) {
                console.error("Error fetching vendor orders:", err);
                setError(err.response?.data?.detail || "Failed to fetch orders. Please try again.");
            } finally {
                setDataLoading(false);
            }
        };

        fetchOrders();
    }, [user, isLoading]);

    const renderContent = () => {
        if (isLoading || dataLoading) {
            return (
                <div className="flex justify-center items-center py-10">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Loading orders...</span>
                </div>
            );
        }

        if (error) {
            return (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            );
        }

        if (orders.length === 0) {
            return <p className="text-center text-muted-foreground py-5">You have no orders yet.</p>;
        }

        return <VendorOrdersTable orders={orders} />;
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>My Orders</CardTitle>
            </CardHeader>
            <CardContent>
                {renderContent()}
            </CardContent>
        </Card>
    );
}
