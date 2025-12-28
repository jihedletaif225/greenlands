// src/app/affiliate/dashboard/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/components/providers/client-user-provider';
import api from '@/utils/axios';
import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/formatters';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Copy, Info, ExternalLink, Link as LinkIcon, Users, CheckCircle, Clock, DollarSign, Wallet, AlertCircle } from 'lucide-react';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'; // Or your preferred loading component
import Link from 'next/link';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge'; // Added Badge import
import { API_ENDPOINTS } from '@/lib/constants';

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
    total_sales_from_referrals: string; // Added for new stats
}

export default function AffiliateDashboardPage() {
    const { isAuthenticated, isLoading: authLoading } = useUser();
    const [stats, setStats] = useState<AffiliateStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // Payout-related state
    const [showPayoutDialog, setShowPayoutDialog] = useState(false);
    const [requestingPayout, setRequestingPayout] = useState(false);
    const [payoutForm, setPayoutForm] = useState({
        amount: '',
        payment_method: 'PAYPAL',
        payment_details: '',
    });
    
    // Payout constants
    const MINIMUM_PAYOUT = 50; // $50 minimum payout
    const PAYOUT_METHODS = [
        { value: 'PAYPAL', label: 'PayPal', description: 'Fastest payout method (1-2 business days)', icon: '💳' },
        { value: 'BANK_TRANSFER', label: 'Bank Transfer', description: 'Direct to your bank account (3-5 business days)', icon: '🏦' },
        { value: 'WISE', label: 'Wise', description: 'International transfers (2-3 business days)', icon: '🌍' },
        { value: 'POST_TRANSFER', label: 'Post Transfer', description: 'Traditional bank transfer (5-7 business days)', icon: '📮' },
    ];

    const fetchDashboardData = useCallback(async () => {
        // Only fetch if authenticated
        if (!isAuthenticated) {
            setIsLoading(false);
            setError("Please log in to view your affiliate dashboard.");
            return;
        }
        
        setIsLoading(true);
        setError(null);
        try {
            const response = await api.get<AffiliateStats>('/affiliates/dashboard/');
            console.log('Affiliate dashboard response:', response.data);
            setStats(response.data);
        } catch (err: unknown) {
            console.error("Error fetching affiliate dashboard:", err);
            let errorMessage = 'Failed to load dashboard data.';
            
            if (axios.isAxiosError(err)) {
                const axiosError = err as AxiosError<{detail?: string}>;
                errorMessage = axiosError.response?.data?.detail || errorMessage;
                
                if (axiosError.response?.status === 404 && errorMessage.includes('Affiliate code not found')) {
                    setError("Your affiliate account is not yet fully active. Please contact support if this persists.");
                    return;
                }
            }
            
            setError(errorMessage);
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

    const handleRequestPayout = async () => {
        if (!payoutForm.amount || !payoutForm.payment_details) {
            toast.error("Please fill in all required fields");
            return;
        }

        const amount = parseFloat(payoutForm.amount);
        if (amount < MINIMUM_PAYOUT) {
            toast.error(`Minimum payout amount is $${MINIMUM_PAYOUT}`);
            return;
        }

        const approvedAmount = parseFloat(stats?.approved_commission || '0');
        if (amount > approvedAmount) {
            toast.error("Amount exceeds your available approved balance");
            return;
        }

        try {
            setRequestingPayout(true);
            
            await api.post(API_ENDPOINTS.ORDERS.AFFILIATE_PAYOUT_REQUESTS, {
                amount: amount,
                payment_method: payoutForm.payment_method,
                payment_details: payoutForm.payment_details,
            });

            toast.success("Payout request submitted successfully");
            setShowPayoutDialog(false);
            setPayoutForm({ amount: '', payment_method: 'PAYPAL', payment_details: '' });
            fetchDashboardData(); // Refresh data
        } catch (error: unknown) {
            console.error('Error requesting payout:', error);
            let errorMessage = "Failed to submit payout request";
            
            if (axios.isAxiosError(error)) {
                const axiosError = error as AxiosError<{error?: string}>;
                errorMessage = axiosError.response?.data?.error || errorMessage;
            }
            
            toast.error(errorMessage);
        } finally {
            setRequestingPayout(false);
        }
    };

    // --- Render Logic ---

    if (authLoading || (isLoading && !stats && !error)) {
        return <GlobalLoadingSpinner />; // Show loader while auth or initial data fetch is happening
    }

    if (!isAuthenticated) {
        return (
            <div className="container mx-auto px-4 py-12 max-w-4xl">
                <div className="text-center space-y-8">
                    <div className="space-y-4">
                        <h1 className="text-4xl font-bold text-gray-800">Join Our Affiliate Program</h1>
                        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                            Earn commissions by promoting our products. Join thousands of successful affiliates!
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                        <Card className="text-center p-6">
                            <div className="text-3xl mb-4">💰</div>
                            <h3 className="text-lg font-semibold mb-2">Earn Up to 15%</h3>
                            <p className="text-gray-600">Commission on every sale you refer</p>
                        </Card>
                        <Card className="text-center p-6">
                            <div className="text-3xl mb-4">🚀</div>
                            <h3 className="text-lg font-semibold mb-2">Easy to Start</h3>
                            <p className="text-gray-600">Get your unique referral link instantly</p>
                        </Card>
                        <Card className="text-center p-6">
                            <div className="text-3xl mb-4">📊</div>
                            <h3 className="text-lg font-semibold mb-2">Track Performance</h3>
                            <p className="text-gray-600">Real-time analytics and reporting</p>
                        </Card>
                    </div>

                    <div className="space-y-4">
                        <Button size="lg" asChild>
                            <Link href="/sign-up?next=/account/affiliate">
                                Join Affiliate Program
                            </Link>
                        </Button>
                        <p className="text-sm text-gray-500">
                            Already have an account?{' '}
                            <Link href="/sign-in?next=/account/affiliate" className="text-blue-600 hover:underline">
                                Sign in to your affiliate dashboard
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto px-4 py-12 flex justify-center">
                <Alert variant="destructive" className="max-w-lg">
                    <Info className="h-4 w-4" />
                    <AlertTitle>Access Denied</AlertTitle>
                    <AlertDescription>
                        {error}
                        {!isAuthenticated && (
                            <Button variant="link" className="p-0 h-auto ml-1" asChild>
                                <Link href="/sign-in?next=/affiliate/dashboard">Log In</Link>
                            </Button>
                        )}
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    if (!stats) {
        // Should ideally be caught by loading/error states, but as a fallback
        console.log('Stats is null or undefined');
        return <div className="container mx-auto px-4 py-8 text-center">No data available.</div>;
    }

    console.log('Rendering dashboard with stats:', stats);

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

            {/* Test Div - Remove this after debugging */}
            <div style={{backgroundColor: 'red', color: 'white', padding: '10px', margin: '10px 0'}}>
                TEST: Affiliate Statistics Component Should Be Here
            </div>

            {/* Affiliate Statistics Section */}
            <Card className="mb-8">
                <CardHeader>
                    <CardTitle>Affiliate Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <h3 className="text-sm font-medium text-blue-600">Total Referrals</h3>
                                <p className="text-2xl font-bold text-blue-900">{stats.total_referrals}</p>
                            </div>
                            <div className="bg-green-50 p-4 rounded-lg">
                                <h3 className="text-sm font-medium text-green-600">Sales via Your Links</h3>
                                <p className="text-2xl font-bold text-green-900">{formatCurrency(parseFloat(stats.total_sales_from_referrals))}</p>
                            </div>
                            <div className="bg-orange-50 p-4 rounded-lg">
                                <h3 className="text-sm font-medium text-orange-600">Pending Commission</h3>
                                <p className="text-2xl font-bold text-orange-900">{formatCurrency(parseFloat(stats.pending_commission))}</p>
                            </div>
                            <div className="bg-teal-50 p-4 rounded-lg">
                                <h3 className="text-sm font-medium text-teal-600">Approved Commission</h3>
                                <p className="text-2xl font-bold text-teal-900">{formatCurrency(parseFloat(stats.approved_commission))}</p>
                            </div>
                        </div>
                        {stats.referrals && stats.referrals.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Recent Referrals</h3>
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Commission</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {stats.referrals.map((ref) => (
                                                <TableRow key={ref.id}>
                                                    <TableCell>{formatDate(ref.created_at)}</TableCell>
                                                    <TableCell>{formatCurrency(parseFloat(ref.commission_amount))}</TableCell>
                                                    <TableCell>
                                                        <Badge>{ref.status}</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        )}
                    </div>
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
                        <div className="text-2xl font-bold">{formatCurrency(parseFloat(stats.pending_commission))}</div>
                        <p className="text-xs text-muted-foreground">Earned, awaiting approval</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Approved Commission</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(parseFloat(stats.approved_commission))}</div>
                        <p className="text-xs text-muted-foreground">Approved, awaiting payout</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(parseFloat(stats.paid_commission))}</div>
                        <p className="text-xs text-muted-foreground">Commission already paid out</p>
                    </CardContent>
                </Card>
            </div>

            {/* Payout Section - Always Visible */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Wallet className="h-5 w-5" />
                        Request Payout
                    </CardTitle>
                    <CardDescription>
                        Request a payout of your approved commissions. Minimum payout amount is ${MINIMUM_PAYOUT}.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Balance Progress */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span>Approved Balance</span>
                            <span className="font-medium">{formatCurrency(parseFloat(stats.approved_commission))}</span>
                        </div>
                        <Progress 
                            value={Math.min((parseFloat(stats.approved_commission) / MINIMUM_PAYOUT) * 100, 100)} 
                            className="h-2"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Minimum: ${MINIMUM_PAYOUT}</span>
                            <span>{parseFloat(stats.approved_commission) >= MINIMUM_PAYOUT ? 'Eligible' : 'Insufficient'}</span>
                        </div>
                    </div>

                    {/* Payout Button - Always Visible */}
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <p className="text-sm text-muted-foreground mb-2">
                                {parseFloat(stats.approved_commission) >= MINIMUM_PAYOUT 
                                    ? "You're eligible for a payout!" 
                                    : `You need $${MINIMUM_PAYOUT - parseFloat(stats.approved_commission)} more to be eligible.`
                                }
                            </p>
                        </div>
                        <Dialog open={showPayoutDialog} onOpenChange={setShowPayoutDialog}>
                            <DialogTrigger asChild>
                                <Button 
                                    variant={parseFloat(stats.approved_commission) >= MINIMUM_PAYOUT ? "default" : "outline"}
                                    disabled={requestingPayout}
                                    className="flex items-center gap-2"
                                >
                                    <Wallet className="h-4 w-4" />
                                    {parseFloat(stats.approved_commission) >= MINIMUM_PAYOUT 
                                        ? "Request Payout" 
                                        : "View Payout Options"
                                    }
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Request Payout</DialogTitle>
                                    <DialogDescription>
                                        Request a payout of your approved commissions. Minimum amount is ${MINIMUM_PAYOUT}.
                                    </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="amount">Amount (USD)</Label>
                                        <Input
                                            id="amount"
                                            type="number"
                                            min={MINIMUM_PAYOUT}
                                            max={parseFloat(stats.approved_commission)}
                                            step="0.01"
                                            value={payoutForm.amount}
                                            onChange={(e) => setPayoutForm(prev => ({ ...prev, amount: e.target.value }))}
                                            placeholder={`Minimum $${MINIMUM_PAYOUT}`}
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Available: {formatCurrency(parseFloat(stats.approved_commission))}
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="payment_method">Payment Method</Label>
                                        <Select 
                                            value={payoutForm.payment_method} 
                                            onValueChange={(value) => setPayoutForm(prev => ({ ...prev, payment_method: value }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {PAYOUT_METHODS.map((method) => (
                                                    <SelectItem key={method.value} value={method.value}>
                                                        <div className="flex items-center gap-2">
                                                            <span>{method.icon}</span>
                                                            <div>
                                                                <div className="font-medium">{method.label}</div>
                                                                <div className="text-xs text-muted-foreground">{method.description}</div>
                                                            </div>
                                                        </div>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="payment_details">Payment Details</Label>
                                        <Textarea
                                            id="payment_details"
                                            value={payoutForm.payment_details}
                                            onChange={(e) => setPayoutForm(prev => ({ ...prev, payment_details: e.target.value }))}
                                            placeholder="Enter your payment details (email, account number, etc.)"
                                            rows={3}
                                        />
                                    </div>

                                    {parseFloat(stats.approved_commission) < MINIMUM_PAYOUT && (
                                        <Alert>
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertDescription>
                                                You need ${MINIMUM_PAYOUT - parseFloat(stats.approved_commission)} more in approved commissions to request a payout.
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>

                                <DialogFooter>
                                    <Button 
                                        variant="outline" 
                                        onClick={() => setShowPayoutDialog(false)}
                                        disabled={requestingPayout}
                                    >
                                        Cancel
                                    </Button>
                                    <Button 
                                        onClick={handleRequestPayout}
                                        disabled={requestingPayout || parseFloat(stats.approved_commission) < MINIMUM_PAYOUT}
                                    >
                                        {requestingPayout ? "Submitting..." : "Submit Request"}
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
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