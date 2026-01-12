'use server'

import { serverFetch } from '@/lib/server-fetch'

export interface Order {
  id: number;
  user: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  items: OrderItem[];
  total_amount: string;
  status: string;
  payment_method: string;
  shipping_address: string;
  billing_address: string;
  phone_number: string;
  stripe_payment_intent_id?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  product: {
    id: number;
    title: string;
    price: string;
    current_price: string;
    sku: string;
  };
  quantity: number;
  price: string;
  product_title: string;
  item_total: string;
}

export interface OrdersResponse {
  count: number;
  next?: string;
  previous?: string;
  results: Order[];
}

export interface GetOrdersParams {
  page?: number;
  limit?: number;
}

// Get all orders for the current user with pagination
export const getOrders = async (params: GetOrdersParams = {}): Promise<{
  data: Order[];
  totalPages: number;
  totalCount: number;
}> => {
  const { page = 1, limit = 10 } = params;
  
  const response = await serverFetch(`/orders/?page=${page}&limit=${limit}`)
  const data: OrdersResponse = await response.json()
  const totalPages = Math.ceil(data.count / limit);
  
  return {
    data: data.results,
    totalPages,
    totalCount: data.count
  };
};

// Get a specific order by ID
export const getOrderById = async (orderId: number | string): Promise<Order> => {
  const response = await serverFetch(`/orders/${orderId}/`)
  return response.json()
};

// Update order to paid status (Admin only)
export const updateOrderToPaid = async (orderId: number | string): Promise<void> => {
  await serverFetch(`/admin/orders/${orderId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'PAID' }),
  })
};

// Mark order as delivered (Admin only)
export const deliverOrder = async (orderId: number | string): Promise<void> => {
  await serverFetch(`/admin/orders/${orderId}/`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'DELIVERED' }),
  })
}; 

