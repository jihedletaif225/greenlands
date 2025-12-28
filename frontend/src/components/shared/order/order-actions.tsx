// frontend/src/components/shared/order/order-actions.tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  canCancelOrder, 
  canRefundOrder, 
  getOrderStatusInfo,
  getNextPossibleStatuses 
} from '@/lib/order-status-utils';
import { useOrderUpdates } from '@/hooks/use-order-updates';
import { Order } from '@/lib/actions/order.actions';
import { 
  CreditCard, 
  Truck, 
  CheckCircle, 
  XCircle, 
  Loader2,
  AlertTriangle 
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface OrderActionsProps {
  order: Order;
  isAdmin: boolean;
  onOrderUpdate?: (updatedOrder: Order) => void;
}

export default function OrderActions({ 
  order, 
  isAdmin, 
  onOrderUpdate 
}: OrderActionsProps) {
  const { updateStatus } = useOrderUpdates();
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const statusInfo = getOrderStatusInfo(order.status);
  const nextStatuses = getNextPossibleStatuses(order.status);

  const handleStatusUpdate = async (
    action: 'mark-paid' | 'mark-delivered' | 'cancel',
    newStatus: string,
    confirmationMessage?: string
  ) => {
    if (confirmationMessage && !window.confirm(confirmationMessage)) {
      return;
    }

    setIsUpdating(action);
    setError(null);
    setSuccess(null);

    try {
      const result = await updateStatus(order.id, newStatus, action);
      
      if (result.success) {
        setSuccess(`Order successfully updated to ${newStatus}`);
        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(null), 3000);
        
        // Notify parent component
        if (onOrderUpdate) {
          onOrderUpdate({ ...order, status: newStatus });
        }
      } else {
        setError(result.error || 'Failed to update order');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsUpdating(null);
    }
  };

  // Customer actions
  const renderCustomerActions = () => {
    if (isAdmin) return null;

    return (
      <div className="space-y-3">
        {/* Payment button for unpaid orders */}
        {statusInfo.showPaymentButton && ['STRIPE', 'PAYPAL'].includes(order.payment_method) && (
          <Button 
            className="w-full" 
            size="lg"
            onClick={() => window.location.href = `/checkout/${order.id}`}
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Complete Payment
          </Button>
        )}

        {/* Cancel order button */}
        {canCancelOrder(order.status) && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="w-full">
                <XCircle className="h-4 w-4 mr-2" />
                Cancel Order
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel Order</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to cancel this order? This action cannot be undone.
                  {statusInfo.canRefund && ' Any payments will be refunded within 3-5 business days.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Order</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => handleStatusUpdate('cancel', 'CANCELLED')}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {isUpdating === 'cancel' ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-2" />
                  )}
                  Cancel Order
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {/* Contact support for delivered orders */}
        {order.status === 'DELIVERED' && (
          <Button variant="outline" className="w-full">
            Need Help? Contact Support
          </Button>
        )}
      </div>
    );
  };

  // Admin actions
  const renderAdminActions = () => {
    if (!isAdmin) return null;

    return (
      <div className="space-y-3">
        <div className="text-sm font-medium text-foreground mb-2">
          Admin Actions
        </div>

        {/* Mark as paid (COD orders) */}
        {!statusInfo.canRefund && order.payment_method === 'COD' && order.status === 'PENDING' && (
          <Button
            onClick={() => handleStatusUpdate('mark-paid', 'PAID')}
            disabled={isUpdating === 'mark-paid'}
            className="w-full"
            size="sm"
          >
            {isUpdating === 'mark-paid' ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <CreditCard className="h-4 w-4 mr-2" />
            )}
            Mark as Paid
          </Button>
        )}

        {/* Mark as delivered */}
        {['PAID', 'PROCESSING', 'SHIPPED'].includes(order.status) && (
          <Button
            onClick={() => handleStatusUpdate('mark-delivered', 'DELIVERED')}
            disabled={isUpdating === 'mark-delivered'}
            className="w-full"
            size="sm"
          >
            {isUpdating === 'mark-delivered' ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <CheckCircle className="h-4 w-4 mr-2" />
            )}
            Mark as Delivered
          </Button>
        )}

        {/* Quick status updates */}
        {nextStatuses.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Quick Actions:</div>
            <div className="flex flex-wrap gap-2">
              {nextStatuses.map((status) => {
                const nextStatusInfo = getOrderStatusInfo(status);
                return (
                  <Badge
                    key={status}
                    variant="outline"
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => {
                      // This would need proper API endpoints for each status
                      console.log(`Update to ${status}`);
                    }}
                  >
                    {nextStatusInfo.label}
                  </Badge>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Success message */}
      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            {success}
          </AlertDescription>
        </Alert>
      )}

      {/* Error message */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error}
            <Button
              variant="link"
              size="sm"
              className="p-0 h-auto ml-2 text-destructive"
              onClick={() => setError(null)}
            >
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Actions */}
      {renderCustomerActions()}
      {renderAdminActions()}
    </div>
  );
}