'use client'
// src/components/vendor/VendorOrdersTable.tsx
import React from 'react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button'; // This will work after running 'add button'
import { format } from 'date-fns';
import type { VendorOrder } from '@/types/'; // <-- Import the new VendorOrder type
import { useLanguage } from '@/contexts/LanguageContext';
import { formatAddress } from '@/utils/formatters';
import { formatCurrency as formatCurrencyUtil } from '@/utils/currency';

interface VendorOrdersTableProps {
    orders: VendorOrder[]; // Now VendorOrder is recognized
}

export default function VendorOrdersTable({ orders }: VendorOrdersTableProps) {
    const { currentCurrency } = useLanguage();

    // ... rest of the component remains the same
    if (!orders || orders.length === 0) {
        return null;
    }

    const formatCurrency = (value: string | number): string => {
        const numberValue = typeof value === 'string' ? parseFloat(value) : value;
        return formatCurrencyUtil(numberValue, currentCurrency);
    };

    return (
        <Table>
            {/* ... TableHeader ... */}
            <TableHeader>
                <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Customer ID</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Shipping Address</TableHead>
                    <TableHead className="text-right">Your Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            {/* ... TableBody ... */}
            <TableBody>
                {orders.map((order) => (
                    <TableRow key={order.id}>
                        <TableCell className="font-medium">#{order.id}</TableCell>
                        <TableCell>{format(new Date(order.created_at), 'PPp')}</TableCell>
                        <TableCell>{order.status}</TableCell>
                        <TableCell>{order.customer_id ?? 'N/A'}</TableCell>
                        <TableCell>{order.phone_number}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={formatAddress(order.shipping_address)}>
                            {formatAddress(order.shipping_address)}
                        </TableCell>
                        <TableCell className="text-right">
                            {formatCurrency(order.vendor_total_amount)}
                        </TableCell>
                        <TableCell className="text-right">
                            <Button asChild variant="outline" size="sm">
                                <Link href={`/account/vendor/orders/${order.id}`}>
                                    View Details
                                </Link>
                            </Button>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
