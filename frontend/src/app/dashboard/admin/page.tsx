

// src/app/dashboard/admin/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
// Ensure this points to your configured Axios instance
import api from '@/utils/axios'; // Or '@/lib/axios' or wherever it is defined
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import {
    Container, Title, Text, SimpleGrid, Paper, Group, Alert, LoadingOverlay, Box
} from '@mantine/core';
import {
    IconAlertCircle, IconUsers, IconShoppingCart, IconReceipt, IconCategory, IconChartBar, IconAffiliate // Import Affiliate icon
} from '@tabler/icons-react';

// --- Types ---
interface AdminStats {
    // Match the keys returned by your *updated* AdminDashboardView in Django
    totalUsers?: number;
    customerCount?: number;
    vendorCount?: number;
    affiliateCount?: number;
    totalProducts?: number;
    totalOrders?: number;
    pendingOrders?: number;
    // Add/remove based on your actual backend response
}

// ... (SimpleUser interface remains the same) ...

// --- Main Admin Dashboard Page Component ---
export default function AdminDashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = 'Admin Dashboard - GreenLands';
    }, []);

    const fetchAdminData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Fetch stats - Use the correct endpoint from users/urls.py
            // This corresponds to /api/auth/dashboard/admin/
            // Assuming 'api' base URL is '/api', the relative path is '/auth/dashboard/admin/'
            const statsResponse = await api.get<AdminStats>('/auth/dashboard/admin/'); // <--- CORRECTED LINE
            setStats(statsResponse.data);

            console.log("Fetched admin data:", { stats: statsResponse.data });

        } catch (err: any) {
            console.error("Failed to fetch admin data:", err);
            // Improve error message detail if possible
            const errorMessage = err.response?.data?.detail || err.response?.data?.error || err.message || "Could not load admin dashboard data.";
            setError(errorMessage);
            if (err.response?.status === 403) {
                 setError("Access Denied: You do not have permission to view admin data.");
            }
        } finally {
            setIsLoading(false);
        }
    }, []); // Keep dependencies empty if 'api' is stable

    useEffect(() => {
        fetchAdminData();
    }, [fetchAdminData]);

    // --- Render Stat Cards ---
    const renderStatCards = () => {
        if (!stats) return null;

        // Update keys to match the AdminStats interface and backend response
        const statItems = [
            { title: 'Total Users', value: stats.totalUsers, icon: IconUsers, color: 'blue' },
            { title: 'Total Products', value: stats.totalProducts, icon: IconShoppingCart, color: 'green' },
            { title: 'Total Orders', value: stats.totalOrders, icon: IconReceipt, color: 'violet' },
            { title: 'Pending Orders', value: stats.pendingOrders, icon: IconAlertCircle, color: 'orange' },
            // Add other stats like customerCount, vendorCount etc. if needed
            // { title: 'Customers', value: stats.customerCount, icon: IconUsers, color: 'cyan' },
        ];

        // Filter out items where value is undefined or null before mapping
        return statItems
            .filter(item => item.value !== undefined && item.value !== null)
            .map((item) => (
                <Paper withBorder p="md" radius="md" key={item.title}>
                    <Group justify="space-between">
                        <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                            {item.title}
                        </Text>
                        <item.icon size="1.4rem" className={`mantine-${item.color}-text`} stroke={1.5} />
                    </Group>
                    <Text fw={700} size="xl" mt="sm">
                        {/* Handle potential non-numeric values gracefully if needed */}
                        {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                    </Text>
                </Paper>
            ));
    };

    // --- Render Quick Links --- (Looks fine)
    const renderQuickLinks = () => {
        // ... (no changes needed here based on the error) ...
        const links = [
            { href: '/dashboard/admin/users', label: 'Manage Users', icon: IconUsers },
            { href: '/dashboard/admin/products', label: 'Manage Products', icon: IconShoppingCart },
            { href: '/dashboard/admin/orders', label: 'Manage Orders', icon: IconReceipt },
            { href: '/dashboard/admin/categories', label: 'Manage Categories', icon: IconCategory },
            { href: '/dashboard/admin/affiliates/referrals', label: 'Manage Affiliate Referrals', icon: IconAffiliate }, // <-- Add this link
        ];

        return links.map((link) => (
             <Paper
                key={link.label}
                component={Link}
                href={link.href}
                withBorder p="md" radius="md" shadow="xs"
                style={{ textDecoration: 'none' }}
             >
                <Group>
                    <link.icon size="1.5rem" stroke={1.5} />
                    <Text fw={500}>{link.label}</Text>
                </Group>
            </Paper>
        ));
    };


    // --- Main Render --- (Looks fine, includes loading/error states)
    return (
        <Container size="lg" my="xl">
            {/* ... (rest of the component remains largely the same) ... */}
             <Title order={2} mb="lg">Admin Dashboard</Title>
            {user && (
                <Text mb="xl">Welcome, {user.username} (Admin)!</Text>
            )}

            <Box pos="relative">
                <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />

                {error && (
                    <Alert icon={<IconAlertCircle size="1rem" />} title="Error" color="red" mb="lg" withCloseButton onClose={() => setError(null)}>
                        {error}
                    </Alert>
                )}

                {!error && stats && (
                    <>
                        <Title order={3} mb="md">Site Statistics</Title>
                        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mb="xl">
                            {renderStatCards()}
                        </SimpleGrid>
                    </>
                )}

                 {!error && (
                     <>
                        <Title order={3} mb="md">Management</Title>
                        <SimpleGrid cols={{ base: 1, sm: 2 }} mb="xl">
                            {renderQuickLinks()}
                        </SimpleGrid>
                     </>
                 )}
            </Box>
        </Container>
    );
}
