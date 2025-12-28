
// src/app/account/vendor/products/new/page.tsx
'use client';

import RoleProtected from '@/components/auth/RoleProtected';
import ProductForm from '@/components/vendor/ProductForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function NewProductPage() {
  return (
    <RoleProtected allowedRoles={['VENDOR']}>
      <div className="container mx-auto py-10 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-center">Add New Product</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductForm mode="add" />
          </CardContent>
        </Card>
      </div>
    </RoleProtected>
  );
}
