import { clientApi } from '@/lib/api/client';
import { OrderCreatePayload, OrderCreateResponse, Order } from '@/types';

/**
 * Creates a new order in the system.
 * @param payload The order details (items, addresses, payment method).
 * @returns The created order ID and potential Stripe redirect URL.
 */
export const createOrder = async (payload: OrderCreatePayload): Promise<OrderCreateResponse> => {
    const response = await clientApi.post<OrderCreateResponse>('orders/create/', payload);
    return response.data;
};

/**
 * Fetches order details by ID for the confirmation page.
 * @param orderId The ID of the order to fetch.
 * @returns The full order details.
 */
export const getOrderDetails = async (orderId: string | number): Promise<Order> => {
    const response = await clientApi.get<Order>(`orders/${orderId}/`);
    return response.data;
};
