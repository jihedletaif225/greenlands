

// src/components/auth/RoleProtected.tsx
'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

type RoleProtectedProps = {
  allowedRoles: string[];
  children: React.ReactNode;
};

export default function RoleProtected({ allowedRoles, children }: RoleProtectedProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  // Ensure pathname is always a string (usePathname can return null in typing)
  const pathname = usePathname() ?? '';
  const [isClientMounted, setIsClientMounted] = useState(false);
  const redirectInitiatedRef = useRef(false);

  useEffect(() => {
    setIsClientMounted(true);
  }, []);

  // Reset redirect flag when relevant auth state changes or pathname changes
  useEffect(() => {
      redirectInitiatedRef.current = false;
  }, [isLoading, isAuthenticated, user, pathname]); // Added pathname

  // Effect for handling redirection logic
  useEffect(() => {
    // --- Guards ---
    if (!isClientMounted || isLoading || redirectInitiatedRef.current) {
      return;
    }

    let redirectPath: string | null = null;

    // --- Determine Redirect Path ---
    if (!isAuthenticated) {
      // Not logged in -> redirect to login, preserving the intended destination via 'next'
      if (pathname !== '/sign-in') {
        console.log(`RoleProtected: Not authenticated, redirecting to sign-in from ${pathname}`);
        redirectPath = `/sign-in?next=${encodeURIComponent(pathname)}`; // Add 'next' query param
      }
    } else if (user && !allowedRoles.some(role => role.toUpperCase() === user.role.toUpperCase())) { // Case-insensitive check
      // Logged in, but wrong role -> redirect to a safe default page (e.g., home or products)
      // Avoid redirecting if already on a generally accessible page like '/' or '/products'
      const safeFallbackPath = '/'; // Or '/products' - choose your main public page
      if (pathname !== safeFallbackPath && !pathname.startsWith('/sign-in')) { // Avoid loops from sign-in
         console.log(`RoleProtected: Role mismatch (${user.role} not in [${allowedRoles.join(',')}]), redirecting to ${safeFallbackPath} from ${pathname}`);
         redirectPath = safeFallbackPath;
      }
    }

    // --- Execute Redirect ---
    if (redirectPath) {
      redirectInitiatedRef.current = true; // Mark redirect as initiated
      router.replace(redirectPath); // Use replace for auth redirects
    }
  }, [isClientMounted, isLoading, isAuthenticated, user, allowedRoles, router, pathname]); // Dependencies

  // --- Render Logic ---

  // 1. Render Loader if not mounted on client OR if auth is still loading.
  if (!isClientMounted || isLoading) {
    return <GlobalLoadingSpinner />;
  }

  // 2. If authenticated and user role is allowed, render children.
  //    Ensure user object exists and role matches (case-insensitive).
  if (isAuthenticated && user && allowedRoles.some(role => role.toUpperCase() === user.role.toUpperCase())) {
    return <>{children}</>;
  }

  // 3. Otherwise (not authenticated, wrong role, user data missing), render loader.
  //    The useEffect above will handle the actual redirection. Showing the loader
  //    prevents flashing incorrect content while the redirect occurs.
  return <GlobalLoadingSpinner />;
}
