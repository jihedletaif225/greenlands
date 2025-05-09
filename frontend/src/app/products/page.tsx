
// src/app/products/page.tsx
'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/utils/axios';
import ProductCard from '@/components/products/ProductCard';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import { Product, PaginatedResponse } from '@/types/api'; // Import Product and PaginatedResponse
import { Button } from '@/components/ui/button'; // Assuming you have a Button component

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]); // Use the new Product type
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Removed totalProductsFromServer state unless pagination is implemented

  const fetchData = useCallback(async () => {
    // Create a stable copy of searchParams for this fetch operation
    const currentParams = new URLSearchParams(searchParams.toString());
    const currentSearch = currentParams.get('search') || '';
    const currentCategorySlug = currentParams.get('category__slug') || '';

    console.log(`[ProductsPage] Preparing fetch. Search: '${currentSearch}', Category Slug: '${currentCategorySlug}'`);
    setIsLoading(true);
    setError(null);

    // Construct query parameters for the API
    const apiParams = new URLSearchParams();
    if (currentSearch) {
      apiParams.set('search', currentSearch);
    }
    if (currentCategorySlug) {
      apiParams.set('category__slug', currentCategorySlug);
    }
    // Add pagination params here if needed, e.g., apiParams.set('page', currentParams.get('page') || '1');

    const queryString = apiParams.toString();
    const apiUrl = `/products/${queryString ? `?${queryString}` : ''}`;

    console.log(`[ProductsPage] Fetching from API: ${apiUrl}`); // Log the exact URL

    try {
      // Expect either a PaginatedResponse or a direct array of Products
      const response = await api.get<PaginatedResponse<Product> | Product[]>(apiUrl);

      let fetchedProducts: Product[] = [];
      // Handle response structure (keep existing logic)
      // Check if it's a paginated response
      if (response.data && typeof (response.data as PaginatedResponse<Product>).count === 'number' && Array.isArray((response.data as PaginatedResponse<Product>).results)) {
          fetchedProducts = (response.data as PaginatedResponse<Product>).results;
          // You could also set pagination info here if needed:
          // setTotalProducts((response.data as PaginatedResponse<Product>).count);
          // setNextPageUrl((response.data as PaginatedResponse<Product>).next);
          // setPreviousPageUrl((response.data as PaginatedResponse<Product>).previous);
      } else if (Array.isArray(response.data)) {
          fetchedProducts = response.data;
      } else {
          console.warn('[ProductsPage] Received unexpected product data format:', response.data);
      }

      setProducts(fetchedProducts);
      console.log(`[ProductsPage] Data fetched: ${fetchedProducts.length} products received.`);

    } catch (err: any) {
      console.error("[ProductsPage] Failed to fetch filtered products:", err);
      const errorMsg = err.response?.data?.detail || err.message || "Could not load products.";
      setError(errorMsg);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  // fetchData depends ONLY on searchParams string representation for stability
  }, [searchParams.toString()]); // Depend on the string representation

  // Fetch data on initial mount AND whenever searchParams change
  useEffect(() => {
    fetchData();
  }, [fetchData]); // useEffect depends on the memoized fetchData

  // Helper to check if any filters are active (Reads correct param)
  const areFiltersActive = searchParams.get('search') || searchParams.get('category__slug');

  // --- Render ---
  return (
    <div className="container mx-auto px-4 py-8 min-h-screen bg-gray-50 dark:bg-gray-900"> {/* Added subtle bg and min-height */}
      <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 dark:text-gray-100 mb-10 sm:mb-12">
        Our Products
      </h1>

      {/* Loading State */}
      {isLoading && <div className="flex justify-center items-center py-20"><GlobalLoadingSpinner /></div>}

      {/* Error State */}
      {!isLoading && error && (
        <div className="text-center py-10 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-6 rounded-lg border border-red-200 dark:border-red-700/50 shadow-md">
          <h2 className="text-xl font-semibold mb-2">Oops! Something went wrong</h2>
          <p className="mb-6">{error}</p>
           <Button
              onClick={fetchData}
              variant="destructive" // Use a variant if your Button component supports it
            >
              Retry
            </Button>
        </div>
      )}

      {/* Product Grid / No Results Message */}
      {!isLoading && !error && (
        <>
          {products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8"> {/* Slightly adjusted gap */}
              {products.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-gray-500 dark:text-gray-400">
              <p className="text-xl sm:text-2xl mb-3 font-medium">
                {areFiltersActive
                  ? 'No products match your current filters.'
                  : 'No products currently available.'}
              </p>
              {areFiltersActive && (
                 <Button
                    onClick={() => router.push('/products')}
                    variant="outline" // Use a variant
                    className="mt-4"
                 >
                    Clear Filters
                 </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Export the component wrapped in Suspense (remains the same)
export default function ProductsPage() {
  return (
    <Suspense fallback={<GlobalLoadingSpinner />}>
      <ProductsPageContent />
    </Suspense>
  );
}
