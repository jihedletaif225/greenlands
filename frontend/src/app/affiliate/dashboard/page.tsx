// src/app/affiliate/dashboard/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/utils/axios';
import { toast } from 'sonner';
import { formatCurrency, formatDate } from '@/utils/formatters'; // Assuming you have these
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Copy, Info, ExternalLink, BarChart2, Link as LinkIcon, Users, CheckCircle, Clock, DollarSign } from 'lucide-react';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'; // Or your preferred loading component
import Link from 'next/link';

// --- Types ---
// Matches the structure of AffiliateReferralSerializer in Django
interface Referral {
    id: number;
    product_title: string | null; // Add if you include product details in serializer
    referred_user_username: string | null; // Add if you include user details
    order_id: number | null;
    commission_amount: string; // Comes as string from DecimalField
    status: 'PENDING' | 'COMPLETED' | 'APPROVED' | 'PAID' | 'REJECTED'; // Match model choices
    created_at: string; // Comes as ISO string
}

// Matches the structure of AffiliateStatsSerializer in Django
interface AffiliateStats {
    affiliate_code: string;
    referral_link_base: string;
    total_referrals: number;
    pending_commission: string; // Comes as string
    approved_commission: string; // Comes as string
    paid_commission: string; // Comes as string
    referrals: Referral[]; // List of recent referrals
}

export default function AffiliateDashboardPage() {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const [stats, setStats] = useState<AffiliateStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDashboardData = useCallback(async () => {
        if (!isAuthenticated) {
            // Don't fetch if not authenticated, handled by effect below
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<AffiliateStats>('/affiliates/dashboard/');
            setStats(response.data);
        } catch (err: any) {
            console.error("Error fetching affiliate dashboard:", err);
            const errorMessage = err.response?.data?.detail || 'Failed to load dashboard data.';
            setError(errorMessage);
            if (err.response?.status === 404 && errorMessage.includes('Affiliate code not found')) {
                setError("Your affiliate account is not yet fully active or missing a code. Please contact support if this persists.");
            }
        } finally {
            setIsLoading(false);
        }
    }, [isAuthenticated]); // Depend on authentication status

    useEffect(() => {
        // Wait for auth to finish loading
        if (!authLoading) {
            if (isAuthenticated) {
                fetchDashboardData();
            } else {
                // Handle case where user is definitely not logged in (optional: redirect or show message)
                setError("Please log in to view your affiliate dashboard.");
                setIsLoading(false);
            }
        }
    }, [authLoading, isAuthenticated, fetchDashboardData]);

    const handleCopyLink = (link: string) => {
        navigator.clipboard.writeText(link)
            .then(() => toast.success('Referral link copied!'))
            .catch(() => toast.error('Failed to copy link.'));
    };

    // --- Render Logic ---

    if (authLoading || (isLoading && !stats && !error)) {
        return <GlobalLoadingSpinner />; // Show loader while auth or initial data fetch is happening
    }

    if (!isAuthenticated || error) {
        return (
            <div className="container mx-auto px-4 py-12 flex justify-center">
                <Alert variant="destructive" className="max-w-lg">
                    <Info className="h-4 w-4" />
                    <AlertTitle>Access Denied</AlertTitle>
                    <AlertDescription>
                        {error || 'You must be logged in to view the affiliate dashboard.'}
                        {!isAuthenticated && (
                            <Button variant="link" className="p-0 h-auto ml-1" asChild>
                                <Link href="/login?next=/affiliate/dashboard">Log In</Link>
                            </Button>
                        )}
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    if (!stats) {
        // Should ideally be caught by loading/error states, but as a fallback
        return <div className="container mx-auto px-4 py-8 text-center">No data available.</div>;
    }

    // --- Main Dashboard Content ---
    return (
        <div className="container mx-auto px-4 py-8 space-y-8 max-w-7xl">
            <h1 className="text-3xl font-bold text-gray-800">Affiliate Dashboard</h1>

            {/* Referral Link Section */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center"><LinkIcon className="mr-2 h-5 w-5" /> Your Referral Link</CardTitle>
                    <CardDescription>Share this link to earn commissions. It tracks users who visit via your code: <code>{stats.affiliate_code}</code></CardDescription>
                </CardHeader>
                <CardContent className="flex items-center space-x-2">
                    <Input value={stats.referral_link_base} readOnly className="flex-grow" />
                    <Button variant="outline" size="icon" onClick={() => handleCopyLink(stats.referral_link_base)}>
                        <Copy className="h-4 w-4" />
                    </Button>
                </CardContent>
            </Card>

            {/* Stats Overview Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total_referrals}</div>
                        <p className="text-xs text-muted-foreground">Successful orders via your link</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending Commission</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(stats.pending_commission)}</div>
                        <p className="text-xs text-muted-foreground">Earned, awaiting approval</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Approved Commission</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(stats.approved_commission)}</div>
                        <p className="text-xs text-muted-foreground">Approved, awaiting payout</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(stats.paid_commission)}</div>
                        <p className="text-xs text-muted-foreground">Commission already paid out</p>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Referrals Section */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center"><BarChart2 className="mr-2 h-5 w-5" /> Recent Referrals</CardTitle>
                    <CardDescription>Your last 10 successful referrals.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Commission</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {stats.referrals.length > 0 ? (
                                stats.referrals.map((ref) => (
                                    <TableRow key={ref.id}>
                                        <TableCell>{formatDate(ref.created_at)}</TableCell>
                                        <TableCell>{ref.order_id ? `#${ref.order_id}` : 'N/A'}</TableCell>
                                        <TableCell>{formatCurrency(ref.commission_amount)}</TableCell>
                                        <TableCell>
                                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                ref.status === 'PAID' ? 'bg-green-100 text-green-800' :
                                                ref.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                                                ref.status === 'COMPLETED' ? 'bg-yellow-100 text-yellow-800' :
                                                ref.status === 'PENDING' ? 'bg-gray-100 text-gray-800' :
                                                'bg-red-100 text-red-800' // Rejected
                                            }`}>
                                                {ref.status}
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground">No recent referrals found.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

             {/* Link to browse products */}
             <div className="text-center">
                 <Button variant="outline" asChild>
                    <Link href="/affiliate/products">
                        <ExternalLink className="mr-2 h-4 w-4" /> Browse Products to Promote
                    </Link>
                 </Button>
             </div>
        </div>
    );
}