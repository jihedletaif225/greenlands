'use server'

import { revalidatePath } from 'next/cache'

import api from '@/utils/axios';
import { Category, PaginatedResponse, Product } from '@/types';
import { CategoryBreadcrumb } from '../utils';
import { API_ENDPOINTS } from '@/lib/constants';

export const getProductsByTag = async ({ tag }: { tag: string }): Promise<Product[]> => {
  try {
    const res = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, { params: { tag, limit: 12 } });
    return res.data.results;
  } catch (error) {
    console.error(`Error fetching products for tag ${tag}:`, error);
    return [];
  }
};

export const getProductsForCard = async ({ tag }: { tag: string }) => {
  const productsByTag = await getProductsByTag({ tag });
  return productsByTag.slice(0, 4).map((product: Product) => {
    let image = '/placeholder.jpg';
    if (product.images && product.images.length > 0) {
      const firstImage = product.images[0];
      if (typeof firstImage === 'string') {
        image = firstImage;
      } else if ('image_url' in firstImage) {
        image = firstImage.image_url;
      }
    }
    return {
      name: product.title,
      image,
      href: `/products/${product.slug}`,
    };
  });
};

export const getAllCategories = async (): Promise<string[]> => {
  const categories = await fetchCategories();
  return (categories ?? []).map((c) => c.name);
};

export const fetchCategories = async (): Promise<Category[]> => {
  try {
    const res = await api.get<Category[]>(API_ENDPOINTS.CATEGORIES.BASE, { params: { limit: 10 } });
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching categories:', error.message);
    } else {
      console.error('Unknown error fetching categories:', error);
    }
    return [];
  }
};

export async function getCategories(): Promise<Category[]> {
  try {
    const res = await api.get<Category[]>(API_ENDPOINTS.CATEGORIES.BASE);
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching categories:', error.message);
    } else {
      console.error('Unknown error fetching categories:', error);
    }
    return [];
  }
}

export async function getCategoryTree(): Promise<Category[]> {
  try {
    const res = await api.get<Category[]>(API_ENDPOINTS.CATEGORIES.TREE);
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching category tree:', error.message);
    } else {
      console.error('Unknown error fetching category tree:', error);
    }
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category & { breadcrumbs?: CategoryBreadcrumb[] }> {
  try {
    const res = await api.get<Category & { breadcrumbs?: CategoryBreadcrumb[] }>(API_ENDPOINTS.CATEGORIES.DETAIL(slug));
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching category:', error.message);
    } else {
      console.error('Unknown error fetching category:', error);
    }
    throw error;
  }
}

export async function getParentCategories(): Promise<Category[]> {
  try {
    const res = await api.get<Category[]>(API_ENDPOINTS.CATEGORIES.PARENT_ONLY);
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching parent categories:', error.message);
    } else {
      console.error('Unknown error fetching parent categories:', error);
    }
    return [];
  }
}

export async function getChildCategories(parentId: number): Promise<Category[]> {
  try {
    const res = await api.get<Category[]>(API_ENDPOINTS.CATEGORIES.BY_PARENT(parentId));
    return res.data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error fetching child categories:', error.message);
    } else {
      console.error('Unknown error fetching child categories:', error);
    }
    return [];
  }
}

// =================================================================
// FETCH ACTIONS (Read)
// =================================================================

/**
 * Fetches a list of all products, with optional pagination and filtering.
 * The backend API is expected to handle the query parameters.
 * @param params - Query parameters for filtering and pagination.
 * @returns A paginated list of products or null on error.
 */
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
    // Convert frontend parameter names to backend parameter names
    const backendParams: Record<string, unknown> = { ...params };
    
    // Convert price parameters to backend format
    if (params.min_price !== undefined) {
      backendParams['price__gte'] = params.min_price;
      delete backendParams.min_price;
    }
    if (params.max_price !== undefined) {
      backendParams['price__lte'] = params.max_price;
      delete backendParams.max_price;
    }
    
    // Convert sort parameter to backend format
    if (params.sort) {
      switch (params.sort) {
        case 'price-low-to-high':
          backendParams['ordering'] = 'price';
          break;
        case 'price-high-to-low':
          backendParams['ordering'] = '-price';
          break;
        case 'newest-arrivals':
          backendParams['ordering'] = '-created_at';
          break;
        case 'avg-customer-review':
          backendParams['ordering'] = '-avg_rating';
          break;
        case 'best-selling':
          backendParams['ordering'] = '-total_sales';
          break;
        default:
          backendParams['ordering'] = '-created_at';
      }
      delete backendParams.sort;
    }
    
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: backendParams,
    })
    return response.data
  } catch (error) {
    console.error('Failed to fetch products:', error)
    return null
  }
}

/**
 * Fetches products filtered by category (including all descendants)
 * @param categorySlug - The category slug to filter by
 * @param params - Additional query parameters
 * @returns A paginated list of products or null on error.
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
  try {
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: {
        ...params,
        category: categorySlug, // This will include all descendants
      },
    })
    return response.data
  } catch (error) {
    console.error(`Failed to fetch products for category "${categorySlug}":`, error)
    return null
  }
}

/**
 * Fetches products filtered by parent category only (excluding subcategories)
 * @param parentCategorySlug - The parent category slug to filter by
 * @param params - Additional query parameters
 * @returns A paginated list of products or null on error.
 */
export async function getProductsByParentCategory(
  parentCategorySlug: string,
  params: {
    page?: number
    limit?: number
    query?: string
    brand?: string
    min_price?: number
    max_price?: number
  } = {}
): Promise<PaginatedResponse<Product> | null> {
  try {
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: {
        ...params,
        'category__parent__slug': parentCategorySlug,
      },
    })
    return response.data
  } catch (error) {
    console.error(`Failed to fetch products for parent category "${parentCategorySlug}":`, error)
    return null
  }
}

/**
 * Fetches a single product by its unique slug.
 * @param slug - The product slug.
 * @returns A product detail object or null on error.
 */
export async function getProductBySlug(
  slug: string
): Promise<Product | null> {
  try {
    // The backend URL is /products/<slug>/, not /products/slug/<slug>/
    const response = await api.get<Product>(API_ENDPOINTS.PRODUCTS.DETAIL(slug))
    return response.data
  } catch (error) {
    console.error(`Failed to fetch product by slug "${slug}":`, error)
    return null
  }
}

/**
 * Fetches a single product by its ID.
 * @param id - The product ID.
 * @returns A product detail object or null on error.
 */
export async function getProductById(id: string): Promise<Product | null> {
  // WARNING: The backend URL seems to expect a slug, not an ID.
  // Using an ID here might lead to errors unless the backend is specifically configured to handle it.
  try {
    const response = await api.get<Product>(API_ENDPOINTS.PRODUCTS.DETAIL(id))
    return response.data
  } catch (error) {
    console.error(`Failed to fetch product by ID "${id}":`, error)
    return null
  }
}

/**
 * Fetches related products based on a category, excluding the current product.
 * @param params - categorySlug, productId to exclude, and limit.
 * @returns A list of related products or null on error.
 */
export async function getRelatedProductsByCategory({
  categorySlug,
  productId,
  limit = 4,
}: {
  categorySlug: string
  productId: string
  limit?: number
}): Promise<Product[] | null> {
  try {
    // Fetch products by category slug, excluding the current product
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: {
        category: categorySlug, // Use category slug directly for filtering
        limit,
      },
    })
    
    // Filter out the current product on the frontend since backend doesn't support exclude
    const allProducts = response.data.results || [];
    const filteredProducts = allProducts.filter(product => product.id.toString() !== productId);
    
    // Return only the requested limit
    return filteredProducts.slice(0, limit);
  } catch (error) {
    console.error('Failed to fetch related products:', error)
    return null
  }
}

// =================================================================
// MUTATION ACTIONS (Create, Update, Delete)
// =================================================================

/**
 * Creates a new product.
 * @param formData - The product data, including images, as FormData.
 * @returns A success or error object with a message.
 */
export async function createProduct(formData: FormData) {
  try {
    await api.post(API_ENDPOINTS.PRODUCTS.BASE, formData, {
      headers: {
        // Axios will automatically set multipart/form-data with boundary
        // when passed a FormData object.
      },
    })

    revalidatePath('/admin/products')
    revalidatePath('/products')
    return { success: true, message: 'Product created successfully.' }
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Failed to create product:', error.message);
    } else {
      console.error('Unknown error creating product:', error);
    }
    const errorMessage =
      (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
      'An unknown error occurred while creating the product.'
    return { success: false, message: errorMessage }
  }
}

/**
 * Updates an existing product by its ID.
 * @param id - The ID of the product to update.
 * @param formData - The updated product data as FormData.
 * @returns A success or error object with a message.
 */
export async function updateProduct(id: string, formData: FormData) {
  try {
    await api.patch(API_ENDPOINTS.PRODUCTS.UPDATE(id), formData)

    revalidatePath(`/admin/products/edit/${id}`)
    revalidatePath('/admin/products')
    revalidatePath(`/products`)
    revalidatePath('/products/[slug]', 'layout')
    return { success: true, message: 'Product updated successfully.' }
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error(`Failed to update product ${id}:`, error.message);
    } else {
      console.error(`Unknown error updating product ${id}:`, error);
    }
    const errorMessage =
      (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
      'An unknown error occurred while updating the product.'
    return { success: false, message: errorMessage }
  }
}

/**
 * Deletes a product by its ID.
 * @param id - The ID of the product to delete.
 * @returns A success or error object with a message.
 */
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

// =================================================================
// BROWSING HISTORY HELPER FUNCTIONS
// =================================================================

/**
 * Gets products by IDs for browsing history functionality
 */
export async function getProductsByIds(ids: string): Promise<Product[]> {
  try {
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params: { ids }
    })
    return response.data.results || []
  } catch (error) {
    console.error('Failed to fetch products by IDs:', error)
    return []
  }
}

/**
 * Gets products by categories for related products functionality
 */
export async function getProductsByCategories(categories: string, excludeId?: string): Promise<Product[]> {
  try {
    const params: Record<string, any> = { categories }
    if (excludeId) {
      params.exclude_id = excludeId
    }
    
    const response = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, {
      params
    })
    return response.data.results || []
  } catch (error) {
    console.error('Failed to fetch products by categories:', error)
    return []
  }
}

export async function getAllProductSlugs(): Promise<{ slug: string }[]> {
  try {
    const res = await api.get<PaginatedResponse<Product>>(API_ENDPOINTS.PRODUCTS.BASE, { params: { limit: 1000 } });
    return res.data.results.map((p) => ({ slug: p.slug }));
  } catch (error) {
    console.error('Error fetching product slugs:', error);
    return [];
  }
}
