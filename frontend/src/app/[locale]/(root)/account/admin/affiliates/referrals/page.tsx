'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { clientApi as api } from '@/lib/api/client';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDebounce } from '@/hooks/use-debounce';
import { AlertCircle, FolderOpenDot, Loader2 } from 'lucide-react';
import { PAGINATION, UI } from '@/lib/constants';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"

// --- Types (matching AdminAffiliateReferralSerializer) ---
interface AffiliateReferralAdmin {
    id: number;
    affiliateUsername: string; // Assuming serializer provides this
    referredUserUsername: string | null; // Assuming serializer provides this
    orderId: number | null;
    commissionAmount: string; // Decimal as string
    status: 'PENDING' | 'COMPLETED' | 'APPROVED' | 'PAID' | 'REJECTED'; // Match model choices
    createdAt: string; // ISO string
    updatedAt: string; // ISO string
}

interface PaginatedReferralsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: AffiliateReferralAdmin[];
}

const STATUS_CHOICES = [
    { value: '', label: 'All Statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'PAID', label: 'Paid' },
    { value: 'REJECTED', label: 'Rejected' },
];

// Handled via PAGINATION_CONFIG

export default function AdminAffiliateReferralsPage() {
    const { currentCurrency } = useLanguage();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [referrals, setReferrals] = useState<AffiliateReferralAdmin[]>([]);
    const [totalReferrals, setTotalReferrals] = useState(0);
    const [activePage, setPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | null>(''); // Use string | null for Select
    const debouncedSearchTerm = useDebounce(searchTerm, UI.DEBOUNCE_TIME); // Debounce search input

    // Helper function for currency formatting with current currency
    const formatCurrencyWithContext = (amount: string | number): string => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount)) return 'N/A';
        return formatCurrency(numericAmount, currentCurrency);
    };

    const fetchReferrals = useCallback(async (page: number, search: string, status: string | null) => {
        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append('page', page.toString());
            params.append('page_size', PAGINATION.PAGE_SIZE.toString());
            if (search) {
                params.append('search', search); // Backend handles searching fields like affiliate__username, order__id etc.
            }
            if (status) {
                params.append('status', status);
            }
            // Add ordering if needed: params.append('ordering', '-created_at');

            const response = await api.get<PaginatedReferralsResponse>('/affiliates/admin/referrals/', { params });
            setReferrals(response.data.results);
            setTotalReferrals(response.data.count);
        } catch (err: unknown) {
            console.error("Error fetching referrals:", err);
            const errorMessage = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to load affiliate referrals.';
            setError(errorMessage);
            setReferrals([]);
            setTotalReferrals(0);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        document.title = 'Manage Affiliate Referrals - Admin';
        fetchReferrals(activePage, debouncedSearchTerm, statusFilter);
    }, [activePage, debouncedSearchTerm, statusFilter, fetchReferrals]);

    const handleStatusChange = (value: string | null) => {
        setStatusFilter(value === 'all' ? '' : value);
        setPage(1); // Reset to first page when filter changes
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.currentTarget.value);
        setPage(1); // Reset to first page when search changes
    };

    const totalPages = Math.ceil(totalReferrals / PAGINATION.PAGE_SIZE);

    return (
        <div className="container mx-auto py-10 px-4">
            <div className="mb-8">
                <h2 className="text-3xl font-bold flex items-center gap-2">
                    <FolderOpenDot className="h-8 w-8" />
                    Manage Affiliate Referrals
                </h2>
                <p className="text-muted-foreground mt-2">
                    View, approve, or manage affiliate referral commissions.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <Input
                    placeholder="Search by affiliate, order ID..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="flex-1"
                />
                <Select
                    value={statusFilter || "all"}
                    onValueChange={(val) => handleStatusChange(val === "all" ? "" : val)}
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        {STATUS_CHOICES.map((choice) => (
                            <SelectItem key={choice.value || "all"} value={choice.value || "all"}>
                                {choice.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="relative min-h-[200px]">
                {isLoading && (
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                )}

                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID</TableHead>
                                <TableHead>Affiliate</TableHead>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Commission</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Date Created</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {referrals.length > 0 ? (
                                referrals.map((ref) => (
                                    <TableRow key={ref.id}>
                                        <TableCell>{ref.id}</TableCell>
                                        <TableCell>{ref.affiliateUsername}</TableCell>
                                        <TableCell>{ref.orderId ? `#${ref.orderId}` : 'N/A'}</TableCell>
                                        <TableCell>{formatCurrencyWithContext(ref.commissionAmount)}</TableCell>
                                        <TableCell>
                                            <Badge variant={
                                                ref.status === 'PAID' ? 'default' :
                                                    ref.status === 'APPROVED' ? 'secondary' :
                                                        ref.status === 'COMPLETED' ? 'outline' :
                                                            ref.status === 'PENDING' ? 'secondary' :
                                                                'destructive'
                                            } className={
                                                ref.status === 'PAID' ? 'bg-teal-600 hover:bg-teal-700' :
                                                    ref.status === 'APPROVED' ? 'bg-blue-600 hover:bg-blue-700 text-white' :
                                                        ref.status === 'COMPLETED' ? 'text-yellow-600 border-yellow-600' :
                                                            ref.status === 'PENDING' ? 'bg-gray-200 text-gray-800 hover:bg-gray-300' :
                                                                ''
                                            }>
                                                {ref.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{formatDate(ref.createdAt)}</TableCell>
                                        <TableCell>
                                            <Button variant="ghost" size="sm" onClick={() => console.log('Edit referral', ref.id)}>
                                                Edit
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        No referrals found matching your criteria.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {totalPages > 1 && (
                    <div className="mt-4">
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); if (activePage > 1) setPage(activePage - 1); }}
                                        aria-disabled={activePage === 1}
                                        className={activePage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {Array.from({ length: totalPages }).map((_, i) => {
                                    // Simple logic to show limited pages could be added here
                                    // For now showing all pages if not too many, or just simple list
                                    if (totalPages > 10 && Math.abs(activePage - (i + 1)) > 2 && i !== 0 && i !== totalPages - 1) {
                                        if (i === 1 || i === totalPages - 2) return <PaginationItem key={i}><span className="px-2">...</span></PaginationItem>;
                                        return null;
                                    }

                                    return (
                                        <PaginationItem key={i}>
                                            <PaginationLink
                                                href="#"
                                                isActive={activePage === i + 1}
                                                onClick={(e) => { e.preventDefault(); setPage(i + 1); }}
                                            >
                                                {i + 1}
                                            </PaginationLink>
                                        </PaginationItem>
                                    );
                                })}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); if (activePage < totalPages) setPage(activePage + 1); }}
                                        aria-disabled={activePage === totalPages}
                                        className={activePage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>
                )}
            </div>
        </div>
    );
}