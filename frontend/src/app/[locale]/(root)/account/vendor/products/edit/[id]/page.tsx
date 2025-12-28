
// src/app/account/vendor/products/edit/[id]/page.tsx
'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import RoleProtected from '@/components/auth/RoleProtected';
import ProductForm from '@/components/vendor/ProductForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function EditProductPage() {
  const params = useParams();

  const productId = typeof params?.id === 'string' ? params.id : undefined;

  if (productId === undefined) {
    return (
      <div className="container mx-auto py-10 max-w-4xl">
        <Card className="border-red-500">
          <CardContent className="pt-6 text-center text-red-600">
            Error: Product ID not found in the URL. Cannot edit product.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <RoleProtected allowedRoles={['VENDOR']}>
      <div className="container mx-auto py-10 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-center">Edit Product (ID: {productId})</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductForm mode="edit" productId={productId} />
          </CardContent>
        </Card>
      </div>
    </RoleProtected>
  );
}
