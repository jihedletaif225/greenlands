
// src/app/dashboard/vendor/products/[id]/page.tsx
'use client';

import React from 'react';
// No need for useEffect, useState, useParams, api here if form handles fetching
import RoleProtected from '@/components/auth/RoleProtected';
// Assuming ProductForm is updated to fetch data in 'edit' mode
import ProductForm from '@/components/vendor/ProductForm'; // Corrected path

export default function EditProductPage() {
  // The ProductForm component will now handle fetching data based on the ID from the URL
  // It will use useParams() internally when mode is 'edit'

  return (
    // RoleProtected ensures only vendors access this page
    <RoleProtected allowedRoles={['VENDOR']}>
      <div className="p-4 md:p-8"> {/* Adjusted padding */}
        <h1 className="text-2xl md:text-3xl font-bold mb-6">Edit Product</h1>
        {/* Render the form in 'edit' mode. It will handle its own data loading. */}
        <ProductForm mode="edit" />
      </div>
    </RoleProtected>
  );
}
