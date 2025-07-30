// src/contexts/AuthContext.tsx
'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  ReactNode,

} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/utils/axios';
import { User } from '@/types';
import axios from 'axios';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
login: (username: string, password: string, nextPath?: string) => Promise<boolean>;
  logout: () => void;
  clearAuthError: () => void;
}

interface TokenResponse {
  access: string;
  refresh: string;
  user?: User;
}

type ApiErrorData = {
  detail?: string;
  username?: string[];
  email?: string[];
  password?: string[];
  non_field_errors?: string[];
} | string;

const ACCESS_TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refresh_token';

const parseApiError = (error: unknown): string => {
  let errorMessage = 'An unexpected error occurred. Please try again.';

  if (axios.isAxiosError<ApiErrorData>(error)) {
    const data = error.response?.data;
    if (data) {
      if (typeof data === 'string' && data.trim()) {
        errorMessage = data.trim();
      } else if (typeof data === 'object' && data !== null) {
        if (data.detail) errorMessage = data.detail;
        else if (data.non_field_errors) errorMessage = data.non_field_errors.join(' ');
        else errorMessage = 'Received an unknown error format from the server.';
      }
    } else if (error.request) {
      errorMessage = 'Could not connect to the server. Please check your network connection.';
    } else {
      errorMessage = `Error setting up request: ${error.message}`;
    }
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  if (process.env.NODE_ENV === 'development') {
    console.error("API Error:", error);
  }

  return errorMessage;
};

const determineRedirectPath = (role: string | undefined): string => {
  switch (role?.toLowerCase()) {
    case 'admin': return '/account/admin';
    case 'vendor': return '/account/vendor';
    case 'affiliate': return '/account/affiliate';
    case 'customer': return '/account/customer';
    default:
      console.warn('AuthProvider: Unknown user role for redirection:', role);
      return '/account/customer';
  }
};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function ClientAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  // const searchParams = useSearchParams();
  const isMounted = useRef(true);

  const clearAuthTokens = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  };

  const fetchUserData = useCallback(async (): Promise<User | null> => {
    try {
      const response = await api.get<User>('/auth/me/');
      return response.data;
    } catch (err) {
      console.error('AuthProvider: Failed to fetch user data:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;

    const initializeAuth = async () => {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const storedUser = localStorage.getItem('user');
  let finalUser: User | null = null;

  try {
    if (accessToken && storedUser) {
      finalUser = JSON.parse(storedUser);
    }

    if (accessToken && !finalUser) {
      finalUser = await fetchUserData();
      if (!finalUser) {
        clearAuthTokens();
        localStorage.removeItem('user');
      } else {
        localStorage.setItem('user', JSON.stringify(finalUser));
      }
    }
  } catch (initError) {
    console.error("AuthProvider: Error during initialization", initError);
    clearAuthTokens();
    localStorage.removeItem('user');
    finalUser = null;
  } finally {
    if (isMounted.current) {
      setUser(finalUser);
      setIsLoading(false);
    }
  }
};


    initializeAuth();

    return () => {
      isMounted.current = false;
    };
  }, [fetchUserData]);

  const login = useCallback(
  async (username: string, password: string, nextPath?: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    let success = false;
    let finalUserData: User | null = null;
    let redirectPath = '/';

    try {
      const tokenResponse = await api.post<TokenResponse>('/auth/token/', { username, password });
      const { access, refresh, user: userFromToken } = tokenResponse.data;

      // Save tokens in localStorage
      localStorage.setItem(ACCESS_TOKEN_KEY, access);
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh);

      // Get user data
      finalUserData = userFromToken || await fetchUserData();

      if (finalUserData) {
        // Cache user in localStorage
        localStorage.setItem('user', JSON.stringify(finalUserData));
        success = true;

        // Determine redirect path
        if (nextPath && nextPath.startsWith('/')) {
          redirectPath = nextPath;
        } else {
          redirectPath = determineRedirectPath(finalUserData.role);
        }
      } else {
        throw new Error('Login succeeded (tokens received) but failed to get user data.');
      }

    } catch (err) {
      setError(parseApiError(err));
      clearAuthTokens();
      localStorage.removeItem('user');
      finalUserData = null;
      success = false;
    } finally {
      if (isMounted.current) {
        setUser(finalUserData);
        setIsLoading(false);
      }
    }

    if (success && finalUserData && isMounted.current) {
      router.push(redirectPath);
    }

    return success;
  },
  [fetchUserData, router]
);

  const logout = useCallback(() => {
    setUser(null);
    clearAuthTokens();
    localStorage.removeItem('user'); 
    setError(null);
    router.push('/sign-in');
  }, [router]);

  const clearAuthError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo(() => ({
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    logout,
    clearAuthError,
  }), [user, isLoading, error, login, logout, clearAuthError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    // <Suspense fallback={<div>Loading authentication...</div>}>
      <ClientAuthProvider>{children}</ClientAuthProvider>
    //  </Suspense>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
