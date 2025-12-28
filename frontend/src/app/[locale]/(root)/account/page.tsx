'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/components/providers/client-user-provider';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

export default function DashboardRedirect() {
  const { user, isAuthenticated } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && user) {
      const role = user.role?.toLowerCase();

      switch (role) {
        case 'admin':
          router.replace('/account/admin');
          break;
        case 'vendor':
          router.replace('/account/vendor');
          break;
        case 'affiliate':
          router.replace('/account/affiliate');
          break;
        case 'customer':
        default:
          router.replace('/account/customer');
          break;
      }
    }
  }, [user, isAuthenticated, router]);

  return <GlobalLoadingSpinner />;
}