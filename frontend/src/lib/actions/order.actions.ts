import { API_ENDPOINTS } from '@/lib/constants';
import api from '@/utils/axios';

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
  try {
    const { page = 1, limit = 10 } = params;
    const response = await api.get<OrdersResponse>(`${API_ENDPOINTS.ORDERS.BASE}?page=${page}&limit=${limit}`);
    
    const totalPages = Math.ceil(response.data.count / limit);
    
    return {
      data: response.data.results,
      totalPages,
      totalCount: response.data.count
    };
  } catch (error) {
    console.error('Error fetching orders:', error);
    throw error;
  }
};

// Get a specific order by ID
export const getOrderById = async (orderId: number | string): Promise<Order> => {
  try {
    const response = await api.get<Order>(`${API_ENDPOINTS.ORDERS.BASE}${orderId}/`);
    return response.data;
  } catch (error) {
    console.error('Error fetching order:', error);
    throw error;
  }
};

// Create a new order
export const createOrder = async (orderData: any): Promise<Order> => {
  try {
    const response = await api.post<Order>(API_ENDPOINTS.ORDERS.BASE, orderData);
    return response.data;
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
};

// Update an order
export const updateOrder = async (orderId: number | string, orderData: any): Promise<Order> => {
  try {
    const response = await api.patch<Order>(`${API_ENDPOINTS.ORDERS.BASE}${orderId}/`, orderData);
    return response.data;
  } catch (error) {
    console.error('Error updating order:', error);
    throw error;
  }
};

// Cancel an order
export const cancelOrder = async (orderId: number | string): Promise<Order> => {
  try {
    const response = await api.post<Order>(`${API_ENDPOINTS.ORDERS.BASE}${orderId}/cancel/`);
    return response.data;
  } catch (error) {
    console.error('Error canceling order:', error);
    throw error;
  }
};

// Mark order as delivered
export const deliverOrder = async (orderId: number | string): Promise<Order> => {
  try {
    const response = await api.post<Order>(`${API_ENDPOINTS.ORDERS.BASE}${orderId}/deliver/`);
    return response.data;
  } catch (error) {
    console.error('Error delivering order:', error);
    throw error;
  }
};

// Mark order as paid
export const updateOrderToPaid = async (orderId: number | string): Promise<Order> => {
  try {
    const response = await api.post<Order>(`${API_ENDPOINTS.ORDERS.BASE}${orderId}/mark-paid/`);
    return response.data;
  } catch (error) {
    console.error('Error marking order as paid:', error);
    throw error;
  }
}; 

