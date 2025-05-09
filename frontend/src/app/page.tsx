
// src/app/page.tsx

import React from 'react';
import Link from 'next/link';
import { Category, Product } from '@/types/api';
import {
  Container,
  Title,
  Text,
  SimpleGrid,
  Button,
  Stack,
  Box,
  Group,
  Alert
} from '@mantine/core';
import { FiAlertCircle } from 'react-icons/fi';
import ProductShowcase from '@/components/products/ProductShowcase';

// Utility to get API base URL
function getApiBaseUrl(): string {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
  return apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
}

// Fetch categories (server-side)
async function fetchCategories(): Promise<Category[]> {
  const url = `${getApiBaseUrl()}/categories/?limit=10`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`Categories fetch failed: ${res.status}`);
  const json = await res.json();
  return json.results ?? json;
}

// Fetch featured products (server-side)
async function fetchFeaturedProducts(limit = 4): Promise<Product[]> {
  const url = `${getApiBaseUrl()}/products/?is_featured=true&limit=${limit}`;
  const res = await fetch(url, { next: { revalidate: 600 } });
  if (!res.ok) throw new Error(`Featured products fetch failed: ${res.status}`);
  const json = await res.json();
  return json.results ?? json;
}

// Error display component
function DataFetchError({ resource }: { resource: string }) {
  return (
    <Container size="xl" my="lg">
      <Alert icon={<FiAlertCircle size="1rem" />} title="Error" color="red" variant="light">
        Unable to load {resource}. Please try again later.
      </Alert>
    </Container>
  );
}

// Server Component for Home Page
export default async function HomePage() {
  // Parallel data fetch
  const [categoriesResult, productsResult] = await Promise.allSettled([
    fetchCategories(),
    fetchFeaturedProducts(4)
  ]);

  const categories = categoriesResult.status === 'fulfilled' ? categoriesResult.value : null;
  const featured = productsResult.status === 'fulfilled' ? productsResult.value : null;

  return (
    <main className="bg-gray-50 dark:bg-gray-900">
      <Stack gap="xl" my="xl">
        {/* Hero Section */}
        <Box
          className="relative bg-[#232f3e] text-white min-h-[400px]"
        >
          <img
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1770&q=80"
            alt="Shopper holding bags"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-50" />
          <Container size="xl" className="relative z-10 py-16">
            <Title order={1} mb="md" className="text-4xl sm:text-5xl font-bold">
              Discover Amazing Products
            </Title>
            <Text size="xl" mb="xl" className="max-w-xl">
              Explore a wide range of products from top vendors and affiliates. Find exactly what you need.
            </Text>
            <Group>
              <Button component={Link} href="/products" size="lg" variant="white" color="dark">
                Shop All Products
              </Button>
            </Group>
          </Container>
        </Box>

        {/* Featured Products Section */}
        {productsResult.status === 'rejected' && <DataFetchError resource="featured products" />}
        {featured && <ProductShowcase products={featured} />}

        {/* Categories Section */}
        {categoriesResult.status === 'rejected' && <DataFetchError resource="categories" />}
        {categories && categories.length > 0 && (
          <Container size="xl">
            <Title order={2} mb="xl" className="text-center">
              Shop by Category
            </Title>
            <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="lg">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?category__slug=${cat.slug}`}
                  className="block p-4 bg-white dark:bg-gray-800 rounded-md shadow-sm text-center transition-transform transform hover:-translate-y-1 hover:shadow-lg"
                >
                  <Text fw={500} size="sm">
                    {cat.name}
                  </Text>
                </Link>
              ))}
            </SimpleGrid>
          </Container>
        )}

      </Stack>
    </main>
  );
}
