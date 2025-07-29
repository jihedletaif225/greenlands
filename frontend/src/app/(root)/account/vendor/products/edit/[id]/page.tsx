
// src/app/account/vendor/products/edit/[id]/page.tsx
'use client';

import React from 'react';
import { useParams } from 'next/navigation'; // Import useParams
import RoleProtected from '@/components/auth/RoleProtected'; // Assuming protection is needed
import ProductForm from '@/components/vendor/ProductForm'; // Import the form
import { Container, Title, Paper } from '@mantine/core'; // Example UI imports
// import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'; // Optional loader

export default function EditProductPage() {
  const params = useParams(); // Hook to get route parameters

  // Extract the product ID from the params object
  // params.id can be string | string[] | undefined. We need the string.
  const productId = typeof params?.id === 'string' ? params.id : undefined;

  // Optional: Handle the case where productId might be missing (though unlikely for this route structure)
  if (productId === undefined) {
    // You could show an error message or redirect
    return (
        <Container size="md" my="xl">
            <Paper withBorder shadow="md" p="lg" radius="md" className="text-center text-red-600">
                Error: Product ID not found in the URL. Cannot edit product.
            </Paper>
        </Container>
    );
  }

  return (
    // Protect this page if only vendors should access it
    <RoleProtected allowedRoles={['VENDOR']}>
      <Container size="md" my="xl">
        <Paper withBorder shadow="md" p="lg" radius="md">
          <Title order={2} ta="center" mb="lg">
            Edit Product (ID: {productId}) {/* Display ID for confirmation */}
          </Title>
          {/*
            Render the ProductForm in 'edit' mode and pass the extracted productId.
            The ProductForm's internal useEffect will now trigger the data fetch.
          */}
          <ProductForm mode="edit" productId={productId} />
        </Paper>
      </Container>
    </RoleProtected>
  );
}
