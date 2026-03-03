import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/components/providers/client-user-provider';
import { clientApi as api } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';

interface PayoutRequest {
    id: number;
    amount: string;
    payment_method: string;
    payment_method_display: string;
    payment_details: string;
    status: string;
    created_at: string;
    updated_at: string;
}

interface AffiliateBalance {
    balances: {
        pending: string;
        completed: string;
        approved: string;
        paid: string;
        cancelled: string;
    };
    payout_info: {
        available_for_payout: string;
        pending_payouts: string;
        can_request_payout: boolean;
        minimum_payout: number;
    };
}

interface UseAffiliateDashboardReturn {
    affiliateBalance: AffiliateBalance | null;
    payoutRequests: PayoutRequest[];
    isLoading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
}

export const useAffiliateDashboard = (): UseAffiliateDashboardReturn => {
    const { user, isAuthenticated, isLoading: authLoading } = useUser();
    const [affiliateBalance, setAffiliateBalance] = useState<AffiliateBalance | null>(null);
    const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!isAuthenticated) {
            setError('Authentication required');
            return;
        }

        console.log('[useAffiliateDashboard] Fetching affiliate data...');
        console.log('[useAffiliateDashboard] API Endpoints:', {
            balance: API_ENDPOINTS.AFFILIATE.BALANCE,
            payoutRequests: API_ENDPOINTS.AFFILIATE.PAYOUT_REQUESTS
        });

        setIsLoading(true);
        setError(null);

        try {
            const [balanceResponse, requestsResponse] = await Promise.all([
                api.get<AffiliateBalance>(API_ENDPOINTS.AFFILIATE.BALANCE),
                api.get<PayoutRequest[]>(API_ENDPOINTS.AFFILIATE.PAYOUT_REQUESTS)
            ]);

            console.log('[useAffiliateDashboard] Balance response:', balanceResponse.data);
            console.log('[useAffiliateDashboard] Payout requests response:', requestsResponse.data);

            setAffiliateBalance(balanceResponse.data);
            setPayoutRequests(requestsResponse.data);
        } catch (err: unknown) {
            console.error('[useAffiliateDashboard] Error fetching affiliate data:', err);
            const errorResponse = err as { response?: { data?: { detail?: string }, status?: number } };
            console.error('[useAffiliateDashboard] Error status:', errorResponse?.response?.status);
            console.error('[useAffiliateDashboard] Error data:', errorResponse?.response?.data);
            const errorMessage = errorResponse?.response?.data?.detail || 'Failed to load affiliate data';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (!authLoading) {
            fetchData();
        }
    }, [authLoading, fetchData]);

    return {
        affiliateBalance,
        payoutRequests,
        isLoading,
        error,
        refetch: fetchData,
    };
}; 
