
// src/app/dashboard/vendor/products/new/page.tsx
'use client';

import RoleProtected from '@/components/auth/RoleProtected';
import ProductForm from '@/components/vendor/ProductForm'; // Assuming path is correct
import { Container, Title, Paper } from '@mantine/core'; // Example UI library

export default function NewProductPage() {
  return (
    <RoleProtected allowedRoles={['VENDOR']}>
      <Container size="md" my="xl">
        <Paper withBorder shadow="md" p="lg" radius="md">
          <Title order={2} ta="center" mb="lg">
            Add New Product
          </Title>
          {/* Render ProductForm in 'add' mode */}
          <ProductForm mode="add" />
        </Paper>
      </Container>
    </RoleProtected>
  );
}
