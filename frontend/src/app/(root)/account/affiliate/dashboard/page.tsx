'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
    Info, 
    DollarSign, 
    TrendingUp, 
    Users, 
    ShoppingCart, 
    BarChart3, 
    Calendar, 
    CreditCard,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Plus,
    Settings
} from 'lucide-react';
import { formatCurrency } from '@/utils/currency';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAffiliateDashboard } from '@/hooks/useAffiliateDashboard';
import { PayoutRequestDialog } from '@/components/affiliate/PayoutRequestDialog';
import { STATUS_CONFIG, STATUS_EXPLANATIONS, API_ENDPOINTS } from '@/lib/constants';
import RoleProtected from '@/components/auth/RoleProtected';
import api from '@/utils/axios';

interface PaymentMethod {
    id: string;
    type: string;
    display_name: string;
    account_details: string;
    is_default: boolean;
    status: string;
    created_at: string;
}

interface Referral {
    id: number;
    product_title?: string | null;
    referred_user_username?: string | null;
    order_id?: number | null;
    commission_amount: string;
    status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' | 'COMPLETED';
    created_at: string;
}

interface AffiliateStats {
    affiliate_code: string;
    referral_link_base: string;
    total_referrals: number;
    pending_commission: string;
    approved_commission: string;
    paid_commission: string;
    referrals: Referral[];
    total_sales_from_referrals: string;
}

const AffiliateDashboardPage: React.FC = () => {
    const { affiliateBalance, payoutRequests, isLoading, error, refetch } = useAffiliateDashboard();
    const { currentCurrency } = useLanguage();
    const [isPayoutDialogOpen, setIsPayoutDialogOpen] = useState(false);
    const [stats, setStats] = useState<AffiliateStats | null>(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState<string | null>(null);

    // Helper function for currency formatting with current currency
    const formatCurrencyWithContext = (amount: string | number): string => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount)) return 'N/A';
        return formatCurrency(numericAmount, currentCurrency);
    };

    useEffect(() => {
        const fetchStats = async () => {
            setStatsLoading(true);
            setStatsError(null);
            try {
                const response = await api.get<AffiliateStats>(API_ENDPOINTS.AFFILIATE.DASHBOARD);
                setStats(response.data);
            } catch (err: unknown) {
                setStatsError('Failed to load affiliate statistics');
            } finally {
                setStatsLoading(false);
            }
        };
        fetchStats();
    }, []);

    const handlePayoutRequest = async (amount: number, paymentMethodId: string) => {
        try {
            console.log('Starting payout request:', { amount, paymentMethodId });
            
            // Get the payment method details from the session
            const response = await api.get<PaymentMethod[]>('/payout-settings/methods/');
            const paymentMethods = response.data;
            console.log('Available payment methods:', paymentMethods);
            
            const selectedMethod = paymentMethods.find((m: PaymentMethod) => m.id === paymentMethodId);
            console.log('Selected payment method:', selectedMethod);
            
            if (!selectedMethod) {
                throw new Error('Selected payment method not found');
            }
            
            // Send payout request with correct format
            const payoutData = {
                amount,
                payment_method: selectedMethod.type,
                payment_details: selectedMethod.account_details,
            };
            console.log('Sending payout request:', payoutData);
            
            await api.post(API_ENDPOINTS.AFFILIATE.PAYOUT_REQUESTS, payoutData);
            console.log('Payout request submitted successfully');
            
            // Refresh data after successful request
            await refetch();
        } catch (error) {
            console.error('Error requesting payout:', error);
            throw error;
        }
    };

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.PENDING;
        
        // Map icon names to actual components
        const getIconComponent = (iconName: string) => {
            switch (iconName) {
                case 'Clock':
                    return <Clock className="h-3 w-3" />;
                case 'CheckCircle':
                    return <CheckCircle className="h-3 w-3" />;
                case 'DollarSign':
                    return <DollarSign className="h-3 w-3" />;
                case 'XCircle':
                    return <XCircle className="h-3 w-3" />;
                default:
                    return <Clock className="h-3 w-3" />;
            }
        };
        
        return (
            <Badge variant={config.variant} className="flex items-center gap-1">
                {getIconComponent(config.icon)}
                {config.text}
            </Badge>
        );
    };

    if (isLoading) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
                <div className="animate-pulse">
                    <Skeleton className="h-8 w-1/3 mb-8" />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Card key={i} className="p-4 border-border">
                                <Skeleton className="h-5 w-3/5 mb-2" />
                                <Skeleton className="h-8 w-4/5" />
                            </Card>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </div>
        );
    }

    if (!affiliateBalance) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
                <Alert>
                    <Info className="h-4 w-4" />
                    <AlertTitle>No Data Available</AlertTitle>
                    <AlertDescription>
                        Unable to load affiliate data. Please try again later.
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 py-8 bg-background">
            <h1 className="text-3xl font-bold mb-8 text-foreground">Affiliate Dashboard</h1>

            {/* Affiliate Statistics Section */}
            <Card className="mb-8 border-border">
                <CardHeader className="border-b border-border bg-muted">
                    <CardTitle className="text-foreground">Affiliate Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                    {statsLoading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading statistics...</div>
                    ) : statsError ? (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Error</AlertTitle>
                            <AlertDescription>{statsError}</AlertDescription>
                        </Alert>
                    ) : stats ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                                    <h3 className="text-sm font-medium text-primary">Total Referrals</h3>
                                    <p className="text-2xl font-bold text-foreground">{stats.total_referrals}</p>
                                </div>
                                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                                    <h3 className="text-sm font-medium text-primary">Sales via Your Links</h3>
                                    <p className="text-2xl font-bold text-foreground">{formatCurrencyWithContext(stats.total_sales_from_referrals)}</p>
                                </div>
                                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                                    <h3 className="text-sm font-medium text-primary">Pending Commission</h3>
                                    <p className="text-2xl font-bold text-foreground">{formatCurrencyWithContext(stats.pending_commission)}</p>
                                </div>
                                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                                    <h3 className="text-sm font-medium text-primary">Approved Commission</h3>
                                    <p className="text-2xl font-bold text-foreground">{formatCurrencyWithContext(stats.approved_commission)}</p>
                                </div>
                            </div>
                            {stats.referrals && stats.referrals.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-semibold mb-4 text-foreground">Recent Referrals</h3>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-border">
                                            <thead>
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Commission</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-background divide-y divide-border">
                                                {stats.referrals.map((ref, idx) => (
                                                    <tr key={ref.id || idx}>
                                                        <td className="px-6 py-4 whitespace-nowrap text-foreground">{ref.created_at ? new Date(ref.created_at).toLocaleDateString() : ''}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-foreground">{formatCurrencyWithContext(ref.commission_amount)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap">{ref.status}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : null}
                </CardContent>
            </Card>

            {/* Balance Overview */}
            <Card className="mb-8 border-border">
                <CardHeader className="border-b border-border bg-muted">
                    <CardTitle className="flex items-center text-2xl text-primary">
                        <BarChart3 className="mr-3 h-7 w-7" />
                        Commission Balance
                    </CardTitle>
                    <CardDescription>
                        Track your earnings and manage payout requests.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                        <Card className="p-4 border border-border rounded-lg bg-card">
                            <div className="flex items-center text-muted-foreground mb-1.5">
                                <Users className="h-5 w-5 mr-2" />
                                <span className="text-sm font-medium">Pending</span>
                            </div>
                            <div className="text-2xl font-bold text-amber-600">
                                {formatCurrencyWithContext(affiliateBalance.balances.pending)}
                            </div>
                        </Card>
                        <Card className="p-4 border border-border rounded-lg bg-card">
                            <div className="flex items-center text-muted-foreground mb-1.5">
                                <ShoppingCart className="h-5 w-5 mr-2" />
                                <span className="text-sm font-medium">Completed</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground">
                                {formatCurrencyWithContext(affiliateBalance.balances.completed)}
                            </div>
                        </Card>
                        <Card className="p-4 border border-border rounded-lg bg-card">
                            <div className="flex items-center text-muted-foreground mb-1.5">
                                <TrendingUp className="h-5 w-5 mr-2" />
                                <span className="text-sm font-medium">Approved</span>
                            </div>
                            <div className="text-2xl font-bold text-green-600">
                                {formatCurrencyWithContext(affiliateBalance.balances.approved)}
                            </div>
                        </Card>
                        <Card className="p-4 border border-border rounded-lg bg-card">
                            <div className="flex items-center text-muted-foreground mb-1.5">
                                <DollarSign className="h-5 w-5 mr-2" />
                                <span className="text-sm font-medium">Paid</span>
                            </div>
                            <div className="text-2xl font-bold text-blue-600">
                                {formatCurrencyWithContext(affiliateBalance.balances.paid)}
                            </div>
                        </Card>
                    </div>
                </CardContent>
            </Card>

            {/* Payout Management */}
            <Card className="mb-8 border-border">
                <CardHeader className="border-b border-border bg-muted">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center text-xl text-foreground">
                                <DollarSign className="mr-2 h-6 w-6" />
                                Payout Management
                            </CardTitle>
                            <CardDescription>
                                Request payouts when you reach the minimum threshold.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.location.href = '/account/payout-settings'}
                            >
                                <Settings className="mr-2 h-4 w-4" />
                                Payout Settings
                            </Button>
                            <PayoutRequestDialog
                                isOpen={isPayoutDialogOpen}
                                onOpenChange={setIsPayoutDialogOpen}
                                approvedCommission={affiliateBalance.payout_info.available_for_payout}
                                canRequestPayout={affiliateBalance.payout_info.can_request_payout}
                                onPayoutRequest={handlePayoutRequest}
                                trigger={
                                    <Button 
                                        className={`${
                                            affiliateBalance.payout_info.can_request_payout 
                                                ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                                                : 'bg-muted text-muted-foreground cursor-not-allowed'
                                        }`}
                                        disabled={!affiliateBalance.payout_info.can_request_payout}
                                        title={
                                            affiliateBalance.payout_info.can_request_payout
                                                ? "Request your payout"
                                                : `You need at least ${formatCurrencyWithContext(affiliateBalance.payout_info.minimum_payout)} in approved commissions to request a payout.`
                                        }
                                    >
                                        <Plus className="mr-2 h-4 w-4" />
                                        Request Payout
                                    </Button>
                                }
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="p-4 border border-border rounded-lg bg-muted/50">
                            <div className="text-sm text-muted-foreground">Available for Payout</div>
                            <div className="text-xl font-bold text-green-600">
                                {formatCurrencyWithContext(affiliateBalance.payout_info.available_for_payout)}
                            </div>
                        </div>
                        <div className="p-4 border border-border rounded-lg bg-muted/50">
                            <div className="text-sm text-muted-foreground">Pending Payouts</div>
                            <div className="text-xl font-bold text-amber-600">
                                {formatCurrencyWithContext(affiliateBalance.payout_info.pending_payouts)}
                            </div>
                        </div>
                        <div className="p-4 border border-border rounded-lg bg-muted/50">
                            <div className="text-sm text-muted-foreground">Minimum Payout</div>
                            <div className="text-xl font-bold text-foreground">
                                {formatCurrencyWithContext(affiliateBalance.payout_info.minimum_payout)}
                            </div>
                        </div>
                    </div>

                    {/* Debug Information */}
                    <div className="p-4 border border-primary/20 rounded-lg bg-primary/5 mb-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Info className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-foreground">Debug Info</span>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                            <div>Can Request Payout: {affiliateBalance.payout_info.can_request_payout ? 'Yes' : 'No'}</div>
                            <div>Available for Payout: {formatCurrencyWithContext(affiliateBalance.payout_info.available_for_payout)}</div>
                            <div>Minimum Payout: {formatCurrencyWithContext(affiliateBalance.payout_info.minimum_payout)}</div>
                            <div>Approved Balance: {formatCurrencyWithContext(affiliateBalance.balances.approved)}</div>
                        </div>
                    </div>

                    {!affiliateBalance.payout_info.can_request_payout && (
                        <div className="p-4 border border-border rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2 mb-2">
                                <Info className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium text-muted-foreground">Payout Not Available</span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                You need at least {formatCurrencyWithContext(affiliateBalance.payout_info.minimum_payout)} in approved commissions to request a payout.
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                Current available: {formatCurrencyWithContext(affiliateBalance.payout_info.available_for_payout)}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Payout History */}
            <Card className="border-border">
                <CardHeader className="border-b border-border bg-muted">
                    <CardTitle className="flex items-center text-xl text-foreground">
                        <Calendar className="mr-2 h-6 w-6" />
                        Payout History
                    </CardTitle>
                    <CardDescription>
                        Track your payout requests and their status.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {payoutRequests.length > 0 ? (
                        <div className="space-y-4">
                            {payoutRequests.map(request => (
                                <div key={request.id} className="flex justify-between items-center p-4 border border-border rounded-md bg-card hover:bg-muted/50 transition-colors">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="font-medium text-foreground">{formatCurrencyWithContext(request.amount)}</div>
                                            {getStatusBadge(request.status)}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            <div>Method: {request.payment_method_display}</div>
                                            <div>Requested: {new Date(request.created_at).toLocaleDateString()}</div>
                                        </div>
                                        <p className="text-sm text-muted-foreground mt-2">
                                            {STATUS_EXPLANATIONS[request.status as keyof typeof STATUS_EXPLANATIONS] || 'Status unknown'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                            <p>No payout requests yet.</p>
                            <p className="text-sm">Request a payout when you reach the minimum threshold.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default function AffiliateDashboardPageWrapper() {
    return (
        <RoleProtected allowedRoles={['ADMIN', 'VENDOR', 'AFFILIATE', 'CUSTOMER']}>
            <AffiliateDashboardPage />
        </RoleProtected>
    );
} 