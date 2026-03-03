'use server'

import { serverApi as api } from '@/lib/api/server';
import { Review, PaginatedResponse } from '@/types';
import * as DTO from '@/types/api';
import { mapReviewDTOToReview } from '@/lib/api/mapping';

// Fetch reviews for a product (paginated)
export async function getReviews({ productId, page = 1, limit = 10 }: { productId: number; page?: number; limit?: number }): Promise<PaginatedResponse<Review>> {
  const response = await api.get<DTO.PaginatedResponse<DTO.ReviewDTO>>(
    `/products/${productId}/reviews/`, {
    params: { page, page_size: limit }
  }
  );

  return {
    results: response.data.results.map(mapReviewDTOToReview),
    count: response.data.count,
    next: response.data.next,
    previous: response.data.previous,
  };
}

// Create or update a review for a product
export async function createUpdateReview({ productId, data }: { productId: number; data: any }) {
  const response = await api.post<DTO.ReviewDTO>(`/products/${productId}/reviews/`, data);
  return mapReviewDTOToReview(response.data);
}

// Get a single review for a product by review id
export async function getReviewById({ productId, reviewId }: { productId: number; reviewId: number }): Promise<Review> {
  const response = await api.get<DTO.ReviewDTO>(`/products/${productId}/reviews/${reviewId}/`);
  return mapReviewDTOToReview(response.data);
}