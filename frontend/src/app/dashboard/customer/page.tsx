// src/app/dashboard/customer/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '@/utils/axios';
import { useAuth } from '@/contexts/AuthContext';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import Link from 'next/link';
import {
    Container, Title, Button, Table, Alert, Text, Group, Badge, Tabs, Paper, SimpleGrid, Pagination, LoadingOverlay, Box, ThemeIcon
} from '@mantine/core';
import { Skeleton } from '@/components/ui/skeleton'; // For affiliate stats loading
import {
    IconAlertCircle, IconUserCircle, IconClipboardList, IconHome, IconSettings, IconReceipt, IconMapPin, IconAffiliate, IconChartBar, IconUsers, IconShoppingCart, IconTrendingUp, IconCurrencyDollar
} from '@tabler/icons-react';
import { format } from 'date-fns';
import { formatCurrency } from '@/utils/formatters'; // For currency formatting
import { cn } from '@/lib/utils'; // For conditional class names

// --- Types ---
interface CustomerOrder {
    id: number;
    created_at: string;
    total_amount: string;
    status: string;
}

interface UserProfile {
    id: number;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
    affiliate_code?: string; // Add this line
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

// --- Affiliate Stats Types (copied from affiliate/products/page.tsx) ---
interface ReferralDetail {
    id: number;
    commission_amount: string;
    status: string;
    created_at: string;
}
interface AffiliatePerformanceStats {
    affiliate_code: string;
    referral_link_base: string;
    total_referrals: number;
    total_sales_from_referrals: string;
    pending_commission: string;
    approved_commission: string;
    paid_commission: string;
    referrals: ReferralDetail[];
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

const getReferralStatusColor = (status: string): string => {
    switch (status?.toUpperCase()) {
        case 'PENDING': return 'yellow';      // Referral captured, order not complete
        case 'COMPLETED': return 'blue';      // Order complete, commission pending approval
        case 'APPROVED': return 'teal';       // Commission approved for payout
        case 'PAID': return 'green';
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
            <Table.Td>{formatCurrency(order.total_amount)}</Table.Td>
            <Table.Td>
                <Button component={Link} href={`/dashboard/customer/orders/${order.id}`} variant="outline" size="xs">View Details</Button>
            </Table.Td>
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

const AffiliateStatsSection = ({ user }: { user: UserProfile | null }) => {
    const [affiliateStats, setAffiliateStats] = useState<AffiliatePerformanceStats | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAffiliatePerformance = useCallback(async () => {
        // Check if the user object has affiliate_code directly, or if you need to fetch full user details first
        // For this example, assuming `user` from AuthContext might have `affiliate_code`
        // @ts-ignore // Assuming user object from AuthContext might have affiliate_code
        if (!user || !user.affiliate_code) {
            // Not an affiliate or affiliate code not available on the user object
            setAffiliateStats(null);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<AffiliatePerformanceStats>('/affiliates/dashboard/');
            setAffiliateStats(response.data);
        } catch (err: any) {
            console.error("Failed to fetch affiliate stats:", err);
            setError(err.response?.data?.detail || err.message || "Could not load your affiliate performance data.");
        } finally {
            setIsLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchAffiliatePerformance();
    }, [fetchAffiliatePerformance]);

    // @ts-ignore
    if (!user?.affiliate_code) {
        return (
            <Paper withBorder p="md" mt="xl">
                <Title order={4} mb="md">Affiliate Performance</Title>
                <Text c="dimmed">You are not currently an affiliate. Interested in earning commissions?</Text>
                <Button component={Link} href="/affiliate/join" mt="sm" variant="light">Learn More</Button> {/* Example link */}
            </Paper>
        );
    }

    return (
        <Paper withBorder p="md" mt="xl" pos="relative">
            <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
            <Title order={4} mb="lg" display="flex" style={{ alignItems: 'center' }}>
                <IconChartBar size={24} style={{ marginRight: '8px' }} /> Affiliate Performance
            </Title>
            {error && <Alert color="red" title="Error" icon={<IconAlertCircle />} mb="md">{error}</Alert>}
            
            {isLoading && !affiliateStats && (
                 <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="lg">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Paper key={i} p="md" withBorder radius="md">
                            <Skeleton height={16} width="60%" mb="sm" />
                            <Skeleton height={24} width="80%" />
                        </Paper>
                    ))}
                </SimpleGrid>
            )}

            {!isLoading && !error && affiliateStats && (
                <>
                    <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="lg" mb="xl">
                        <StatDisplayCard
                            icon={IconUsers}
                            title="Total Referrals"
                            value={(affiliateStats.total_referrals ?? 0).toString()}
                        />
                        <StatDisplayCard
                            icon={IconShoppingCart}
                            title="Sales via Your Links"
                            value={formatCurrency(affiliateStats.total_sales_from_referrals ?? "0.00")}
                        />
                        <StatDisplayCard
                            icon={IconTrendingUp}
                            title="Pending Commission"
                            value={formatCurrency(affiliateStats.pending_commission ?? "0.00")}
                            color="orange"
                        />
                        <StatDisplayCard
                            icon={IconCurrencyDollar}
                            title="Approved Commission"
                            value={formatCurrency(affiliateStats.approved_commission ?? "0.00")}
                            color="teal"
                        />
                        {/* Optionally display paid commission as well */}
                        {/* <StatDisplayCard
                            icon={IconCurrencyDollar}
                            title="Paid Commission"
                            value={formatCurrency(affiliateStats.paid_commission ?? "0.00")}
                            color="green" /> */}
                    </SimpleGrid>

                    {affiliateStats.referrals && affiliateStats.referrals.length > 0 && (
                        <div>
                            <Title order={5} mb="md">Recent Referrals</Title>
                            <Table striped highlightOnHover withTableBorder verticalSpacing="xs" fz="sm">
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Date</Table.Th>
                                        <Table.Th>Commission</Table.Th>
                                        <Table.Th>Status</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {affiliateStats.referrals.map(ref => (
                                        <Table.Tr key={ref.id}>
                                            <Table.Td>{ref.created_at ? format(new Date(ref.created_at), 'MMM d, yyyy') : 'N/A'}</Table.Td>
                                            <Table.Td>{formatCurrency(ref.commission_amount)}</Table.Td>
                                            <Table.Td><Badge color={getReferralStatusColor(ref.status)} variant="light">{ref.status}</Badge></Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </div>
                    )}
                </>
            )}
            {!isLoading && !error && !affiliateStats && user?.affiliate_code && <Text c="dimmed">No affiliate performance data available yet.</Text>}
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
        // --- FIX: Add guard to prevent API call if user is not yet authenticated ---
        if (!user) {
            return;
        }
        setIsLoadingRecent(true);
        setErrorRecent(null);
        try {
            const response = await api.get<{ results: CustomerOrder[], count: number }>('/orders/?limit=5'); // Corrected path & added pagination structure
            setRecentOrders(response.data?.results || []); // Pass only the results array to the state setter
        } catch (err: any) {
            console.error("Failed to fetch recent orders:", err);
            setErrorRecent(err.response?.data?.detail || err.message || "Could not load recent orders.");
        } finally {
            setIsLoadingRecent(false);
        }
    }, [user]); // --- FIX: Add user dependency to re-create this function when user logs in ---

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
            <Table.Td>{formatCurrency(order.total_amount)}</Table.Td>
            <Table.Td>
                <Button component={Link} href={`/dashboard/customer/orders/${order.id}`} variant="outline" size="xs">View Details</Button>
            </Table.Td>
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
                    {user?.affiliate_code && <Tabs.Tab value="affiliate" leftSection={<IconAffiliate size={16} />}>Affiliate Stats</Tabs.Tab>}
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
                    {user?.affiliate_code && <Tabs.Panel value="affiliate">{activeTab === 'affiliate' && <AffiliateStatsSection user={user as UserProfile} />}</Tabs.Panel>}
                </Box>
            </Tabs>
        </Container>
    );
}

// Helper component for Stat Display Cards (Mantine specific)
interface StatDisplayCardProps {
    icon: React.ElementType;
    title: string;
    value: string;
    color?: string; // Mantine color name
}
const StatDisplayCard: React.FC<StatDisplayCardProps> = ({ icon: Icon, title, value, color = "blue" }) => (
    <Paper withBorder p="md" radius="md" shadow="xs">
        <Group wrap="nowrap" align="flex-start">
            <ThemeIcon color={color} variant="light" size={38} radius="md"><Icon size="1.4rem" /></ThemeIcon>
            <div>
                <Text c="dimmed" tt="uppercase" fw={700} fz="xs">{title}</Text>
                <Text fw={700} fz="xl">{value}</Text>
            </div>
        </Group>
    </Paper>
);
