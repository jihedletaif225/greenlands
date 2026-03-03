'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
    CreditCard,
    Plus,
    Trash2,
    Shield,
    Clock,
    CheckCircle,
    AlertCircle,
    Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { clientApi as api } from '@/lib/api/client';
import { PAYOUT } from '@/lib/constants';
import { API_ENDPOINTS } from '@/lib/api/endpoints';

interface PayoutMethod {
    id: string;
    type: string;
    display_name: string;
    is_default: boolean;
    created_at: string;
    status: 'active' | 'pending' | 'failed';
}

interface AddMethodForm {
    type: string;
    display_name: string;
    account_details: string;
}

export default function PayoutSettingsPage() {
    const [payoutMethods, setPayoutMethods] = useState<PayoutMethod[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddingMethod, setIsAddingMethod] = useState(false);
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [formData, setFormData] = useState<AddMethodForm>({
        type: 'PAYPAL',
        display_name: '',
        account_details: ''
    });

    useEffect(() => {
        fetchPayoutMethods();
    }, []);

    const fetchPayoutMethods = async () => {
        setIsLoading(true);
        try {
            const response = await api.get<PayoutMethod[]>(API_ENDPOINTS.PAYOUT_SETTINGS.METHODS);
            setPayoutMethods(response.data);
        } catch (error) {
            console.error('Error fetching payout methods:', error);
            toast.error('Failed to load payout methods');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddMethod = async () => {
        if (!formData.display_name || !formData.account_details) {
            toast.error('Please fill in all required fields');
            return;
        }

        setIsAddingMethod(true);
        try {
            await api.post(API_ENDPOINTS.PAYOUT_SETTINGS.ADD_METHOD, formData);
            toast.success('Payment method added successfully');
            setShowAddDialog(false);
            setFormData({ type: 'PAYPAL', display_name: '', account_details: '' });
            fetchPayoutMethods();
        } catch (error) {
            console.error('Error adding payment method:', error);
            toast.error('Failed to add payment method');
        } finally {
            setIsAddingMethod(false);
        }
    };

    const handleRemoveMethod = async (methodId: string) => {
        if (!confirm('Are you sure you want to remove this payment method?')) {
            return;
        }

        try {
            await api.delete(`${API_ENDPOINTS.PAYOUT_SETTINGS.REMOVE_METHOD}${methodId}/`);
            toast.success('Payment method removed successfully');
            fetchPayoutMethods();
        } catch (error) {
            console.error('Error removing payment method:', error);
            toast.error('Failed to remove payment method');
        }
    };

    const handleSetDefault = async (methodId: string) => {
        try {
            await api.post(`${API_ENDPOINTS.PAYOUT_SETTINGS.SET_DEFAULT}${methodId}/`);
            toast.success('Default payment method updated successfully');
            fetchPayoutMethods();
        } catch (error) {
            console.error('Error setting default payment method:', error);
            toast.error('Failed to set default payment method');
        }
    };

    const getMethodIcon = (type: string) => {
        switch (type) {
            case 'PAYPAL':
                return '💳';
            case 'BANK_TRANSFER':
                return '🏦';
            case 'WISE':
                return '🌍';
            case 'POST_TRANSFER':
                return '📮';
            default:
                return '💳';
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Active</Badge>;
            case 'pending':
                return <Badge variant="secondary" className="flex items-center gap-1"><Clock className="h-3 w-3" />Pending</Badge>;
            case 'failed':
                return <Badge variant="destructive" className="flex items-center gap-1"><AlertCircle className="h-3 w-3" />Failed</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const uniquePayoutMethods = Array.from(new Map(payoutMethods.map(m => [m.id, m])).values());

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2">Payout Settings</h1>
                <p className="text-muted-foreground">
                    Manage your payment methods for receiving affiliate payouts
                </p>
            </div>

            {/* Security Notice */}
            <Alert className="mb-6">
                <Shield className="h-4 w-4" />
                <AlertTitle>Security Notice</AlertTitle>
                <AlertDescription>
                    For your security, changes to payout methods may require password confirmation and a 24-hour holding period.
                </AlertDescription>
            </Alert>

            {/* Add Payment Method */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Plus className="h-5 w-5" />
                        Add Payment Method
                    </CardTitle>
                    <CardDescription>
                        Add a new payment method to receive your affiliate payouts
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Payment Method
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle className="text-xl">Add Payment Method</DialogTitle>
                                <DialogDescription className="text-base">
                                    Add a new payment method for receiving your affiliate payouts securely.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid gap-6 py-4">
                                <div className="grid gap-3">
                                    <Label htmlFor="type" className="text-sm font-medium">Payment Method Type</Label>
                                    <Select value={formData.type} onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}>
                                        <SelectTrigger className="text-base">
                                            <SelectValue placeholder="Choose your preferred payment method" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PAYOUT.PAYMENT_METHODS.map((method) => (
                                                <SelectItem key={method.value} value={method.value}>
                                                    <div className="flex items-center gap-3 py-1">
                                                        <div className="text-lg">{method.icon}</div>
                                                        <div className="flex-1">
                                                            <div className="font-medium">{method.label}</div>
                                                            <div className="text-xs text-muted-foreground">{method.description}</div>
                                                        </div>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-3">
                                    <Label htmlFor="display_name" className="text-sm font-medium">Display Name</Label>
                                    <Input
                                        id="display_name"
                                        value={formData.display_name}
                                        onChange={(e) => setFormData(prev => ({ ...prev, display_name: e.target.value }))}
                                        placeholder={
                                            formData.type === 'PAYPAL' ? 'e.g., My PayPal Account' :
                                                formData.type === 'BANK_TRANSFER' ? 'e.g., My Bank Account' :
                                                    formData.type === 'WISE' ? 'e.g., My Wise Account' :
                                                        'e.g., My Payment Method'
                                        }
                                        className="text-base"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        This name will help you identify this payment method.
                                    </p>
                                </div>

                                <div className="grid gap-3">
                                    <Label htmlFor="account_details" className="text-sm font-medium">Account Details</Label>
                                    <Input
                                        id="account_details"
                                        value={formData.account_details}
                                        onChange={(e) => setFormData(prev => ({ ...prev, account_details: e.target.value }))}
                                        placeholder={
                                            formData.type === 'PAYPAL' ? 'Enter your PayPal email address' :
                                                formData.type === 'BANK_TRANSFER' ? 'Enter your bank account number and routing number' :
                                                    formData.type === 'WISE' ? 'Enter your Wise account email or account number' :
                                                        'Enter your account details'
                                        }
                                        className="text-base"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {formData.type === 'PAYPAL' ? 'We\'ll send payments to this PayPal email.' :
                                            formData.type === 'BANK_TRANSFER' ? 'We\'ll transfer funds directly to this bank account.' :
                                                formData.type === 'WISE' ? 'We\'ll send payments to this Wise account.' :
                                                    'We\'ll use these details to send your payments.'}
                                    </p>
                                </div>

                                <Alert variant="default" className="bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300">
                                    <Shield className="h-4 w-4" />
                                    <AlertTitle className="text-sm font-medium">Security Notice</AlertTitle>
                                    <AlertDescription className="text-xs">
                                        Your payment details are stored securely and encrypted. We never share your financial information.
                                    </AlertDescription>
                                </Alert>
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    onClick={handleAddMethod}
                                    disabled={isAddingMethod || !formData.display_name || !formData.account_details}
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    {isAddingMethod ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Adding...
                                        </>
                                    ) : (
                                        'Add Payment Method'
                                    )}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>

            {/* Payment Methods List */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Your Payment Methods
                    </CardTitle>
                    <CardDescription>
                        Manage your configured payment methods
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <Skeleton className="h-10 w-10 rounded" />
                                        <div className="space-y-2">
                                            <Skeleton className="h-4 w-32" />
                                            <Skeleton className="h-3 w-24" />
                                        </div>
                                    </div>
                                    <Skeleton className="h-6 w-16" />
                                </div>
                            ))}
                        </div>
                    ) : uniquePayoutMethods.length === 0 ? (
                        <div className="text-center py-8">
                            <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                            <p className="text-muted-foreground mb-2">No payment methods configured</p>
                            <p className="text-sm text-muted-foreground">
                                Add a payment method to start receiving payouts
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {uniquePayoutMethods.map((method) => (
                                <div key={method.id} className="flex items-center justify-between p-4 border rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="text-2xl">{getMethodIcon(method.type)}</div>
                                        <div>
                                            <div className="font-medium">{method.display_name}</div>
                                            <div className="text-sm text-muted-foreground">
                                                {method.type} • Added {new Date(method.created_at).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {method.is_default && (
                                            <Badge variant="outline">Default</Badge>
                                        )}
                                        {getStatusBadge(method.status)}
                                        {!method.is_default && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleSetDefault(method.id)}
                                            >
                                                Set Default
                                            </Button>
                                        )}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleRemoveMethod(method.id)}
                                            disabled={method.is_default}
                                            title={method.is_default ? "Cannot remove default payment method" : "Remove payment method"}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
} 