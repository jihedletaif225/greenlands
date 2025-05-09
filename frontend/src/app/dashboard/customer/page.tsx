// src/app/dashboard/customer/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '@/utils/axios';
import { useAuth } from '@/contexts/AuthContext';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import Link from 'next/link';
import {
    Container, Title, Button, Table, Alert, Text, Group, Badge, Tabs, Paper, SimpleGrid, Pagination, LoadingOverlay, Box
} from '@mantine/core';
import {
    IconAlertCircle, IconUserCircle, IconClipboardList, IconHome, IconSettings, IconReceipt, IconMapPin
} from '@tabler/icons-react';
import { format } from 'date-fns';

// --- Types ---
interface CustomerOrder {
    id: number;
    created_at: string;
    total_price: string;
    status: string;
}

interface UserProfile {
    id: number;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
}

interface Address {
    id: number;
    street_address: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    is_default_shipping: boolean;
    is_default_billing: boolean;
}

// --- Helper Functions ---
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

// --- Sub-Components ---

const AllOrdersSection = ({ userId }: { userId: number | undefined }) => {
    const [allOrders, setAllOrders] = useState<CustomerOrder[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const ORDERS_PER_PAGE = 10;

    const fetchAllOrders = useCallback(async (page: number) => {
        if (!userId) return;
        setIsLoading(true);
        setError(null);
        try {
            // *** CHANGED URL HERE ***
            const response = await api.get<{ results: CustomerOrder[], count: number }>(`/orders/?page=${page}&limit=${ORDERS_PER_PAGE}`);
            setAllOrders(response.data.results || []);
            setTotalPages(Math.ceil((response.data.count || 0) / ORDERS_PER_PAGE));
        } catch (err: any) {
            console.error("Failed to fetch all orders:", err);
            setError(err.response?.data?.detail || err.message || "Could not load your orders.");
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchAllOrders(currentPage);
    }, [currentPage, fetchAllOrders]);

    const orderRows = allOrders.map((order) => (
        <Table.Tr key={order.id}>
            <Table.Td><Text c="indigo" fw={500} style={{ cursor: 'pointer' }}>#{order.id}</Text></Table.Td>
            <Table.Td>{format(new Date(order.created_at), 'PPpp')}</Table.Td>
            <Table.Td><Badge color={getStatusColor(order.status)} variant="light">{order.status?.replace('_', ' ') || 'N/A'}</Badge></Table.Td>
            <Table.Td>${parseFloat(order.total_price).toFixed(2)}</Table.Td>
            <Table.Td><Button variant="outline" size="xs">View Details</Button></Table.Td>
        </Table.Tr>
    ));

    return (
        <Paper withBorder p="md" mt="xl" pos="relative">
             <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
             <Title order={4} mb="md">All Orders</Title>
             {error && <Alert color="red" title="Error" icon={<IconAlertCircle />} mb="md">{error}</Alert>}
             {!error && allOrders.length > 0 && (
                 <>
                    <Table striped highlightOnHover withTableBorder mb="md" verticalSpacing="sm">
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>Order ID</Table.Th>
                                <Table.Th>Date Placed</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Total</Table.Th>
                                <Table.Th>Actions</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>{orderRows}</Table.Tbody>
                    </Table>
                    {totalPages > 1 && (
                        <Group justify="center" mt="lg">
                            <Pagination total={totalPages} value={currentPage} onChange={setCurrentPage} />
                        </Group>
                    )}
                 </>
             )}
             {!isLoading && !error && allOrders.length === 0 && <Text c="dimmed">No orders found.</Text>}
        </Paper>
    );
};

const ProfileSection = ({ userId }: { userId: number | undefined }) => {
    // ... (Implementation remains the same, uses /auth/me/) ...
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchProfile = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<UserProfile>('/auth/me/');
            setProfile(response.data);
        } catch (err: any) {
             console.error("Failed to fetch profile:", err);
            setError(err.response?.data?.detail || err.message || "Could not load profile.");
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const handleProfileUpdate = async (formData: any) => { console.log("Updating profile...", formData); };
    const handlePasswordChange = async (passwordData: any) => { console.log("Changing password...", passwordData); };

    return (
         <Paper withBorder p="md" mt="xl" pos="relative">
             <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
             <Title order={4} mb="md">Manage Profile</Title>
             {error && <Alert color="red" title="Error" icon={<IconAlertCircle />} mb="md">{error}</Alert>}
             {!isLoading && !error && profile && (
                <Box>
                    <Text>Username: {profile.username}</Text>
                    <Text>Email: {profile.email}</Text>
                    <Text>First Name: {profile.first_name || 'N/A'}</Text>
                    <Text>Last Name: {profile.last_name || 'N/A'}</Text>
                    <Button mt="md" onClick={() => handleProfileUpdate({})}>Save Profile (Placeholder)</Button>
                    <Title order={5} mt="xl" mb="sm">Change Password</Title>
                     <Button mt="md" onClick={() => handlePasswordChange({})}>Change Password (Placeholder)</Button>
                </Box>
             )}
             {!isLoading && !error && !profile && <Text c="dimmed">Could not load profile data.</Text>}
         </Paper>
    );
};

const AddressSection = ({ userId }: { userId: number | undefined }) => {
    // Assuming addresses are also under /api/ and have a 'my/' endpoint
    // If addresses are under /api/addresses/, this call is correct.
    // If addresses are under /api/ like orders, change to '/my-addresses/' or similar
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

     const fetchAddresses = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        setError(null);
        try {
            // *** CHECK THIS URL based on your addresses app urls.py ***
            const response = await api.get<Address[]>('/addresses/my/');
            setAddresses(response.data || []);
        } catch (err: any) {
             console.error("Failed to fetch addresses:", err);
            setError(err.response?.data?.detail || err.message || "Could not load addresses.");
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

    return (
         <Paper withBorder p="md" mt="xl" pos="relative">
             <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
             <Group justify="space-between" mb="md">
                <Title order={4}>Manage Addresses</Title>
                <Button size="sm" variant='outline'>Add New Address</Button>
             </Group>
             {error && <Alert color="red" title="Error" icon={<IconAlertCircle />} mb="md">{error}</Alert>}
             {!isLoading && !error && addresses.length > 0 && (
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
                    {addresses.map(addr => (
                        <Paper key={addr.id} withBorder p="md" radius="md" shadow="xs">
                            <Text fw={500}>{addr.street_address}</Text>
                            <Text size="sm">{addr.city}, {addr.state} {addr.postal_code}</Text>
                            <Text size="sm">{addr.country}</Text>
                            <Group mt="xs">
                                {addr.is_default_shipping && <Badge size="sm" color="blue" variant='light'>Default Shipping</Badge>}
                                {addr.is_default_billing && <Badge size="sm" color="green" variant='light'>Default Billing</Badge>}
                            </Group>
                            <Group mt="md" gap="xs">
                                <Button variant="outline" size="xs">Edit</Button>
                                <Button variant="outline" size="xs" color="red">Delete</Button>
                            </Group>
                        </Paper>
                    ))}
                </SimpleGrid>
             )}
              {!isLoading && !error && addresses.length === 0 && <Text c="dimmed">No addresses saved.</Text>}
         </Paper>
    );
};


// --- Main Page Component ---
export default function CustomerDashboardPage() {
    const { user } = useAuth();
    const [recentOrders, setRecentOrders] = useState<CustomerOrder[]>([]);
    const [isLoadingRecent, setIsLoadingRecent] = useState(true);
    const [errorRecent, setErrorRecent] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string | null>('overview');

    useEffect(() => { document.title = 'My Dashboard - GreenLands'; }, []);

    const fetchRecentOrders = useCallback(async () => {
        setIsLoadingRecent(true);
        setErrorRecent(null);
        try {
            // *** CHANGED URL HERE ***
            const response = await api.get<{ results: CustomerOrder[], count: number }>('/orders/?limit=5'); // Corrected path & added pagination structure
            // --- FIX: Use response.data.results ---
            setRecentOrders(response.data?.results || []); // Pass only the results array to the state setter
        } catch (err: any) {
            console.error("Failed to fetch recent orders:", err);
            setErrorRecent(err.response?.data?.detail || err.message || "Could not load recent orders.");
        } finally {
            setIsLoadingRecent(false);
        }
    }, []);

    useEffect(() => {
        if (activeTab === 'overview') {
             fetchRecentOrders();
        }
    }, [activeTab, fetchRecentOrders]);

    const recentOrderRows = recentOrders.map((order) => (
        <Table.Tr key={order.id}>
            <Table.Td><Text c="indigo" fw={500} style={{ cursor: 'pointer' }}>#{order.id}</Text></Table.Td>
            <Table.Td>{format(new Date(order.created_at), 'PPpp')}</Table.Td>
            <Table.Td><Badge color={getStatusColor(order.status)} variant="light">{order.status?.replace('_', ' ') || 'N/A'}</Badge></Table.Td>
            <Table.Td>${parseFloat(order.total_price).toFixed(2)}</Table.Td>
            <Table.Td><Button variant="outline" size="xs">View Details</Button></Table.Td>
        </Table.Tr>
    ));

    return (
        <Container size="lg" my="xl">
            <Group justify="space-between" mb="lg">
                <Title order={2}>My Dashboard</Title>
                 <Button variant="subtle" leftSection={<IconUserCircle size={16} />} onClick={() => setActiveTab('profile')}>
                    My Profile
                </Button>
            </Group>

            {user && (<Text mb="lg">Welcome back, {user.username}!</Text>)}

            <Tabs value={activeTab} onChange={setActiveTab} variant="pills" radius="md">
                <Tabs.List grow>
                    <Tabs.Tab value="overview" leftSection={<IconHome size={16} />}>Overview</Tabs.Tab>
                    <Tabs.Tab value="allOrders" leftSection={<IconReceipt size={16} />}>All Orders</Tabs.Tab>
                    <Tabs.Tab value="addresses" leftSection={<IconMapPin size={16} />}>Addresses</Tabs.Tab>
                    <Tabs.Tab value="profile" leftSection={<IconSettings size={16} />}>Profile Settings</Tabs.Tab>
                </Tabs.List>

                <Box mt="lg">
                    <Tabs.Panel value="overview">
                        <Title order={3} mb="md">Recent Orders</Title>
                        <Paper withBorder radius="md" pos="relative">
                            <LoadingOverlay visible={isLoadingRecent} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
                            {errorRecent && (<Alert icon={<IconAlertCircle size="1rem" />} title="Error" color="red" m="md">{errorRecent}</Alert>)}
                            {!errorRecent && recentOrders.length > 0 && (
                                <Table striped highlightOnHover withTableBorder verticalSpacing="sm">
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Order ID</Table.Th><Table.Th>Date Placed</Table.Th><Table.Th>Status</Table.Th><Table.Th>Total</Table.Th><Table.Th>Actions</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>{recentOrderRows}</Table.Tbody>
                                </Table>
                            )}
                            {!isLoadingRecent && !errorRecent && recentOrders.length === 0 && (
                                <Text c="dimmed" ta="center" p="xl">
                                    <IconClipboardList size={40} stroke={1.5} style={{ margin: '0 auto', display: 'block', marginBottom: '1rem' }} />
                                    You haven't placed any orders yet.
                                </Text>
                            )}
                        </Paper>
                         <Group justify="flex-end" mt="md">
                             <Button variant='light' onClick={() => setActiveTab('allOrders')}>View All Orders</Button>
                         </Group>
                    </Tabs.Panel>

                    <Tabs.Panel value="allOrders">{activeTab === 'allOrders' && <AllOrdersSection userId={user?.id} />}</Tabs.Panel>
                    <Tabs.Panel value="addresses">{activeTab === 'addresses' && <AddressSection userId={user?.id} />}</Tabs.Panel>
                    <Tabs.Panel value="profile">{activeTab === 'profile' && <ProfileSection userId={user?.id} />}</Tabs.Panel>
                </Box>
            </Tabs>
        </Container>
    );
}
