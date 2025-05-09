
// src/app/dashboard/customer/layout.tsx
import React from 'react';
import RoleProtected from '@/components/auth/RoleProtected';
// You might add customer-specific context providers or sub-navigation here if needed

export default function CustomerDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        // Ensure only users with CUSTOMER role can access anything under /dashboard/customer/*
        <RoleProtected allowedRoles={['CUSTOMER']}>
            {/* Add specific customer layout elements if needed, e.g., a secondary nav */}
            {children}
        </RoleProtected>
    );
}
