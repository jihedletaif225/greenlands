
// src/components/products/FeaturedProductGrid.tsx
'use client'; // <-- Mark this as a Client Component

import React from 'react';
import { Container, Title, SimpleGrid, Text, Space } from '@mantine/core';
import ProductCard from '@/components/products/ProductCard'; // Assuming ProductCard is here or imported correctly
import { Product } from '@/types/api'; // Import the new Product type

interface FeaturedProductGridProps {
  products: Product[]; // Use the new Product type
}

export default function FeaturedProductGrid({ products }: FeaturedProductGridProps) {
  if (!products || products.length === 0) {
    return (
      <Container size="xl" py={{ base: 'lg', sm: 'xl' }} ta="center">
        <Text c="dimmed" fz="lg" fw={500}>No featured products to display right now.</Text>
        <Text c="dimmed" fz="sm">Please check back later for our handpicked selections!</Text>
      </Container>
    );
  }

  return (
    <Container size="xl" py={{ base: 'xl', sm: 80 }}> {/* Enhanced vertical padding */}
      <Title 
        order={2} 
        mb="xl" 
        ta={{ base: 'center', sm: 'left' }}
        fz={{ base: '1.8rem', sm: '2.2rem' }} // Larger font size
        fw={700} // Bolder
      >Featured Products</Title>
      <SimpleGrid cols={{ base: 1, xs:2, sm: 2, md: 3, lg: 4 }} spacing="xl"> {/* Adjusted cols and spacing */}
        {products.map((product) => (
          // Now rendering ProductCard within a Client Component is safe
          <ProductCard key={product.id} product={product} />
        ))}
      </SimpleGrid>
    </Container>
  );
}
