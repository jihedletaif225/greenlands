// src/utils/uiHelpers.ts
import { ProductImage, OrderStatus } from '@/types';

export const PLACEHOLDER_IMAGE_PATH = '/images/placeholder.png';

/**
 * Safely gets a product image URL, preferring the primary image if available.
 * @param images - An array of ProductImage objects.
 * @returns A string containing the image URL or a placeholder path.
 */
export const getImageUrl = (images: ProductImage[] | undefined): string => {
    if (!images || images.length === 0) return PLACEHOLDER_IMAGE_PATH;
    // Prefer an image with order=1 as the primary
    const primaryImage = images.find(img => img.order === 1);
    if (primaryImage?.image_url) return primaryImage.image_url;
    
    // Fallback to the first valid image URL
    const validImage = images.find(img => img.image_url);
    return validImage?.image_url || PLACEHOLDER_IMAGE_PATH;
};

/**
 * Returns a Tailwind CSS class string for styling an order status badge.
 * @param status - The order status.
 * @returns A string of Tailwind classes.
 */
export const getStatusStyles = (status: OrderStatus | undefined): string => {
    switch (status?.toUpperCase()) {
        case 'COMPLETED': case 'DELIVERED': return 'bg-green-100 text-green-800';
        case 'PENDING': case 'AWAITING_PAYMENT': return 'bg-yellow-100 text-yellow-800';
        case 'PAID': case 'PROCESSING': case 'SHIPPED': return 'bg-blue-100 text-blue-800';
        case 'CANCELLED': case 'FAILED': case 'REFUNDED': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};