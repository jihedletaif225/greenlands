// src/app/account/admin/affiliates/referrals/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    Container, Title, Text, Alert, LoadingOverlay, Box, Table, Badge, Group, ActionIcon, Tooltip, Pagination, TextInput, Select
} from '@mantine/core';
import { IconAlertCircle, IconAffiliate } from '@tabler/icons-react';
import api from '@/utils/axios'; // Your configured axios instance
import { formatDate } from '@/utils/formatters';
import { formatCurrency } from '@/utils/currency';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDebouncedValue } from '@mantine/hooks';

// --- Types (matching AdminAffiliateReferralSerializer) ---
interface AffiliateReferralAdmin {
    id: number;
    affiliate_username: string; // Assuming serializer provides this
    referred_user_username: string | null; // Assuming serializer provides this
    order_id: number | null;
    commission_amount: string; // Decimal as string
    status: 'PENDING' | 'COMPLETED' | 'APPROVED' | 'PAID' | 'REJECTED'; // Match model choices
    created_at: string; // ISO string
    updated_at: string; // ISO string
}

interface PaginatedReferralsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: AffiliateReferralAdmin[];
}

const STATUS_CHOICES = [
    { value: '', label: 'All Statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'PAID', label: 'Paid' },
    { value: 'REJECTED', label: 'Rejected' },
];

const PAGE_SIZE = 15; // How many items per page

export default function AdminAffiliateReferralsPage() {
    const { currentCurrency } = useLanguage();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [referrals, setReferrals] = useState<AffiliateReferralAdmin[]>([]);
    const [totalReferrals, setTotalReferrals] = useState(0);
    const [activePage, setPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | null>(''); // Use string | null for Select
    const [debouncedSearchTerm] = useDebouncedValue(searchTerm, 300); // Debounce search input

    // Helper function for currency formatting with current currency
    const formatCurrencyWithContext = (amount: string | number): string => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount)) return 'N/A';
        return formatCurrency(numericAmount, currentCurrency);
    };

    const fetchReferrals = useCallback(async (page: number, search: string, status: string | null) => {
        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append('page', page.toString());
            params.append('page_size', PAGE_SIZE.toString());
            if (search) {
                params.append('search', search); // Backend handles searching fields like affiliate__username, order__id etc.
            }
            if (status) {
                params.append('status', status);
            }
            // Add ordering if needed: params.append('ordering', '-created_at');

            const response = await api.get<PaginatedReferralsResponse>('/affiliates/admin/referrals/', { params });
            setReferrals(response.data.results);
            setTotalReferrals(response.data.count);
        } catch (err: unknown) {
            console.error("Error fetching referrals:", err);
            const errorMessage = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to load affiliate referrals.';
            setError(errorMessage);
            setReferrals([]);
            setTotalReferrals(0);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        document.title = 'Manage Affiliate Referrals - Admin';
        fetchReferrals(activePage, debouncedSearchTerm, statusFilter);
    }, [activePage, debouncedSearchTerm, statusFilter, fetchReferrals]);

    const handleStatusChange = (value: string | null) => {
        setStatusFilter(value);
        setPage(1); // Reset to first page when filter changes
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.currentTarget.value);
        setPage(1); // Reset to first page when search changes
    };

    // --- Render Table Rows ---
    const rows = referrals.map((ref) => (
        <Table.Tr key={ref.id}>
            <Table.Td>{ref.id}</Table.Td>
            <Table.Td>{ref.affiliate_username}</Table.Td>
            <Table.Td>{ref.order_id ? `#${ref.order_id}` : 'N/A'}</Table.Td>
            <Table.Td>{formatCurrencyWithContext(ref.commission_amount)}</Table.Td>
            <Table.Td>
                <Badge
                    variant="light"
                    color={
                        ref.status === 'PAID' ? 'teal' :
                        ref.status === 'APPROVED' ? 'blue' :
                        ref.status === 'COMPLETED' ? 'yellow' :
                        ref.status === 'PENDING' ? 'gray' :
                        'red' // Rejected
                    }
                >
                    {ref.status}
                </Badge>
            </Table.Td>
            <Table.Td>{formatDate(ref.created_at)}</Table.Td>
            <Table.Td>
                <Group gap="xs">
                    {/* TODO: Add Edit/View Action */}
                    <Tooltip label="View/Edit Details">
                        <ActionIcon variant="subtle" color="blue" onClick={() => console.log('Edit referral', ref.id)}>
                            {/* <IconPencil size={16} /> */}
                        </ActionIcon>
                    </Tooltip>
                    {/* Add other actions like Approve/Reject directly here if simple */}
                </Group>
            </Table.Td>
        </Table.Tr>
    ));

    const totalPages = Math.ceil(totalReferrals / PAGE_SIZE);

    return (
        <Container size="lg" my="xl">
            <Title order={2} mb="lg"><IconAffiliate size="1.5rem" style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} /> Manage Affiliate Referrals</Title>
            <Text mb="xl">View, approve, or manage affiliate referral commissions.</Text>

            {/* Filters and Search */}
            <Group mb="lg">
                <TextInput
                    placeholder="Search by affiliate, order ID..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    style={{ flex: 1 }}
                />
                <Select
                    placeholder="Filter by status"
                    data={STATUS_CHOICES}
                    value={statusFilter}
                    onChange={handleStatusChange}
                    clearable
                />
            </Group>

            <Box pos="relative">
                <LoadingOverlay visible={isLoading} overlayProps={{ radius: "sm", blur: 2 }} />

                {error && (
                    <Alert icon={<IconAlertCircle size="1rem" />} title="Error" color="red" mb="lg">
                        {error}
                    </Alert>
                )}

                {/* Referrals Table */}
                <Table striped highlightOnHover withTableBorder withColumnBorders>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>ID</Table.Th>
                            <Table.Th>Affiliate</Table.Th>
                            <Table.Th>Order ID</Table.Th>
                            <Table.Th>Commission</Table.Th>
                            <Table.Th>Status</Table.Th>
                            <Table.Th>Date Created</Table.Th>
                            <Table.Th>Actions</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        {rows.length > 0 ? rows : (
                            <Table.Tr>
                                <Table.Td colSpan={7} align="center">No referrals found matching your criteria.</Table.Td>
                            </Table.Tr>
                        )}
                    </Table.Tbody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                    <Group justify="center" mt="xl">
                        <Pagination total={totalPages} value={activePage} onChange={setPage} />
                    </Group>
                )}
            </Box>
        </Container>
    );
}