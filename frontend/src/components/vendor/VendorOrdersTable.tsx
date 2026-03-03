'use client'
// src/components/vendor/VendorOrdersTable.tsx
import React from 'react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import type { VendorOrder } from '@/types/';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatAddress } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';

interface VendorOrdersTableProps {
    orders: VendorOrder[];
}

export default function VendorOrdersTable({ orders }: VendorOrdersTableProps) {
    const { currentCurrency } = useLanguage();

    if (!orders || orders.length === 0) {
        return null;
    }

    return (
        <Table>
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
            <TableBody>
                {orders.map((order) => (
                    <TableRow key={order.id}>
                        <TableCell className="font-medium">#{order.id}</TableCell>
                        <TableCell>{format(new Date(order.createdAt), 'PPp')}</TableCell>
                        <TableCell>{order.status}</TableCell>
                        <TableCell>{order.customerId ?? 'N/A'}</TableCell>
                        <TableCell>{order.phoneNumber}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={formatAddress(order.shippingAddress)}>
                            {formatAddress(order.shippingAddress)}
                        </TableCell>
                        <TableCell className="text-right">
                            {formatCurrency(Number(order.vendorTotalAmount || 0), currentCurrency || 'USD')}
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
