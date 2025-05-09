
// src/app/dashboard/page.tsx
'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardRedirect() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      switch (user.role) {
        case 'ADMIN':
          router.push('/dashboard/admin');
          break;
        case 'VENDOR':
          router.push('/dashboard/vendor');
          break;
        case 'AFFILIATE':
          router.push('/dashboard/affiliate');
          break;
        default:
          router.push('/dashboard'); // Fallback or a public dashboard
          break;
      }
    }
  }, [isLoading, user, router]);

  return <div>Loading dashboard...</div>;
}
