
// src/app/account/page.tsx
'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function DashboardRedirect() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [redirectAttempted, setRedirectAttempted] = useState(false);

  useEffect(() => {
    // Don't attempt redirect while still loading
    if (isLoading) {
      return;
    }

    // If we've already attempted a redirect, don't try again
    if (redirectAttempted) {
      return;
    }

    // If no user and not loading, redirect to login
    if (!user) {
      console.log('DashboardRedirect: No user found, redirecting to login');
      router.push('/sign-in');
      return;
    }

    // User exists, determine redirect path based on role
    console.log('DashboardRedirect: User found with role:', user.role);
    setRedirectAttempted(true);

    let redirectPath = '/account/customer'; // Default fallback

    switch (user.role?.toLowerCase()) {
      case 'admin':
        redirectPath = '/account/admin';
        break;
      case 'vendor':
        redirectPath = '/account/vendor';
        break;
      case 'affiliate':
        redirectPath = '/account/affiliate';
        break;
      case 'customer':
      default:
        redirectPath = '/account/customer';
        break;
    }

    console.log('DashboardRedirect: Redirecting to:', redirectPath);
    router.push(redirectPath);
  }, [isLoading, user, router, redirectAttempted]);

  // Show loading state while determining redirect
  if (isLoading || !redirectAttempted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // This should not be reached, but just in case
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="text-center">
        <p className="text-foreground">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}