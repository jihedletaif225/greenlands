import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/components/providers/client-user-provider';
import api from '@/utils/axios';
import { API_ENDPOINTS } from '@/lib/constants';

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
        if (!isAuthenticated || !user?.affiliate_code) {
            setError('Authentication required');
            return;
        }

        setIsLoading(true);
        setError(null);
        
        try {
            const [balanceResponse, requestsResponse] = await Promise.all([
                api.get<AffiliateBalance>(API_ENDPOINTS.AFFILIATE.BALANCE),
                api.get<PayoutRequest[]>(API_ENDPOINTS.AFFILIATE.PAYOUT_REQUESTS)
            ]);
            
            setAffiliateBalance(balanceResponse.data);
            setPayoutRequests(requestsResponse.data);
        } catch (err: unknown) {
            console.error('Error fetching affiliate data:', err);
            const errorResponse = err as { response?: { data?: { detail?: string } } };
            const errorMessage = errorResponse?.response?.data?.detail || 'Failed to load affiliate data';
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [isAuthenticated, user?.affiliate_code]);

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