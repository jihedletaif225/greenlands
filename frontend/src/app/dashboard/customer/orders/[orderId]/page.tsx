// src/app/dashboard/customer/orders/[orderId]/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/axios';
import {
    Container, Title, Text, Paper, Alert, Group, Button, Table, Badge, Box, Divider, SimpleGrid
} from '@mantine/core';
import { IconAlertCircle, IconArrowLeft } from '@tabler/icons-react';
import { format } from 'date-fns';
import { formatCurrency } from '@/utils/formatters';
import { Order as OrderDetailsType, OrderItem as OrderItemType, ProductImage, Address, OrderStatus } from '@/types'; // Import types from central file
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

// --- Types ---

const getStatusColor = (status: string): string => {
    switch (status?.toUpperCase()) {
        case 'PENDING': return 'yellow';
        case 'PROCESSING': return 'blue';
        case 'SHIPPED': return 'cyan';
        case 'DELIVERED': return 'green';
        case 'CANCELLED': return 'red';
        default: return 'gray';
    }
};

export default function CustomerOrderDetailPage() { // Renamed from OrderDetails to CustomerOrderDetailPage for clarity
    const params = useParams();
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const [order, setOrder] = useState<OrderDetailsType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const orderId = typeof params.orderId === 'string' ? params.orderId : null;

    const fetchOrderDetails = useCallback(async (signal: AbortSignal) => {
        if (!orderId) {
            setError("Order ID is missing.");
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<OrderDetailsType>(`/orders/${orderId}/`, { signal });
            setOrder(response.data);
        } catch (err: any) {
            if (err.name === 'CanceledError') return;
            console.error(`Failed to fetch order #${orderId}:`, err);
            if (err.response?.status === 404) {
                setError(`Order #${orderId} not found or you do not have permission to view it.`);
            } else {
                setError(err.response?.data?.detail || "An error occurred while fetching the order.");
            }
        } finally {
            setIsLoading(false);
        }
    }, [orderId]);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        const controller = new AbortController();
        fetchOrderDetails(controller.signal);
        return () => controller.abort();
    }, [user, authLoading, router, fetchOrderDetails]);

    if (isLoading || authLoading) {
        return <GlobalLoadingSpinner />;
    }

    if (error) {
        return (
            <Container>
                <Alert color="red" title="Error" icon={<IconAlertCircle />}>{error}</Alert>
                <Button component={Link} href="/dashboard/customer" leftSection={<IconArrowLeft size={16} />} mt="md">
                    Back to Dashboard
                </Button>
            </Container>
        );
    }

    if (!order) {
        return (
            <Container>
                <Text>Order not found.</Text>
                 <Button component={Link} href="/dashboard/customer" leftSection={<IconArrowLeft size={16} />} mt="md">
                    Back to Dashboard
                </Button>
            </Container>
        );
    }

    return (
        <Container size="lg" my="xl">
            <Button component={Link} href="/dashboard/customer" variant="outline" size="sm" leftSection={<IconArrowLeft size={16} />} mb="lg">
                Back to Dashboard
            </Button>

            <Paper withBorder shadow="sm" p="lg" radius="md">
                <Group justify="space-between" mb="md">
                    <Title order={2}>Order Details</Title>
                    <Badge color={getStatusColor(order.status)} size="lg" variant="light">
                        {order.status}
                    </Badge>
                </Group>
                <Text c="dimmed" size="sm">Order #{order.id} &bull; Placed on {format(new Date(order.created_at), 'PPp')}</Text>

                <Divider my="lg" />

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xl">
                    <Box>
                        <Title order={4} mb="xs">Shipping Address</Title>
                        <Text c="dimmed" style={{ whiteSpace: 'pre-wrap' }}>{order.shipping_address}</Text>
                        <Text c="dimmed" mt="xs">Phone: {order.phone_number}</Text>
                    </Box>
                    <Box>
                        <Title order={4} mb="xs">Payment Information</Title>
                        <Text c="dimmed">Method: {order.payment_method}</Text>
                    </Box>
                </SimpleGrid>

                <Divider my="lg" />

                <Title order={4} mb="md">Items in this Order</Title>
                <Table striped highlightOnHover withTableBorder>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Product</Table.Th>
                            <Table.Th>Quantity</Table.Th>
                            <Table.Th>Price (Unit)</Table.Th>
                            <Table.Th>Total</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {order.items.map((item: OrderItemType) => (
                            <Table.Tr key={item.id}>
                                <Table.Td>{item.product_title}</Table.Td>
                                <Table.Td>{item.quantity}</Table.Td>
                                <Table.Td>{formatCurrency(item.price)}</Table.Td>
                                <Table.Td>{formatCurrency(item.item_total)}</Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                    <Table.Tfoot>
                        <Table.Tr>
                            <Table.Td colSpan={3} style={{ textAlign: 'right' }}><Text fw={700}>Grand Total</Text></Table.Td>
                            <Table.Td><Text fw={700}>{formatCurrency(order.total_amount)}</Text></Table.Td>
                        </Table.Tr>
                    </Table.Tfoot>
                </Table>
            </Paper>
        </Container>
    );
}