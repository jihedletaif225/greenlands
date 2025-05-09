
// src/app/dashboard/vendor/page.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import api from '@/utils/axios'; // Your configured Axios instance
import { useAuth } from '@/contexts/AuthContext';
import RoleProtected from '@/components/auth/RoleProtected';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import Link from 'next/link';
import Image from 'next/image'; // Keep Image import
// Import Mantine components and icons
import { Container, Title, Button, Table, Alert, Text, Group, Paper, SimpleGrid, Badge } from '@mantine/core';
import {
    IconPlus,
    IconAlertCircle,
    IconEdit,
    IconSettings,
    IconCurrencyDollar,
    IconClockHour4,
    IconShoppingCart,
    IconPackage, // For product icon
    IconClipboardList, // For empty states
} from '@tabler/icons-react';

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
    <Badge color={isActive ? 'green' : 'gray'} variant="light">
        {isActive ? 'Active' : 'Inactive'}
    </Badge>
);

// --- Component ---

export default function VendorDashboard() {
    const { user: vendorUser } = useAuth(); // Get authenticated user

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
        document.title = 'Vendor Dashboard - GreenLands';
    }, []);

    // Fetch data when vendorUser context is available
    useEffect(() => {
        // Guard clause: Don't fetch if user isn't loaded yet
        if (!vendorUser) {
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

            } catch (err: any) {
                console.error("Failed to fetch vendor dashboard data:", err);
                // Set a general error or handle specific errors if needed
                const errorMsg = err.response?.data?.detail || err.message || "Could not load dashboard data.";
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
    }, [vendorUser]); // Re-run effect if vendorUser changes

    // --- Render Product Table Rows ---
    const productRows = products.map((product) => {
        const imageUrl = product.images?.[0]?.image_url;
        const imageAlt = product.images?.[0]?.alt_text || product.title;

        return (
            <Table.Tr key={product.id}>
                <Table.Td>
                    {imageUrl ? (
                        <Image src={imageUrl} alt={imageAlt} width={40} height={40} className="object-cover rounded" />
                    ) : (
                        <Paper withBorder radius="sm" className="w-[40px] h-[40px] flex items-center justify-center bg-gray-50">
                            <IconPackage size={20} stroke={1.5} className="text-gray-400" />
                        </Paper>
                    )}
                </Table.Td>
                <Table.Td>
                    <Text size="sm" fw={500}>{product.title}</Text>
                </Table.Td>
                <Table.Td>${parseFloat(product.price).toFixed(2)}</Table.Td>
                <Table.Td>{product.stock}</Table.Td>
                <Table.Td>{getProductStatusBadge(product.is_active)}</Table.Td>
                <Table.Td>
                    <Button
                        component={Link}
                        href={`/dashboard/vendor/products/edit/${product.id}`} // Ensure this route exists
                        variant="subtle"
                        size="xs"
                        leftSection={<IconEdit size={14}/>}
                    >
                        Edit
                    </Button>
                </Table.Td>
            </Table.Tr>
        );
    });

    // --- Render Summary Stat Cards ---
    const renderSummaryCards = () => {
        // Show loading placeholders or nothing while loading stats
        if (isLoadingStats) {
            return (
                <SimpleGrid cols={{ base: 1, sm: 3 }} mb="xl">
                    {[...Array(3)].map((_, i) => ( // Render 3 placeholders
                        <Paper key={i} withBorder p="md" radius="md" className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                            <div className="h-8 bg-gray-300 rounded w-1/2"></div>
                        </Paper>
                    ))}
                </SimpleGrid>
            );
        }
        // Show error specific to stats if it occurred
        if (statsError) {
            return (
                <Alert icon={<IconAlertCircle size="1rem" />} title="Stats Error" color="red" variant="light" mb="lg">
                    Could not load summary statistics.
                </Alert>
            );
        }
        // Render stats if loaded successfully
        if (stats) {
            return (
                <SimpleGrid cols={{ base: 1, sm: 3 }} mb="xl">
                    <Paper withBorder p="md" radius="md">
                        <Group justify="space-between">
                            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Total Sales</Text>
                            <IconCurrencyDollar size="1.4rem" stroke={1.5} className="text-gray-500" />
                        </Group>
                        <Text size="xl" fw={700} mt="xs">${stats.totalSales.toFixed(2)}</Text>
                    </Paper>
                    <Paper withBorder p="md" radius="md">
                        <Group justify="space-between">
                            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Pending Orders</Text>
                            <IconClockHour4 size="1.4rem" stroke={1.5} className="text-gray-500" />
                        </Group>
                        <Text size="xl" fw={700} mt="xs">{stats.pendingOrders}</Text>
                    </Paper>
                    <Paper withBorder p="md" radius="md">
                        <Group justify="space-between">
                            <Text size="xs" c="dimmed" tt="uppercase" fw={700}>Items Sold</Text>
                            <IconShoppingCart size="1.4rem" stroke={1.5} className="text-gray-500" />
                        </Group>
                        <Text size="xl" fw={700} mt="xs">{stats.itemsSold}</Text>
                    </Paper>
                </SimpleGrid>
            );
        }
        // Fallback if no stats and no error (shouldn't usually happen with current logic)
        return null;
    };

    // --- Main Component Return ---
    return (
        <RoleProtected allowedRoles={['VENDOR']}>
            <Container size="lg" my="xl">
                {/* Header Section */}
                <Group justify="space-between" mb="lg">
                    <Title order={2}>Vendor Dashboard</Title>
                    <Group>
                        <Button
                            component={Link}
                            href="/dashboard/profile" // Link to general profile page
                            variant="light"
                            leftSection={<IconSettings size={16} />}
                        >
                            Settings
                        </Button>
                        <Button
                            component={Link}
                            href="/dashboard/vendor/products/new" // Link to add product page
                            leftSection={<IconPlus size={16} />}
                        >
                            Add New Product
                        </Button>
                    </Group>
                </Group>

                {/* Welcome Message */}
                {vendorUser && <Text mb="lg">Welcome back, Vendor {vendorUser.username}!</Text>}

                {/* Initial Loading Spinner */}
                {isInitialLoading && <GlobalLoadingSpinner />}

                {/* Summary Section */}
                {!isInitialLoading && (
                    <>
                        <Title order={3} mb="md" mt="xl">Sales Overview</Title>
                        {renderSummaryCards()}
                    </>
                )}

                {/* Product List Section */}
                <Title order={3} mb="md" mt="xl">My Products</Title>
                {!isLoadingProducts && productError && ( // Show product error only if not loading products
                    <Alert icon={<IconAlertCircle size="1rem" />} title="Product Error" color="red" variant="light" mb="lg">
                        {productError}
                    </Alert>
                )}
                {!isInitialLoading && !productError && products.length > 0 && ( // Show table only if not initial loading, no error, and products exist
                    <Paper withBorder radius="md" mt="md">
                        <Table striped highlightOnHover verticalSpacing="sm">
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Image</Table.Th>
                                    <Table.Th>Title</Table.Th>
                                    <Table.Th>Price</Table.Th>
                                    <Table.Th>Stock</Table.Th>
                                    <Table.Th>Status</Table.Th>
                                    <Table.Th>Actions</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>{productRows}</Table.Tbody>
                        </Table>
                    </Paper>
                )}
                {!isInitialLoading && !productError && products.length === 0 && ( // Show empty state only if not initial loading, no error, and no products
                    <Paper withBorder p="xl" radius="md" mt="md" className="text-center bg-gray-50">
                        <IconClipboardList size={48} stroke={1.5} className="text-gray-400 mx-auto mb-4" />
                        <Text c="dimmed">You haven't added any products yet.</Text>
                        <Button
                            component={Link}
                            href="/dashboard/vendor/products/new"
                            mt="md"
                            leftSection={<IconPlus size={16} />}
                        >
                            Add Your First Product
                        </Button>
                    </Paper>
                )}

                {/* Optional: Link to view all vendor orders */}
                 <Group mt="xl">
                     <Button component={Link} href="/dashboard/vendor/orders" variant='outline'>
                         View My Orders
                     </Button>
                 </Group>

            </Container>
        </RoleProtected>
    );
}
