
"use client";

import { useEffect, useState, useCallback } from "react";
import axios, { AxiosError } from "axios";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle, DollarSign, TrendingUp, Users, FileText, Info, Clock, XCircle, Link as LinkIcon, Copy } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart2 } from 'lucide-react';
import api from "@/utils/axios";
import { API_ENDPOINTS } from '@/lib/constants';

interface AffiliateBalance {
  pending: number;
  completed: number;
  approved: number;
  paid: number;
  total: number;
}

interface PayoutRequest {
  id: number;
  amount: number;
  payment_method: string;
  payment_method_display: string;
  status: string;
  created_at: string;
  updated_at: string;
  notes?: string;
}

interface TermsData {
  current_terms: {
    id: number;
    version: string;
    title: string;
    content: string;
    is_active: boolean;
    effective_date: string;
  };
  has_accepted: boolean;
  accepted_at: string | null;
  needs_acceptance: boolean;
}

interface Referral {
  id: number;
  product_title: string | null;
  referred_user_username: string | null;
  order_id: number | null;
  commission_amount: string;
  status: 'PENDING' | 'COMPLETED' | 'APPROVED' | 'PAID' | 'REJECTED';
  created_at: string;
}

interface AffiliateStats {
  affiliate_code: string;
  referral_link_base: string;
  total_referrals: number;
  pending_commission: string;
  approved_commission: string;
  paid_commission: string;
  referrals: Referral[];
}

const MINIMUM_PAYOUT = 50; // $50 minimum payout
const PAYOUT_METHODS = [
  { value: 'PAYPAL', label: 'PayPal', description: 'Fastest payout method (1-2 business days)', icon: '💳' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer', description: 'Direct to your bank account (3-5 business days)', icon: '🏦' },
  { value: 'WISE', label: 'Wise', description: 'International transfers (2-3 business days)', icon: '🌍' },
  { value: 'POST_TRANSFER', label: 'Post Transfer', description: 'Traditional bank transfer (5-7 business days)', icon: '📮' },
];

export default function AffiliateDashboard() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<AffiliateBalance | null>(null);
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
  const [termsData, setTermsData] = useState<TermsData | null>(null);
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTermsDialog, setShowTermsDialog] = useState(false);
  const [showPayoutDialog, setShowPayoutDialog] = useState(false);
  const [acceptingTerms, setAcceptingTerms] = useState(false);
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    amount: '',
    payment_method: 'PAYPAL',
    payment_details: '',
  });

  const fetchAffiliateData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch balance
      const balanceResponse = await api.get(API_ENDPOINTS.ORDERS.AFFILIATE_BALANCE);
      console.log('Balance response status:', balanceResponse.status);
      console.log('Balance data:', balanceResponse.data);
      setBalance(balanceResponse.data);

      // Fetch payout requests
      const payoutResponse = await api.get(API_ENDPOINTS.ORDERS.AFFILIATE_PAYOUT_REQUESTS);
      console.log('Payout response status:', payoutResponse.status);
      console.log('Payout data:', payoutResponse.data);
      setPayoutRequests(payoutResponse.data.results || []);

      // Fetch terms status
      const termsResponse = await api.get(API_ENDPOINTS.ORDERS.AFFILIATE_TERMS_STATUS);
      console.log('Terms response status:', termsResponse.status);
      console.log('Terms data:', termsResponse.data);
      setTermsData(termsResponse.data);

      // Fetch affiliate stats
      const statsResponse = await api.get(API_ENDPOINTS.ORDERS.AFFILIATE_DASHBOARD);
      console.log('Stats response status:', statsResponse.status);
      console.log('Stats data:', statsResponse.data);
      setStats(statsResponse.data);

    } catch (error: unknown) {
      console.error('Error fetching affiliate data:', error);
      
      // Set fallback data for testing
      if (!balance) {
        setBalance({
          pending: 0,
          completed: 0,
          approved: 0,
          paid: 0,
          total: 0
        });
      }
      
      if (!stats) {
        setStats({
          affiliate_code: 'TEST123',
          referral_link_base: 'http://localhost:3000/?ref=TEST123',
          total_referrals: 0,
          pending_commission: '0.00',
          approved_commission: '0.00',
          paid_commission: '0.00',
          referrals: []
        });
      }
      
      toast({
        title: "Error",
        description: "Failed to load affiliate data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [balance, stats]);  // Only include component state that might change
  
  useEffect(() => {
    fetchAffiliateData();
  }, [fetchAffiliateData]);

  const handleAcceptTerms = async () => {
    try {
      setAcceptingTerms(true);
      
      // const response = await api.post(API_ENDPOINTS.ORDERS.AFFILIATE_TERMS_ACCEPT, {
      //   terms_version: termsData?.current_terms.version,
      //   accepted: true
      // });

      toast({
        title: "Success",
        description: "Terms accepted successfully",
      });
      setShowTermsDialog(false);
      fetchAffiliateData(); // Refresh data
    } catch (error: unknown) {
      console.error('Error accepting terms:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to accept terms",
        variant: "destructive",
      });
    } finally {
      setAcceptingTerms(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!payoutForm.amount || !payoutForm.payment_details) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setRequestingPayout(true);
      
      await api.post(API_ENDPOINTS.ORDERS.AFFILIATE_PAYOUT_REQUESTS, {
        amount: parseFloat(payoutForm.amount),
        payment_method: payoutForm.payment_method,
        payment_details: payoutForm.payment_details,
      });

      toast({
        title: "Success",
        description: "Payout request submitted successfully",
      });
      
      setShowPayoutDialog(false);
      setPayoutForm({ amount: '', payment_method: 'PAYPAL', payment_details: '' });
      fetchAffiliateData(); // Refresh data
    } catch (error) {
      console.error('Error requesting payout:', error);
      let errorMessage = "Failed to submit payout request";
      
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{error?: string}>;
        errorMessage = axiosError.response?.data?.error || errorMessage;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setRequestingPayout(false);
    }
  };

  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard",
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'PENDING': { variant: 'secondary' as const, text: 'Pending' },
      'COMPLETED': { variant: 'default' as const, text: 'Completed' },
      'APPROVED': { variant: 'default' as const, text: 'Approved' },
      'PAID': { variant: 'default' as const, text: 'Paid' },
      'REJECTED': { variant: 'destructive' as const, text: 'Rejected' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'secondary' as const, text: status };
    return <Badge variant={config.variant}>{config.text}</Badge>;
  };

  const getStatusExplanation = (status: string) => {
    const explanations = {
      'PENDING': 'Your payout request is being reviewed',
      'COMPLETED': 'Payout request has been processed',
      'APPROVED': 'Payout has been approved and will be processed soon',
      'PAID': 'Payment has been sent to your account',
      'REJECTED': 'Payout request was rejected - check notes for details',
    };
    return explanations[status as keyof typeof explanations] || 'Status unknown';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const canRequestPayout = (balance?.approved || 0) >= MINIMUM_PAYOUT;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 bg-background">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Debug: Show if we're getting any data
  console.log('Current state:', { balance, stats, termsData, payoutRequests });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 bg-background">
      <div className="flex items-center justify-between mb-6">
        <div>
        <h1 className="text-3xl font-bold text-foreground">Affiliate Dashboard</h1>
          <p className="text-muted-foreground">Manage your affiliate activities and earnings</p>
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Welcome, {user?.name || user?.username}</span>
        </div>
      </div>

      {/* Terms Acceptance Alert */}
      {termsData?.needs_acceptance && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You need to accept the current affiliate terms and conditions to continue.
            <Button 
              variant="link" 
              className="p-0 h-auto font-normal"
              onClick={() => setShowTermsDialog(true)}
            >
              View and accept terms
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Referral Link Section */}
      {stats && (
        <Card className="mb-8 border-border">
          <CardHeader className="border-b border-border bg-muted">
            <CardTitle className="flex items-center gap-2 text-foreground">
              <LinkIcon className="h-5 w-5" />
              Your Referral Link
            </CardTitle>
            <CardDescription>
              Share this link to earn commissions. It tracks users who visit via your code: <code className="bg-muted px-1 rounded">{stats.affiliate_code}</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center space-x-2">
            <Input value={stats.referral_link_base} readOnly className="flex-grow bg-background border-border text-foreground" />
            <Button variant="outline" size="icon" onClick={() => handleCopyLink(stats.referral_link_base)}>
              <Copy className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b border-border bg-muted">
            <CardTitle className="text-sm font-medium text-foreground">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(balance?.pending || 0)}</div>
            <p className="text-xs text-muted-foreground">Awaiting order completion</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b border-border bg-muted">
            <CardTitle className="text-sm font-medium text-foreground">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(balance?.completed || 0)}</div>
            <p className="text-xs text-muted-foreground">Ready for approval</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b border-border bg-muted">
            <CardTitle className="text-sm font-medium text-foreground">Approved</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(balance?.approved || 0)}</div>
            <p className="text-xs text-muted-foreground">Available for payout</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b border-border bg-muted">
            <CardTitle className="text-sm font-medium text-foreground">Total Earned</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(balance?.total || 0)}</div>
            <p className="text-xs text-muted-foreground">All time earnings</p>
          </CardContent>
        </Card>
      </div>

      {/* Payout Management Section */}
      <Card className="mb-8 border-border">
        <CardHeader className="border-b border-border bg-muted">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <DollarSign className="h-5 w-5" />
            Payout Management
          </CardTitle>
          <CardDescription>
            Request payouts and track your payment history
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Payout Status Info */}
          <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">How Payouts Work</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Minimum payout: ${MINIMUM_PAYOUT}</li>
                  <li>• Processing time: 1-5 business days depending on payment method</li>
                  <li>• Commissions must be approved before payout</li>
                  <li>• Multiple payment methods available</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Request Payout Section */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg border border-primary/20">
            <div className="space-y-1">
              <p className="font-medium text-foreground">Available for Payout</p>
              <p className="text-3xl font-bold text-primary">
                {formatCurrency(balance?.approved || 0)}
              </p>
              <p className="text-sm text-muted-foreground">
                Minimum payout: ${formatCurrency(MINIMUM_PAYOUT)}
              </p>
            </div>
            <div className="text-right space-y-2">
              <Button 
                onClick={() => setShowPayoutDialog(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                size="lg"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Request Payout
              </Button>
              <p className="text-xs text-muted-foreground">
                {canRequestPayout 
                  ? "Ready to request payout" 
                  : `Need ${formatCurrency(MINIMUM_PAYOUT - (balance?.approved || 0))} more to meet minimum`
                }
              </p>
            </div>
          </div>

          {/* Progress Indicator */}
          {!canRequestPayout && (balance?.approved || 0) > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-sm text-muted-foreground mb-1">
                <span>Progress to minimum payout</span>
                <span>{Math.round(((balance?.approved || 0) / MINIMUM_PAYOUT) * 100)}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(((balance?.approved || 0) / MINIMUM_PAYOUT) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Debug Info - Remove this later */}
          <div className="text-xs text-muted-foreground p-2 bg-muted rounded">
            Debug: Balance data - {JSON.stringify(balance)}
            <br />
            Can request payout: {canRequestPayout.toString()}
            <br />
            Approved balance: {balance?.approved || 0}
            <br />
            Minimum required: {MINIMUM_PAYOUT}
          </div>

          {/* Payout History */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Payout History</h3>
            {payoutRequests.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No payout requests yet.
              </p>
            ) : (
              <div className="space-y-4">
                {payoutRequests.map((request) => (
                  <div key={request.id} className="border border-border rounded-lg p-4 bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="font-medium text-foreground">{formatCurrency(request.amount)}</p>
                          <p className="text-sm text-muted-foreground">
                            {request.payment_method_display}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {getStatusBadge(request.status)}
                        <p className="text-sm text-muted-foreground">
                          {new Date(request.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {getStatusExplanation(request.status)}
                    </p>
                    {request.notes && (
                      <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
                        Note: {request.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Referrals Section */}
      {stats && stats.referrals.length > 0 && (
        <Card className="mb-8 border-border">
          <CardHeader className="border-b border-border bg-muted">
            <CardTitle className="flex items-center gap-2 text-foreground">
              <BarChart2 className="h-5 w-5" />
              Recent Referrals
            </CardTitle>
            <CardDescription>
              Your last 10 successful referrals
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-foreground">Date</TableHead>
                  <TableHead className="text-foreground">Order ID</TableHead>
                  <TableHead className="text-foreground">Commission</TableHead>
                  <TableHead className="text-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.referrals.map((referral) => (
                  <TableRow key={referral.id}>
                    <TableCell className="text-foreground">
                      {new Date(referral.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {referral.order_id ? `#${referral.order_id}` : 'N/A'}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {formatCurrency(parseFloat(referral.commission_amount))}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(referral.status)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Terms Status */}
      <Card className="border-border">
        <CardHeader className="border-b border-border bg-muted">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <FileText className="h-5 w-5" />
            Terms & Conditions
          </CardTitle>
          <CardDescription>
            Your current terms acceptance status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Terms Version {termsData?.current_terms.version}</p>
              <p className="text-sm text-muted-foreground">
                {termsData?.has_accepted 
                  ? `Accepted on ${new Date(termsData.accepted_at!).toLocaleDateString()}`
                  : "Terms acceptance required"
                }
              </p>
            </div>
            <div className="flex items-center gap-2">
              {termsData?.has_accepted ? (
                <Badge variant="default" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Accepted
                </Badge>
              ) : (
                <Button 
                  variant="outline" 
                  onClick={() => setShowTermsDialog(true)}
                >
                  View Terms
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Terms Dialog */}
      <Dialog open={showTermsDialog} onOpenChange={setShowTermsDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Affiliate Terms & Conditions
            </DialogTitle>
            <DialogDescription>
              Please read and accept the terms to continue with the affiliate program
            </DialogDescription>
          </DialogHeader>
          
          <div className="mt-4">
            <div 
              className="prose prose-sm max-w-none prose-headings:text-foreground prose-p:text-muted-foreground"
              dangerouslySetInnerHTML={{ 
                __html: termsData?.current_terms.content || '' 
              }} 
            />
          </div>

          <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border">
            <Button 
              variant="outline" 
              onClick={() => setShowTermsDialog(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAcceptTerms}
              disabled={acceptingTerms}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {acceptingTerms ? "Accepting..." : "I Accept These Terms"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payout Request Dialog */}
      <Dialog open={showPayoutDialog} onOpenChange={setShowPayoutDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Payout</DialogTitle>
            <DialogDescription>
              Submit a payout request for your approved commissions
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {!canRequestPayout && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You need at least ${formatCurrency(MINIMUM_PAYOUT)} in approved balance to request a payout. 
                  Current balance: {formatCurrency(balance?.approved || 0)}
                </AlertDescription>
              </Alert>
            )}
            
            <div>
              <Label htmlFor="amount" className="text-foreground">Amount</Label>
              <Input
                id="amount"
                type="number"
                placeholder={`Minimum $${MINIMUM_PAYOUT}`}
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                min={MINIMUM_PAYOUT}
                max={balance?.approved || 0}
                step="0.01"
                disabled={!canRequestPayout}
                className="bg-background border-border text-foreground"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Available: {formatCurrency(balance?.approved || 0)}
                {!canRequestPayout && (
                  <span className="text-destructive ml-2">
                    (Need ${formatCurrency(MINIMUM_PAYOUT - (balance?.approved || 0))} more)
                  </span>
                )}
              </p>
            </div>

            <div>
              <Label htmlFor="payment_method" className="text-foreground">Payment Method</Label>
              <Select 
                value={payoutForm.payment_method} 
                onValueChange={(value) => setPayoutForm({ ...payoutForm, payment_method: value })}
              >
                <SelectTrigger className="bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYOUT_METHODS.map((method) => (
                    <SelectItem key={method.value} value={method.value}>
                      <div>
                        <div className="font-medium">{method.label}</div>
                        <div className="text-xs text-muted-foreground">{method.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="payment_details" className="text-foreground">Payment Details</Label>
              <Textarea
                id="payment_details"
                placeholder={
                  payoutForm.payment_method === 'PAYPAL' 
                    ? 'Enter your PayPal email address'
                    : payoutForm.payment_method === 'BANK_TRANSFER'
                    ? 'Enter your bank account details (Account number, routing number, bank name)'
                    : 'Enter your payment details'
                }
                value={payoutForm.payment_details}
                onChange={(e) => setPayoutForm({ ...payoutForm, payment_details: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border">
            <Button 
              variant="outline" 
              onClick={() => setShowPayoutDialog(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleRequestPayout}
              disabled={requestingPayout || !payoutForm.amount || !payoutForm.payment_details || !canRequestPayout}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {requestingPayout ? "Submitting..." : canRequestPayout ? "Submit Request" : "Insufficient Balance"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
