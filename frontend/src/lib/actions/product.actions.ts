'use server'

import { revalidatePath } from 'next/cache'

import { serverApi as api } from '@/lib/api/server';
import { Category, Product, PaginatedResponse } from '@/types';
import * as DTO from '@/types/api';
import {
  mapProductDTOToProduct,
  mapCategoryDTOToCategory
} from '@/lib/api/mapping';
import { API_ENDPOINTS } from '@/lib/api/endpoints';

export const getProductsByTag = async ({ tag }: { tag: string }): Promise<Product[]> => {
  try {
    const res = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BASE, { params: { tag, limit: 12 } });
    return res.data.results.map(mapProductDTOToProduct);
  } catch (error) {
    console.error(`Error fetching products for tag ${tag}:`, error);
    return [];
  }
};

export const getProductsForCard = async ({ tag }: { tag: string }): Promise<{ name: string; image: string; href: string }[]> => {
  const products = await getProductsByTag({ tag });
  return products.slice(0, 4).map((product) => ({
    name: product.title,
    image: product.images?.[0]?.imageUrl || '/placeholder.jpg',
    href: `/products/${product.slug}`,
  }));
};

export const fetchCategories = async (): Promise<Category[]> => {
  try {
    const res = await api.get<DTO.CategoryDTO[]>(API_ENDPOINTS.CATEGORIES.BASE, { params: { limit: 10 } });
    return res.data.map(mapCategoryDTOToCategory);
  } catch (error: any) {
    console.error('Error fetching categories:', error.message || error);
    return [];
  }
};

export async function getCategories(): Promise<Category[]> {
  try {
    const res = await api.get<DTO.CategoryDTO[]>(API_ENDPOINTS.CATEGORIES.BASE);
    return res.data.map(mapCategoryDTOToCategory);
  } catch (error: any) {
    console.error('Error fetching categories:', error.message || error);
    return [];
  }
}

export const getAllCategories = getCategories;

export async function getCategoryTree(): Promise<Category[]> {
  try {
    const res = await api.get<DTO.CategoryDTO[]>(API_ENDPOINTS.CATEGORIES.TREE);
    return res.data.map(mapCategoryDTOToCategory);
  } catch (error: any) {
    console.error('Error fetching category tree:', error.message || error);
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category> {
  try {
    const res = await api.get<DTO.CategoryDTO>(API_ENDPOINTS.CATEGORIES.DETAIL(slug));
    return mapCategoryDTOToCategory(res.data);
  } catch (error: any) {
    console.error('Error fetching category:', error.message || error);
    throw error;
  }
}

export async function getParentCategories(): Promise<Category[]> {
  try {
    const res = await api.get<DTO.CategoryDTO[]>(API_ENDPOINTS.CATEGORIES.PARENT_ONLY);
    return res.data.map(mapCategoryDTOToCategory);
  } catch (error: any) {
    console.error('Error fetching parent categories:', error.message || error);
    return [];
  }
}

export async function getChildCategories(parentId: number): Promise<Category[]> {
  try {
    const res = await api.get<DTO.CategoryDTO[]>(API_ENDPOINTS.CATEGORIES.BY_PARENT(parentId));
    return res.data.map(mapCategoryDTOToCategory);
  } catch (error: any) {
    console.error('Error fetching child categories:', error.message || error);
    return [];
  }
}

export async function getAllProducts(params: {
  page?: number
  limit?: number
  query?: string
  category?: string
  parent_category?: string
  brand?: string
  min_price?: number
  max_price?: number
  is_active?: boolean
  affiliate_enabled?: boolean
  tag?: string
  sort?: string
}): Promise<PaginatedResponse<Product> | null> {
  try {
    const backendParams: DTO.ProductRequestParams = {
      page: params.page,
      limit: params.limit,
      query: params.query,
      category: params.category,
      parentCategory: params.parent_category,
      brand: params.brand,
      isActive: params.is_active,
      affiliateEnabled: params.affiliate_enabled,
      tag: params.tag,
    };

    if (params.min_price !== undefined) backendParams.priceGte = params.min_price;
    if (params.max_price !== undefined) backendParams.priceLte = params.max_price;

    if (params.sort) {
      switch (params.sort) {
        case 'price-low-to-high': backendParams.ordering = 'price'; break;
        case 'price-high-to-low': backendParams.ordering = '-price'; break;
        case 'newest-arrivals': backendParams.ordering = '-createdAt'; break;
        case 'avg-customer-review': backendParams.ordering = '-avgRating'; break;
        case 'best-selling': backendParams.ordering = '-totalSales'; break;
        default: backendParams.ordering = '-createdAt';
      }
    }

    const response = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: backendParams,
    })

    return {
      count: response.data.count,
      next: response.data.next,
      previous: response.data.previous,
      results: response.data.results.map(mapProductDTOToProduct),
    };
  } catch (error) {
    console.error('Failed to fetch products:', error)
    return null
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const response = await api.get<DTO.ProductDTO>(API_ENDPOINTS.PRODUCTS.DETAIL(slug))
    return mapProductDTOToProduct(response.data)
  } catch (error) {
    console.error(`Failed to fetch product by slug "${slug}":`, error)
    return null
  }
}

export async function getProductById(id: string): Promise<Product | null> {
  try {
    const response = await api.get<DTO.ProductDTO>(API_ENDPOINTS.PRODUCTS.DETAIL(id))
    return mapProductDTOToProduct(response.data)
  } catch (error) {
    console.error(`Failed to fetch product by ID "${id}":`, error)
    return null
  }
}

export async function createProduct(formData: FormData) {
  try {
    await api.post(API_ENDPOINTS.PRODUCTS.BASE, formData)
    revalidatePath('/admin/products')
    revalidatePath('/products')
    return { success: true, message: 'Product created successfully.' }
  } catch (error: any) {
    const errorMessage = error.response?.data?.detail || 'An unknown error occurred while creating the product.'
    return { success: false, message: errorMessage }
  }
}

export async function updateProduct(id: string, formData: FormData) {
  try {
    await api.patch(API_ENDPOINTS.PRODUCTS.UPDATE(id), formData)
    revalidatePath(`/admin/products/edit/${id}`)
    revalidatePath('/admin/products')
    revalidatePath(`/products`)
    revalidatePath('/products/[slug]', 'layout')
    return { success: true, message: 'Product updated successfully.' }
  } catch (error: any) {
    const errorMessage = error.response?.data?.detail || 'An unknown error occurred while updating the product.'
    return { success: false, message: errorMessage }
  }
}

export async function deleteProduct(id: string) {
  try {
    await api.delete(API_ENDPOINTS.PRODUCTS.DELETE(id))
    revalidatePath('/vendor/products')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete product:', error)
    return { success: false, error: 'Failed to delete product' }
  }
}

export async function getProductsByIds(ids: string): Promise<Product[]> {
  try {
    const response = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: { ids }
    })
    return response.data.results.map(mapProductDTOToProduct);
  } catch (error) {
    console.error('Failed to fetch products by IDs:', error)
    return []
  }
}

export async function getProductsByCategories(categories: string, excludeId?: string): Promise<Product[]> {
  try {
    const response = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BROWSING_HISTORY, {
      params: {
        type: 'related',
        categories,
        excludeId
      }
    })

    // Handle both flat array and paginated response formats
    const results = Array.isArray(response.data)
      ? response.data
      : (response.data?.results || []);

    return results.map(mapProductDTOToProduct);
  } catch (error) {
    console.error('Failed to fetch products by categories:', error)
    return []
  }
}

/**
 * Convenience wrapper for getting products by a single category slug.
 * If you need more complex filtering or pagination, use getAllProducts directly.
 */
export async function getProductsByCategory(
  categorySlug: string,
  params: {
    page?: number
    limit?: number
    query?: string
    brand?: string
    min_price?: number
    max_price?: number
  } = {}
): Promise<PaginatedResponse<Product> | null> {
  return getAllProducts({
    ...params,
    category: categorySlug
  });
}

export async function getAllProductSlugs(): Promise<{ slug: string }[]> {
  try {
    const res = await api.get<DTO.PaginatedResponse<DTO.ProductDTO>>(API_ENDPOINTS.PRODUCTS.BASE, { params: { limit: 1000 } });
    return res.data.results.map((p) => ({ slug: p.slug }));
  } catch (error) {
    console.error('Error fetching product slugs:', error);
    return [];
  }
}
