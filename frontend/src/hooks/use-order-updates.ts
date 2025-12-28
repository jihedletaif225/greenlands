// frontend/src/hooks/use-order-updates.ts
/**
 * Custom hook for real-time order updates and optimistic UI updates
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Order } from '@/lib/actions/order.actions';
import api from '@/utils/axios';

interface UseOrderUpdatesOptions {
  orderId?: number;
  pollInterval?: number;
  enablePolling?: boolean;
}

interface OrderUpdateState {
  order: Order | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export function useOrderUpdates({
  orderId,
  pollInterval = 30000, // 30 seconds
  enablePolling = false,
}: UseOrderUpdatesOptions = {}) {
  const [state, setState] = useState<OrderUpdateState>({
    order: null,
    isLoading: false,
    error: null,
    lastUpdated: null,
  });

  // Fetch order data
  const fetchOrder = useCallback(async (id: number) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const response = await api.get<Order>(`/orders/${id}/`);
      setState(prev => ({
        ...prev,
        order: response.data,
        isLoading: false,
        lastUpdated: new Date(),
      }));
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Failed to fetch order';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
      }));
      throw error;
    }
  }, []);

  // Optimistic update for admin actions
  const updateOrderStatus = useCallback(async (
    id: number, 
    newStatus: string,
    action: 'mark-paid' | 'mark-delivered' | 'cancel'
  ) => {
    // Optimistic update
    setState(prev => ({
      ...prev,
      order: prev.order ? {
        ...prev.order,
        status: newStatus,
        updated_at: new Date().toISOString(),
      } : null,
    }));

    try {
      // Use the admin endpoint for status updates
      await api.patch(`/admin/orders/${id}/`, {
        status: newStatus
      });
      
      // Fetch fresh data to confirm
      await fetchOrder(id);
      
      return { success: true };
    } catch (error: any) {
      // Revert optimistic update on error
      await fetchOrder(id);
      
      const errorMessage = error.response?.data?.detail || 'Failed to update order';
      setState(prev => ({ ...prev, error: errorMessage }));
      
      return { success: false, error: errorMessage };
    }
  }, [fetchOrder]);

  // Polling effect
  useEffect(() => {
    if (!orderId || !enablePolling) return;

    const interval = setInterval(() => {
      fetchOrder(orderId);
    }, pollInterval);

    return () => clearInterval(interval);
  }, [orderId, enablePolling, pollInterval, fetchOrder]);

  // Initial fetch
  useEffect(() => {
    if (orderId) {
      fetchOrder(orderId);
    }
  }, [orderId, fetchOrder]);

  return {
    ...state,
    refetch: orderId ? () => fetchOrder(orderId) : undefined,
    updateStatus: updateOrderStatus,
  };
}

// Hook for order list with pagination and filtering
export function useOrderList(filters: {
  page?: number;
  status?: string;
  search?: string;
} = {}) {
  const [state, setState] = useState<{
    orders: Order[];
    totalCount: number;
    totalPages: number;
    isLoading: boolean;
    error: string | null;
  }>({
    orders: [],
    totalCount: 0,
    totalPages: 0,
    isLoading: false,
    error: null,
  });

  const fetchOrders = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const params = new URLSearchParams();
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.status) params.append('status', filters.status);
      if (filters.search) params.append('search', filters.search);
      
      const response = await api.get(`/orders/?${params.toString()}`);
      
      setState({
        orders: response.data.results,
        totalCount: response.data.count,
        totalPages: Math.ceil(response.data.count / 10),
        isLoading: false,
        error: null,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Failed to fetch orders';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
      }));
    }
  }, [filters.page, filters.status, filters.search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return {
    ...state,
    refetch: fetchOrders,
  };
}