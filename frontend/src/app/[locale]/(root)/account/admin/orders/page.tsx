'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { clientApi as api } from '@/lib/api/client';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDebounce } from '@/hooks/use-debounce';
import { getOrderStatusInfo } from '@/lib/utils/order-status-utils';
import {
    AlertCircle, Search, Filter, X, ChevronUp, ChevronDown, ChevronsUpDown, Eye, Package
} from 'lucide-react';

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
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Loader2 } from 'lucide-react';
import { PAGINATION, UI } from '@/lib/constants';

// --- Constants ---
// Handled via PAGINATION_CONFIG and UI_CONFIG

// --- Types ---
interface OrderUser {
    id: number;
    username: string;
    email?: string;
}

interface Order {
    id: number;
    user: OrderUser;
    totalAmount: string | number;
    status: string;
    paymentMethod: string;
    createdAt: string;
    updatedAt: string;
}

interface PaginatedOrdersResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Order[];
}

interface SortState {
    column: keyof Order | 'user__username' | null;
    direction: 'asc' | 'desc';
}

// --- Helper Functions ---
const getOrderStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    const statusInfo = getOrderStatusInfo(status);
    switch (status?.toUpperCase()) {
        case 'PENDING': return 'secondary';
        case 'PAID': return 'default';
        case 'PROCESSING': return 'secondary';
        case 'SHIPPED': return 'outline';
        case 'DELIVERED': return 'default';
        case 'CANCELLED': return 'secondary';
        case 'FAILED': return 'destructive';
        default: return 'outline';
    }
};

const getOrderStatusClass = (status: string): string => {
    const statusInfo = getOrderStatusInfo(status);
    // Use the utility but keep existing color scheme
    switch (status?.toUpperCase()) {
        case 'PENDING': return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-yellow-200';
        case 'PAID': return 'bg-lime-100 text-lime-800 hover:bg-lime-200 border-lime-200';
        case 'PROCESSING': return 'bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200';
        case 'SHIPPED': return 'bg-cyan-100 text-cyan-800 hover:bg-cyan-200 border-cyan-200';
        case 'DELIVERED': return 'bg-green-100 text-green-800 hover:bg-green-200 border-brand-primary/20';
        case 'CANCELLED': return 'bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200';
        case 'FAILED': return 'bg-red-100 text-red-800 hover:bg-red-200 border-red-200';
        default: return '';
    }
};

// --- Main Component ---
export default function AdminOrdersPage() {
    const { currentCurrency } = useLanguage();

    const formatCurrencyWithContext = useCallback(
        (amount: string | number): string => {
            const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
            if (isNaN(numericAmount)) return 'N/A';
            return formatCurrency(numericAmount, currentCurrency);
        },
        [currentCurrency]
    );

    // --- State ---
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalOrders, setTotalOrders] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);

    // Filtering State
    const [statusFilter, setStatusFilter] = useState<string | null>(null);

    // Searching State
    const [searchTerm, setSearchTerm] = useState('');
    const debouncedSearchTerm = useDebounce(searchTerm, UI.DEBOUNCE_TIME);

    // Sorting State
    const [sortBy, setSortBy] = useState<SortState>({ column: 'createdAt', direction: 'desc' });

    // --- Data Fetching ---
    const fetchOrders = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        const params = new URLSearchParams();
        params.append('page', currentPage.toString());
        params.append('page_size', PAGINATION.PAGE_SIZE.toString());

        if (statusFilter) {
            params.append('status', statusFilter);
        }
        if (debouncedSearchTerm) {
            params.append('search', debouncedSearchTerm);
        }
        if (sortBy.column) {
            const prefix = sortBy.direction === 'desc' ? '-' : '';
            params.append('ordering', `${prefix}${sortBy.column}`);
        }

        try {
            const response = await api.get<PaginatedOrdersResponse>('/admin/orders/', {
                params: params
            });

            const resultsData = Array.isArray(response.data?.results) ? response.data.results : [];
            setOrders(resultsData);
            setTotalOrders(response.data?.count || 0);

        } catch (err: unknown) {
            console.error("Failed to fetch orders:", err);
            const errorResponse = err as { response?: { data?: { detail?: string } } };
            const errorMessage = errorResponse?.response?.data?.detail || 'Could not load orders.';
            setError(errorMessage);
            setOrders([]);
            setTotalOrders(0);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, statusFilter, debouncedSearchTerm, sortBy]);

    // --- Effects ---
    useEffect(() => {
        document.title = 'Manage Orders - Admin Dashboard';
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        setCurrentPage(1);
    }, [statusFilter, debouncedSearchTerm]);

    // --- Event Handlers ---
    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handleStatusFilterChange = (value: string | null) => {
        setStatusFilter(value === 'all' ? null : value);
    };

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.currentTarget.value);
    };

    const clearFilters = () => {
        setStatusFilter(null);
        setSearchTerm('');
    };

    const handleSort = (column: SortState['column']) => {
        if (!column) return;
        setSortBy(currentSort => {
            const direction = (currentSort.column === column && currentSort.direction === 'asc') ? 'desc' : 'asc';
            return { column, direction };
        });
    };

    // --- Render Helpers ---
    const renderSortIcon = (column: SortState['column']) => {
        if (sortBy.column !== column) {
            return <ChevronsUpDown className="ml-2 h-4 w-4" />;
        }
        return sortBy.direction === 'asc' ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />;
    };

    const totalPages = Math.ceil(totalOrders / PAGINATION.PAGE_SIZE);

    return (
        <div className="container mx-auto py-10 px-4">
            <div className="mb-8">
                <h2 className="text-3xl font-bold flex items-center gap-2">
                    <Package className="h-8 w-8" />
                    Manage Orders
                </h2>
                <p className="text-muted-foreground mt-2">
                    View and manage customer orders.
                </p>
            </div>

            {/* Filter and Search Controls */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6 justify-between items-start sm:items-center">
                <div className="flex gap-2 w-full sm:w-auto">
                    <Select
                        value={statusFilter || "all"}
                        onValueChange={handleStatusFilterChange}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="PAID">Paid</SelectItem>
                            <SelectItem value="PROCESSING">Processing</SelectItem>
                            <SelectItem value="SHIPPED">Shipped</SelectItem>
                            <SelectItem value="DELIVERED">Delivered</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                            <SelectItem value="FAILED">Failed</SelectItem>
                        </SelectContent>
                    </Select>
                    {(statusFilter || searchTerm) && (
                        <Button variant="ghost" size="icon" onClick={clearFilters} aria-label="Clear filters">
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
                <div className="relative w-full sm:w-[300px]">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search ID, user, email..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="pl-8"
                    />
                </div>
            </div>

            {/* Loading and Error States */}
            <div className="relative min-h-[200px]">
                {isLoading && (
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                )}

                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error Loading Orders</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Orders Table */}
                {!error && (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort('id')}
                                    >
                                        <div className="flex items-center">ID {renderSortIcon('id')}</div>
                                    </TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort('user__username')}
                                    >
                                        <div className="flex items-center">Customer {renderSortIcon('user__username')}</div>
                                    </TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort('status')}
                                    >
                                        <div className="flex items-center">Status {renderSortIcon('status')}</div>
                                    </TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50 text-right"
                                        onClick={() => handleSort('totalAmount')}
                                    >
                                        <div className="flex items-center justify-end">Total {renderSortIcon('totalAmount')}</div>
                                    </TableHead>
                                    <TableHead
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => handleSort('createdAt')}
                                    >
                                        <div className="flex items-center">Date Placed {renderSortIcon('createdAt')}</div>
                                    </TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {orders.length > 0 ? (
                                    orders.map((order) => (
                                        <TableRow key={order.id}>
                                            <TableCell>
                                                <Link href={`/account/admin/orders/${order.id}`} className="font-medium hover:underline text-primary">
                                                    #{order.id}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <span className="cursor-help">{order.user.username}</span>
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            <p>{order.user.email || 'No email'}</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={getOrderStatusVariant(order.status)}
                                                    className={getOrderStatusClass(order.status)}
                                                >
                                                    {order.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-medium">
                                                {formatCurrencyWithContext(order.totalAmount)}
                                            </TableCell>
                                            <TableCell>{formatDate(order.createdAt)}</TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" asChild>
                                                    <Link href={`/account/admin/orders/${order.id}`} aria-label={`View details for order ${order.id}`}>
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No orders found.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                )}

                {/* Pagination */}
                {!error && totalPages > 1 && (
                    <div className="mt-4">
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); if (currentPage > 1) handlePageChange(currentPage - 1); }}
                                        aria-disabled={currentPage === 1}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                                {Array.from({ length: totalPages }).map((_, i) => {
                                    if (totalPages > 10 && Math.abs(currentPage - (i + 1)) > 2 && i !== 0 && i !== totalPages - 1) {
                                        if (i === 1 || i === totalPages - 2) return <PaginationItem key={i}><span className="px-2">...</span></PaginationItem>;
                                        return null;
                                    }

                                    return (
                                        <PaginationItem key={i}>
                                            <PaginationLink
                                                href="#"
                                                isActive={currentPage === i + 1}
                                                onClick={(e) => { e.preventDefault(); handlePageChange(i + 1); }}
                                            >
                                                {i + 1}
                                            </PaginationLink>
                                        </PaginationItem>
                                    );
                                })}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) handlePageChange(currentPage + 1); }}
                                        aria-disabled={currentPage === totalPages}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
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

