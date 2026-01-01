// src/app/account/admin/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import api from '@/utils/axios';
import { useUser } from '@/components/providers/client-user-provider';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import { BRAND_CONFIG } from '@/lib/constants';
import {
    FiAlertCircle, FiUsers, FiShoppingCart, FiFileText, FiTag, FiUserCheck, FiSettings
} from 'react-icons/fi';

// --- Types ---
interface AdminStats {
    totalUsers?: number;
    customerCount?: number;
    vendorCount?: number;
    affiliateCount?: number;
    totalProducts?: number;
    totalOrders?: number;
    pendingOrders?: number;
}

// --- Main Admin Dashboard Page Component ---
export default function AdminDashboardPage() {
    const { user } = useUser();
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        document.title = `Admin Dashboard - ${BRAND_CONFIG.NAME}`;
    }, []);

    const fetchAdminData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const statsResponse = await api.get<AdminStats>('/auth/dashboard/admin/');
            setStats(statsResponse.data);
            console.log("Fetched admin data:", { stats: statsResponse.data });
        } catch (err: unknown) {
            console.error("Failed to fetch admin data:", err);
            const errorMessage = err instanceof Error ? err.message : "Could not load admin dashboard data.";
            setError(errorMessage);
            if (err && typeof err === 'object' && 'response' in err && err.response && typeof err.response === 'object' && 'status' in err.response && err.response.status === 403) {
                setError("Access Denied: You do not have permission to view admin data.");
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchAdminData();
        }
    }, [fetchAdminData, user]);

    // --- Render Stat Cards ---
    const renderStatCards = () => {
        if (!stats) return null;

        const statItems = [
            { title: 'Total Users', value: stats.totalUsers, icon: FiUsers, color: 'blue' },
            { title: 'Total Products', value: stats.totalProducts, icon: FiShoppingCart, color: 'green' },
            { title: 'Total Orders', value: stats.totalOrders, icon: FiFileText, color: 'violet' },
            { title: 'Pending Orders', value: stats.pendingOrders, icon: FiAlertCircle, color: 'orange' },
        ];

        return statItems
            .filter(item => item.value !== undefined && item.value !== null)
            .map((item) => (
                <Card key={item.title} className="border-border">
                    <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-bold text-muted-foreground uppercase">
                                    {item.title}
                                </p>
                                <p className="text-2xl font-bold text-foreground mt-2">
                                    {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                                </p>
                            </div>
                            <item.icon className="h-6 w-6 text-muted-foreground" />
                        </div>
                    </CardContent>
                </Card>
            ));
    };

    // --- Render Quick Links ---
    const renderQuickLinks = () => {
        const links = [
            { href: '/account/admin/users', label: 'Manage Users', icon: FiUsers },
            { href: '/account/admin/products', label: 'Manage Products', icon: FiShoppingCart },
            { href: '/account/admin/orders', label: 'Manage Orders', icon: FiFileText },
            { href: '/account/admin/categories', label: 'Manage Categories', icon: FiTag },
            { href: '/account/admin/affiliates/referrals', label: 'Manage Affiliate Referrals', icon: FiUserCheck },
            { href: '/account/admin/settings', label: 'Site Settings', icon: FiSettings },
        ];

        return links.map((link) => (
            <Card key={link.label} className="border-border hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                    <Link href={link.href} className="flex items-center gap-3 text-foreground hover:text-primary transition-colors">
                        <link.icon className="h-6 w-6" />
                        <span className="font-medium">{link.label}</span>
                    </Link>
                </CardContent>
            </Card>
        ));
    };

    // --- Main Render ---
    return (
        <div className="max-w-6xl mx-auto px-4 py-8 bg-background">
            <h1 className="text-3xl font-bold text-foreground mb-6">Admin Dashboard</h1>
            {user && (
                <p className="text-muted-foreground mb-8">Welcome, {user.username} (Admin)!</p>
            )}

            <div className="relative">
                {isLoading && <GlobalLoadingSpinner />}

                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <FiAlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!error && stats && (
                    <>
                        <h2 className="text-xl font-semibold text-foreground mb-4">Site Statistics</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                            {renderStatCards()}
                        </div>
                    </>
                )}

                {!error && (
                    <>
                        <h2 className="text-xl font-semibold text-foreground mb-4">Management</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                            {renderQuickLinks()}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
