// src/components/products/ProductShowcase.tsx
'use client';

import React from 'react';
import { Container, Title, SimpleGrid, Text } from '@mantine/core';
import ProductCard from '@/components/products/ProductCard';
import { Product } from '@/types/api';

interface ProductShowcaseProps {
  products: Product[];
}

export default function ProductShowcase({ products }: ProductShowcaseProps) {
  if (!products?.length) {
    return (
      <Container size="xl" py={{ base: 'lg', sm: 'xl' }} ta="center">
        <Text c="dimmed" fz="lg" fw={500}>
          No featured products to display right now.
        </Text>
        <Text c="dimmed" fz="sm">
          Please check back later for our handpicked selections!
        </Text>
      </Container>
    );
  }

  return (
    <Container size="xl" py={{ base: 'xl', sm: 80 }}>
      <Title
        order={2}
        mb="xl"
        ta={{ base: 'center', sm: 'left' }}
        fz={{ base: '1.8rem', sm: '2.2rem' }}
        fw={700}
      >
        Featured Products
      </Title>
      <SimpleGrid
        cols={{ base: 1, xs: 2, sm: 2, md: 3, lg: 4 }}
        spacing="xl"
      >
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </SimpleGrid>
    </Container>
  );
}
