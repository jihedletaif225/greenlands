'use server'

import api from '@/utils/axios';
import { Review } from '@/types';

// Fetch reviews for a product (paginated)
export async function getReviews({ productId, page = 1, limit = 10 }: { productId: number; page?: number; limit?: number }) {
  const response = await api.get<{ results: Review[]; count: number; next: string | null; previous: string | null }>(
    `/products/${productId}/reviews/?page=${page}&page_size=${limit}`
  );
  return {
    data: response.data.results,
    total: response.data.count,
    next: response.data.next,
    previous: response.data.previous,
  };
}

// Create or update a review for a product
export async function createUpdateReview({ productId, data }: { productId: number; data: Omit<Review, 'id' | 'user' | 'created_at' | 'updated_at'> }) {
  // POST to create, PATCH to update (if you have the review id)
  // For simplicity, we'll use POST for create
  const response = await api.post<Review>(`/products/${productId}/reviews/`, data);
  return response.data;
}

// Get a single review for a product by review id
export async function getReviewById({ productId, reviewId }: { productId: number; reviewId: number }) {
  const response = await api.get<Review>(`/products/${productId}/reviews/${reviewId}/`);
  return response.data;
}