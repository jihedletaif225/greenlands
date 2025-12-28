// src/components/AppInitializer.tsx
'use client';

import React, { ReactNode } from 'react';

interface AppInitializerProps {
  children: ReactNode;
}

// This component is no longer needed with Server Components
// User data is fetched server-side in UserProvider
const AppInitializer: React.FC<AppInitializerProps> = ({ children }) => {
  // No loading state needed - server handles it
  return <>{children}</>;
};

export default AppInitializer;
