
// src/components/AppInitializer.tsx
'use client'; // This component uses hooks, so it must be a Client Component

import React, { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext'; // Adjust path
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'; // Adjusted path to match project structure

interface AppInitializerProps {
  children: ReactNode;
}

const AppInitializer: React.FC<AppInitializerProps> = ({ children }) => {
  const { isLoading } = useAuth(); // Get loading state from context

  if (isLoading) {
    // Show loading indicator while the initial auth check is running
    return <GlobalLoadingSpinner />;
  }

  // Once loading is false, render the children (the actual page)
  return <>{children}</>;
};

export default AppInitializer;
