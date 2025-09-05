// src/app/account/admin/orders/page.tsx
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    Container, Title, Text, Table, Pagination, LoadingOverlay, Alert,
    Group, Select, TextInput, ActionIcon, Anchor, Badge, Box, Tooltip
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
    IconAlertCircle, IconSearch, IconFilter, IconX, IconChevronUp, IconChevronDown, IconSelector, IconEye
} from '@tabler/icons-react';

// Assuming your Axios instance is correctly configured
import api from '@/utils/axios';
import { formatDate } from '@/utils/formatters'; // Assuming you have a date formatter utility
import { formatCurrency } from '@/utils/currency';
import { useLanguage } from '@/contexts/LanguageContext';

// --- Constants ---
const PAGE_SIZE = 15; // Number of orders per page
const DEBOUNCE_TIME = 300; // Milliseconds for search input debounce

// --- Types ---
// Simplified User type for Order list display
interface OrderUser {
    id: number;
    username: string;
    email?: string; // Optional email display
}

// Simplified Order type matching AdminOrderSerializer fields needed for the list
interface Order {
    id: number;
    user: OrderUser;
    total_amount: string | number; // Comes as string from DecimalField
    status: string; // Use the exact status values from your Order model (e.g., 'PENDING', 'PAID')
    payment_method: string;
    created_at: string; // ISO date string
    updated_at: string; // ISO date string
}

// Type for the API response structure (assuming DRF pagination)
interface PaginatedOrdersResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Order[];
}

// Type for sorting state
interface SortState {
    column: keyof Order | 'user__username' | null; // Allow sorting by nested user username
    direction: 'asc' | 'desc';
}

// --- Helper Functions ---
// (You might move these to a utils file)
const getOrderStatusColor = (status: string): string => {
    switch (status?.toUpperCase()) {
        case 'PENDING': return 'yellow';
        case 'PAID': return 'lime';
        case 'PROCESSING': return 'blue';
        case 'SHIPPED': return 'cyan';
        case 'DELIVERED': return 'green';
        case 'CANCELLED': return 'gray';
        case 'FAILED': return 'red';
        default: return 'gray';
    }
};

// --- Main Component ---
export default function AdminOrdersPage() {
    const { currentCurrency } = useLanguage();

    // Helper function for currency formatting with current currency
  const formatCurrencyWithContext = useCallback(
        (amount: string | number): string => {
            const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
            if (isNaN(numericAmount)) return 'N/A';
            return formatCurrency(numericAmount, currentCurrency);
        },
        [currentCurrency] // Dependency: only recreate if currentCurrency changes
    );

    // --- State ---
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalOrders, setTotalOrders] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);

    // Filtering State
    const [statusFilter, setStatusFilter] = useState<string | null>(null); // e.g., 'PENDING'

    // Searching State
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebouncedValue(searchTerm, DEBOUNCE_TIME);

    // Sorting State
    const [sortBy, setSortBy] = useState<SortState>({ column: 'created_at', direction: 'desc' });

    // --- Data Fetching ---
            // --- Data Fetching ---
    const fetchOrders = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        // --- *** ADD THIS SECTION BACK *** ---
        // Construct query parameters
        const params = new URLSearchParams(); // <<< DECLARE params HERE
        params.append('page', currentPage.toString());
        params.append('page_size', PAGE_SIZE.toString());

        if (statusFilter) {
            params.append('status', statusFilter);
        }
        if (debouncedSearchTerm) {
            params.append('search', debouncedSearchTerm);
        }
        if (sortBy.column) {
            const prefix = sortBy.direction === 'desc' ? '-' : '';
            // Ensure the column name sent matches backend expectations (e.g., user__username)
            params.append('ordering', `${prefix}${sortBy.column}`);
        }
        // --- *** END ADDED SECTION *** ---

        try {
            // Now 'params' exists and is populated before being used here
            const response = await api.get<PaginatedOrdersResponse>('/admin/orders/', {
                params: params // Explicitly assign the 'params' variable
            });

            // Fallback logic remains the same
            const resultsData = Array.isArray(response.data?.results) ? response.data.results : [];
            setOrders(resultsData);
            setTotalOrders(response.data?.count || 0);

        } catch (err: unknown) {
            console.error("Failed to fetch orders:", err);
            const errorResponse = err as { response?: { data?: { detail?: string } } };
            const errorMessage = errorResponse?.response?.data?.detail || 'Could not load orders.';
            setError(errorMessage);
            setOrders([]);
            setTotalOrders(0);
        } finally {
            setIsLoading(false);
        }
        // Ensure all dependencies used INSIDE the callback are listed here
    }, [currentPage, statusFilter, debouncedSearchTerm, sortBy]);

    // --- Effects ---
    // Set document title
    useEffect(() => {
        document.title = 'Manage Orders - Admin Dashboard';
    }, []);

    // Fetch orders on initial load and when dependencies change
    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]); // fetchOrders is memoized by useCallback

    // Reset to page 1 when filters or search term change
    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, debouncedSearchTerm]);

    // --- Event Handlers ---
    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleStatusFilterChange = (value: string | null) => {
        setStatusFilter(value);
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.currentTarget.value);
    };

    const clearFilters = () => {
        setStatusFilter(null);
        setSearchTerm('');
        // Optionally reset sorting too, or keep it
        // setSortBy({ column: 'created_at', direction: 'desc' });
    };

    const handleSort = (column: SortState['column']) => {
        if (!column) return;
        setSortBy(currentSort => {
            // If sorting the same column, reverse direction, otherwise sort ascending
            const direction = (currentSort.column === column && currentSort.direction === 'asc') ? 'desc' : 'asc';
            return { column, direction };
        });
    };

    // --- Render Helpers ---
    const renderSortIcon = (column: SortState['column']) => {
        if (sortBy.column !== column) {
            return <IconSelector size={14} stroke={1.5} />;
        }
        return sortBy.direction === 'asc' ? <IconChevronUp size={14} stroke={1.5} /> : <IconChevronDown size={14} stroke={1.5} />;
    };

    // Memoize table rows to potentially improve performance if needed, though likely minor here
    const tableRows = useMemo(() => orders.map((order) => (
        <Table.Tr key={order.id}>
            <Table.Td>
                <Anchor component={Link} href={`/account/admin/orders/${order.id}`} size="sm">
                    #{order.id}
                </Anchor>
            </Table.Td>
            <Table.Td>
                <Tooltip label={order.user.email || 'No email'} position="top-start" withArrow>
                    <Text size="sm">{order.user.username}</Text>
                </Tooltip>
            </Table.Td>
            <Table.Td>
                <Badge color={getOrderStatusColor(order.status)} variant="light" size="sm">
                    {order.status}
                </Badge>
            </Table.Td>
            <Table.Td ta="right">{formatCurrencyWithContext(order.total_amount)}</Table.Td>
            <Table.Td>{formatDate(order.created_at)}</Table.Td>
            <Table.Td>
                <ActionIcon
                    variant="subtle"
                    color="blue"
                    component={Link}
                    href={`/account/admin/orders/${order.id}`}
                    aria-label={`View details for order ${order.id}`}
                >
                    <IconEye size={18} stroke={1.5} />
                </ActionIcon>
            </Table.Td>
        </Table.Tr>
    )), [orders, formatCurrencyWithContext]); // Dependencies: orders array and formatCurrencyWithContext function

    // --- Main Render ---
    return (
        <Container size="xl" my="xl">
            <Title order={2} mb="lg">Manage Orders</Title>

            {/* Filter and Search Controls */}
            <Group justify="space-between" mb="lg">
                <Group>
                    <Select
                        label="Status"
                        placeholder="Filter by status"
                        leftSection={<IconFilter size={16} />}
                        data={[
                            // Populate with actual status choices from your Order model
                            { value: 'PENDING', label: 'Pending' },
                            { value: 'PAID', label: 'Paid' },
                            { value: 'PROCESSING', label: 'Processing' },
                            { value: 'SHIPPED', label: 'Shipped' },
                            { value: 'DELIVERED', label: 'Delivered' },
                            { value: 'CANCELLED', label: 'Cancelled' },
                            { value: 'FAILED', label: 'Failed' },
                        ]}
                        value={statusFilter}
                        onChange={handleStatusFilterChange}
                        clearable
                        size="xs"
                    />
                    {(statusFilter || searchTerm) && (
                        <ActionIcon onClick={clearFilters} variant="default" size="lg" aria-label="Clear filters" mt="xl">
                            <IconX size={18} />
                        </ActionIcon>
                    )}
                </Group>
                <TextInput
                    label="Search"
                    placeholder="Search ID, user, email, product..."
                    leftSection={<IconSearch size={16} />}
                    value={searchTerm}
                    onChange={handleSearchChange}
                    size="xs"
                    style={{ width: '300px' }}
                />
            </Group>

            {/* Loading and Error States */}
            <Box pos="relative">
                <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />

                {error && (
                    <Alert icon={<IconAlertCircle size="1rem" />} title="Error Loading Orders" color="red" mb="lg" withCloseButton onClose={() => setError(null)}>
                        {error}
                    </Alert>
                )}

                {/* Orders Table */}
                {!error && (
                    <>
                        <Table striped highlightOnHover withTableBorder withColumnBorders verticalSpacing="xs">
                            <Table.Thead>
                                <Table.Tr>
                                    {/* Add onClick handlers for sorting */}
                                    <Table.Th
                                        onClick={() => handleSort('id')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Group gap="xs" wrap="nowrap">ID {renderSortIcon('id')}</Group>
                                    </Table.Th>
                                    <Table.Th
                                        onClick={() => handleSort('user__username')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Group gap="xs" wrap="nowrap">Customer {renderSortIcon('user__username')}</Group>
                                    </Table.Th>
                                    <Table.Th
                                        onClick={() => handleSort('status')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Group gap="xs" wrap="nowrap">Status {renderSortIcon('status')}</Group>
                                    </Table.Th>
                                    <Table.Th
                                        ta="right"
                                        onClick={() => handleSort('total_amount')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Group gap="xs" wrap="nowrap" justify="flex-end">Total {renderSortIcon('total_amount')}</Group>
                                    </Table.Th>
                                    <Table.Th
                                        onClick={() => handleSort('created_at')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Group gap="xs" wrap="nowrap">Date Placed {renderSortIcon('created_at')}</Group>
                                    </Table.Th>
                                    <Table.Th>Actions</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {tableRows.length > 0 ? tableRows : (
                                    <Table.Tr>
                                        <Table.Td colSpan={6} ta="center">No orders found.</Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>

                        {/* Pagination */}
                        {totalOrders > PAGE_SIZE && (
                            <Group justify="center" mt="lg">
                                <Pagination
                                    total={Math.ceil(totalOrders / PAGE_SIZE)}
                                    value={currentPage}
                                    onChange={handlePageChange}
                                    siblings={1} // Adjust as needed
                                />
                            </Group>
                        )}
                    </>
                )}
            </Box>
        </Container>
    );
}
