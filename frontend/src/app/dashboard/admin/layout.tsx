// src/app/dashboard/admin/layout.tsx
import React from 'react';
import RoleProtected from '@/components/auth/RoleProtected';
// You could potentially add admin-specific context providers here if needed

export default function AdminDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        // Ensure only users with ADMIN role can access anything under /dashboard/admin/*
        // This nests inside the main /dashboard/layout.tsx
        <RoleProtected allowedRoles={['ADMIN']}>
            {/* Add specific admin layout elements if needed, e.g., a secondary nav bar */}
            {/* Often, the main dashboard layout's navigation is sufficient */}
            {children}
        </RoleProtected>
    );
}
