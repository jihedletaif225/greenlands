'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info, Loader2, Plus, ExternalLink, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/utils/axios';
import { formatCurrency } from '@/utils/currency';
import { useLanguage } from '@/contexts/LanguageContext';
import { PAYOUT_CONFIG, API_ENDPOINTS } from '@/lib/constants';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

interface PayoutMethod {
    id: string;
    type: string;
    display_name: string;
    is_default: boolean;
    created_at: string;
}

interface PayoutRequestDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    approvedCommission: string;
    canRequestPayout: boolean;
    onPayoutRequest: (amount: number, paymentMethodId: string) => Promise<void>;
    trigger?: React.ReactNode;
}

export const PayoutRequestDialog: React.FC<PayoutRequestDialogProps> = ({
    isOpen,
    onOpenChange,
    approvedCommission,
    canRequestPayout,
    onPayoutRequest,
    trigger
}) => {
    const { currentCurrency } = useLanguage();
    const [payoutMethods, setPayoutMethods] = useState<PayoutMethod[]>([]);
    const [selectedMethod, setSelectedMethod] = useState<string>('');
    const [amount, setAmount] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMethods, setIsLoadingMethods] = useState(false);

    // Helper function for currency formatting with current currency
    const formatCurrencyWithContext = (amount: string | number): string => {
        const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (isNaN(numericAmount)) return 'N/A';
        return formatCurrency(numericAmount, currentCurrency);
    };

    // Fetch payout methods
    useEffect(() => {
        const fetchPayoutMethods = async () => {
            setIsLoadingMethods(true);
            try {
                const response = await api.get<PayoutMethod[]>(API_ENDPOINTS.PAYOUT_SETTINGS.METHODS);
                setPayoutMethods(response.data);
                if (response.data.length > 0) {
                    const defaultMethod = response.data.find(m => m.is_default) || response.data[0];
                    setSelectedMethod(defaultMethod.id);
                }
            } catch (error: unknown) {
                console.error('Error fetching payout methods:', error);
                // Don't show error toast for 404 - just log it
                const errorResponse = error as { response?: { status?: number } };
                if (errorResponse?.response?.status !== 404) {
                    toast.error('Failed to load payout methods');
                }
                // Set empty array so UI handles it gracefully
                setPayoutMethods([]);
            } finally {
                setIsLoadingMethods(false);
            }
        };

        if (isOpen) {
            fetchPayoutMethods();
        }
    }, [isOpen]);

    const handleSubmit = async () => {
        if (!selectedMethod || !amount) {
            toast.error('Please fill in all required fields');
            return;
        }

        const amountValue = parseFloat(amount);
        if (amountValue < PAYOUT_CONFIG.MINIMUM_AMOUNT) {
            toast.error(`Minimum payout amount is ${formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT)}`);
            return;
        }

        if (amountValue > parseFloat(approvedCommission)) {
            toast.error('Amount exceeds your available approved balance');
            return;
        }

        setIsLoading(true);
        try {
            await onPayoutRequest(amountValue, selectedMethod);
            onOpenChange(false);
            setAmount('');
        } catch (error) {
            console.error('Error submitting payout request:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const selectedMethodData = payoutMethods.find(m => m.id === selectedMethod);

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

    const getProcessingTime = (type: string) => {
        switch (type) {
            case 'PAYPAL':
                return '1-2 business days';
            case 'BANK_TRANSFER':
                return '3-5 business days';
            case 'WISE':
                return '2-3 business days';
            case 'POST_TRANSFER':
                return '5-7 business days';
            default:
                return '3-5 business days';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button 
                        className={`${
                            canRequestPayout 
                                ? 'bg-green-600 hover:bg-green-700 text-white' 
                                : 'bg-gray-300 text-gray-600 cursor-not-allowed'
                        }`}
                        disabled={!canRequestPayout}
                        title={
                            canRequestPayout
                                ? "Request your payout"
                                : `You need at least ${formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT)} in approved commissions to request a payout.`
                        }
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Request Payout
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="text-xl">Request Payout</DialogTitle>
                    <DialogDescription className="text-base">
                        {canRequestPayout 
                            ? `Request a payout from your approved commissions. You can request up to ${formatCurrencyWithContext(parseFloat(approvedCommission))}.`
                            : `You need at least ${formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT)} in approved commissions to request a payout.`
                        }
                    </DialogDescription>
                </DialogHeader>
                
                {!canRequestPayout && (
                    <Alert variant="destructive" className="mb-4">
                        <Info className="h-4 w-4" />
                        <AlertTitle>Not Eligible</AlertTitle>
                        <AlertDescription>
                            You need {formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT - parseFloat(approvedCommission))} more in approved commissions to request a payout.
                        </AlertDescription>
                    </Alert>
                )}
                
                <div className="grid gap-6 py-4">
                    <Alert variant="default" className="bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-300">
                        <Info className="h-4 w-4" />
                        <AlertTitle className="text-sm font-medium">Security Notice</AlertTitle>
                        <AlertDescription className="text-xs">
                            Payout requests are processed securely using your pre-configured payment methods. Processing time depends on your selected method.
                        </AlertDescription>
                    </Alert>

                    <div className="grid gap-3">
                        <Label htmlFor="amount" className="text-sm font-medium">Amount to Withdraw ({currentCurrency})</Label>
                        <Input
                            id="amount"
                            type="number"
                            min={PAYOUT_CONFIG.MINIMUM_AMOUNT}
                            max={parseFloat(approvedCommission)}
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder={`Minimum ${formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT)}`}
                            disabled={!canRequestPayout}
                            className="text-lg"
                        />
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>Available: {formatCurrencyWithContext(parseFloat(approvedCommission))}</span>
                            <span>Min: {formatCurrencyWithContext(PAYOUT_CONFIG.MINIMUM_AMOUNT)}</span>
                        </div>
                    </div>

                    <div className="grid gap-3">
                        <Label htmlFor="payment_method" className="text-sm font-medium">Select Payment Method</Label>
                        {isLoadingMethods ? (
                            <div className="flex items-center gap-2 p-4 border rounded-md bg-muted/50">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-sm">Loading your payment methods...</span>
                            </div>
                        ) : payoutMethods.length > 0 ? (
                            <Select value={selectedMethod} onValueChange={setSelectedMethod}>
                                <SelectTrigger className="text-base">
                                    <SelectValue placeholder="Choose how you want to receive your payout" />
                                </SelectTrigger>
                                <SelectContent>
                                    {payoutMethods.map((method) => (
                                        <SelectItem key={method.id} value={method.id}>
                                            <div className="flex items-center gap-3 py-1">
                                                <div className="text-lg">{getMethodIcon(method.type)}</div>
                                                <div className="flex-1">
                                                    <div className="font-medium">{method.display_name}</div>
                                                    <div className="text-xs text-muted-foreground">{method.type}</div>
                                                </div>
                                                {method.is_default && (
                                                    <Badge variant="outline" className="text-xs">Default</Badge>
                                                )}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        ) : (
                            <div className="p-4 border rounded-md bg-muted/50 text-center">
                                <CreditCard className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground mb-2">
                                    No payment methods configured
                                </p>
                                <Button variant="outline" size="sm" asChild>
                                    <Link href="/account/payout-settings">
                                        <ExternalLink className="mr-1 h-3 w-3" />
                                        Add Payment Method
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>

                    {selectedMethodData && (
                        <div className="p-4 border rounded-lg bg-muted/50">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="text-2xl">{getMethodIcon(selectedMethodData.type)}</div>
                                <div>
                                    <div className="font-medium">{selectedMethodData.display_name}</div>
                                    <div className="text-sm text-muted-foreground">
                                        {selectedMethodData.type} • {getProcessingTime(selectedMethodData.type)}
                                    </div>
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Payment will be sent to this method once approved.
                            </p>
                        </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                        <Link 
                            href="/account/payout-settings" 
                            className="text-blue-600 hover:underline flex items-center gap-1"
                        >
                            <ExternalLink className="h-3 w-3" />
                            Manage payout settings
                        </Link>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleSubmit}
                        disabled={isLoading || !canRequestPayout || !selectedMethod || !amount}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            'Submit Request'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 