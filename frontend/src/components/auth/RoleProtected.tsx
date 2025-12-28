// src/components/auth/RoleProtected.tsx
'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useUser } from '@/components/providers/client-user-provider';
import { useRouter, usePathname } from 'next/navigation';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

type RoleProtectedProps = {
  allowedRoles: string[];
  children: React.ReactNode;
};

export default function RoleProtected({ allowedRoles, children }: RoleProtectedProps) {
  const { user, isAuthenticated } = useUser();
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const [isClientMounted, setIsClientMounted] = useState(false);
  const redirectInitiatedRef = useRef(false);

  useEffect(() => {
    setIsClientMounted(true);
  }, []);

  // Reset redirect flag when relevant auth state changes or pathname changes
  useEffect(() => {
    redirectInitiatedRef.current = false;
  }, [isAuthenticated, user, pathname]);

  // Effect for handling redirection logic
  useEffect(() => {
    // --- Guards ---
    if (!isClientMounted || redirectInitiatedRef.current) {
      return;
    }

    let redirectPath: string | null = null;

    // --- Determine Redirect Path ---
    if (!isAuthenticated) {
      // Not logged in -> redirect to login, preserving the intended destination via 'next'
      if (pathname !== '/sign-in') {
        console.log(`RoleProtected: Not authenticated, redirecting to sign-in from ${pathname}`);
        redirectPath = `/sign-in?next=${encodeURIComponent(pathname)}`;
      }
    } else if (user && !allowedRoles.some(role => role.toUpperCase() === user.role.toUpperCase())) {
      // Logged in, but wrong role -> redirect to a safe default page
      const safeFallbackPath = '/';
      if (pathname !== safeFallbackPath && !pathname.startsWith('/sign-in')) {
        console.log(`RoleProtected: Role mismatch (${user.role} not in [${allowedRoles.join(',')}]), redirecting to ${safeFallbackPath} from ${pathname}`);
        redirectPath = safeFallbackPath;
      }
    }

    // --- Execute Redirect ---
    if (redirectPath) {
      redirectInitiatedRef.current = true;
      router.replace(redirectPath);
    }
  }, [isClientMounted, isAuthenticated, user, allowedRoles, router, pathname]);

  // --- Render Logic ---

  // 1. Render Loader if not mounted on client
  if (!isClientMounted) {
    return <GlobalLoadingSpinner />;
  }

  // 2. If authenticated and user role is allowed, render children
  if (isAuthenticated && user && allowedRoles.some(role => role.toUpperCase() === user.role.toUpperCase())) {
    return <>{children}</>;
  }

  // 3. Otherwise, render loader while redirect occurs
  return <GlobalLoadingSpinner />;
}
