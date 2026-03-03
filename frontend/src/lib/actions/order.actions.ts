'use server'

import { serverApi } from '@/lib/api/server'
import { Order, PaginatedResponse } from '@/types'
import * as DTO from '@/types/api'
import { mapOrderDTOToOrder } from '@/lib/api/mapping'

// Get all orders for the current user with pagination
export const getOrders = async (params: { page?: number; limit?: number } = {}): Promise<{
  data: Order[];
  totalPages: number;
  totalCount: number;
}> => {
  const { page = 1, limit = 10 } = params;

  const response = await serverApi.get<DTO.PaginatedResponse<DTO.OrderDTO>>(`orders/`, {
    params: { page, limit }
  })

  const data = response.data
  const totalPages = Math.ceil(data.count / (limit || 10));

  return {
    data: data.results.map(mapOrderDTOToOrder),
    totalPages,
    totalCount: data.count
  };
};

// Get a specific order by ID
export const getOrderById = async (orderId: number | string): Promise<Order> => {
  const response = await serverApi.get<DTO.OrderDTO>(`orders/${orderId}/`)
  return mapOrderDTOToOrder(response.data)
};

// Update order to paid status (Admin only)
export const updateOrderToPaid = async (orderId: number | string): Promise<void> => {
  await serverApi.patch(`admin/orders/${orderId}/`, { status: 'PAID' })
};

// Mark order as delivered (Admin only)
export const deliverOrder = async (orderId: number | string): Promise<void> => {
  await serverApi.patch(`admin/orders/${orderId}/`, { status: 'DELIVERED' })
};
