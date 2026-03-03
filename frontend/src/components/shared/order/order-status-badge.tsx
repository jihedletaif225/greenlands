// frontend/src/components/shared/order/order-status-badge.tsx
'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { getOrderStatusInfo } from '@/lib/utils/order-status-utils';

interface OrderStatusBadgeProps {
  status: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  className?: string;
}

export default function OrderStatusBadge({
  status,
  variant,
  className = ''
}: OrderStatusBadgeProps) {
  const statusInfo = getOrderStatusInfo(status);

  // If no variant is provided, use the existing logic
  const badgeVariant = variant || (status === 'DELIVERED' ? 'default' : 'destructive');

  return (
    <Badge
      variant={badgeVariant}
      className={className}
    >
      {statusInfo.label}
    </Badge>
  );
}