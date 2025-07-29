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
  ReactNode, // Import ReactNode
  Suspense,
} from 'react'; // ReactNode is already imported, no change needed here.
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/utils/axios'; // Your configured axios instance
import { User } from '@/types/'; // Import the shared User type
import axios, { AxiosError } from 'axios';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  clearAuthError: () => void;
}

// Define types for API responses (adjust based on your backend)
interface TokenResponse {
  access: string;
  refresh: string;
  user?: User; // Optional: Some backends return user data with tokens
}

// More specific error detail type from backend if possible
type ApiErrorData = {
  detail?: string;
  username?: string[];
  email?: string[];
  password?: string[];
  non_field_errors?: string[];
  // Add other potential error fields
} | string; // Backend might just return a plain string error

// --- Constants ---
const ACCESS_TOKEN_KEY = 'token'; // Align with apiClient (axios.ts)
const REFRESH_TOKEN_KEY = 'refresh_token'; // Align with apiClient (axios.ts)

// --- Helper Function: Parse API Errors ---
// Centralized error parsing logic
const parseApiError = (error: unknown): string => {
  let errorMessage = 'An unexpected error occurred. Please try again.';

  if (axios.isAxiosError<ApiErrorData>(error)) {
    const data = error.response?.data;
    if (data) {
      if (typeof data === 'string' && data.trim()) {
        errorMessage = data.trim();
      } else if (typeof data === 'object' && data !== null) {
        // Prioritize specific fields if they exist
        if (data.detail) errorMessage = data.detail;
        else if (data.non_field_errors) errorMessage = data.non_field_errors.join(' ');
        // Combine field-specific errors (optional, can make messages long)
        // else {
        //   const fieldErrors = Object.entries(data)
        //     .filter(([, value]) => Array.isArray(value) && value.length > 0)
        //     .map(([key, value]) => `${key}: ${value.join(', ')}`);
        //   if (fieldErrors.length > 0) errorMessage = fieldErrors.join('; ');
        // }
        // Fallback if no specific fields matched but it's an object
        else if (errorMessage === 'An unexpected error occurred. Please try again.') {
             errorMessage = 'Received an unknown error format from the server.';
        }
      }
    } else if (error.request) {
      errorMessage = 'Could not connect to the server. Please check your network connection.';
    } else {
      errorMessage = `Error setting up request: ${error.message}`;
    }
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  // Log the original error during development for easier debugging
  if (process.env.NODE_ENV === 'development') {
    console.error("API Error:", error);
  }

  return errorMessage;
};


// --- Helper Function: Determine Redirect Path ---
const determineRedirectPath = (role: string | undefined): string => {
    switch (role?.toLowerCase()) { // Use lowercase for case-insensitivity
      case 'admin': return '/account/admin';
      case 'vendor': return '/account/vendor';
      case 'affiliate': return '/account/affiliate'; // Assuming this path exists
      case 'customer': return '/account/customer';
      default:
        console.warn('AuthProvider: Unknown user role for redirection:', role);
        return '/account/customer'; // Sensible default
    }
};

// --- Context Creation ---
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- Client Auth Provider Component (with useSearchParams) ---
function ClientAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start loading initially
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMounted = useRef(true);

  // --- Helper: Set Axios Auth Header & Manage Tokens ---
  const setAuthHeader = useCallback((accessToken: string | null, refreshToken?: string) => {
    if (accessToken) {
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    } else {
      delete api.defaults.headers.common['Authorization'];
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }, []); // No dependencies, this function is stable

  // --- Helper: Fetch User Data ---
  const fetchUserData = useCallback(async (): Promise<User | null> => {
    console.log('AuthProvider: Attempting to fetch user data...');
    try {
      const response = await api.get<User>('/auth/me/'); // Your user details endpoint
      console.log('AuthProvider: User data fetched successfully:', response.data);
      return response.data;
    } catch (err) {
      console.error('AuthProvider: Failed to fetch user data:', err);
      return null; // Return null on failure
    }
  }, []); // Stable due to useCallback with empty dependencies

  // --- Initialization Effect (Check token on mount) ---
  useEffect(() => {
    isMounted.current = true;
    let didInitialize = false; // Flag to prevent setting loading false prematurely if unmounted

    const initializeAuth = async () => {
      console.log('AuthProvider: Initializing authentication...');
      const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
      let finalUser: User | null = null;

      try {
        if (accessToken) {
          console.log('AuthProvider: Found access token in storage.');
          setAuthHeader(accessToken); // Set header immediately
          finalUser = await fetchUserData();
          if (!finalUser) {
            // Token might be invalid/expired
            console.log('AuthProvider: Failed to fetch user with existing token. Clearing token.');
            setAuthHeader(null); // Clear invalid token
            // Optionally try refresh token logic here
          }
        } else {
          console.log('AuthProvider: No access token found.');
        }
      } catch (initError) {
          console.error("AuthProvider: Error during initialization", initError);
          setAuthHeader(null); // Clear auth state on error
          finalUser = null;
      } finally {
          // Ensure state is only set if component is still mounted
          if (isMounted.current) {
            setUser(finalUser); // Set user (null or object)
            setIsLoading(false); // Finish loading *after* setting user
            didInitialize = true;
            console.log('AuthProvider: Initialization complete. isLoading: false, User:', finalUser);
          }
      }
    };

    initializeAuth();

    // Cleanup function
    return () => {
      console.log('AuthProvider: Unmounting.');
      isMounted.current = false;
      // If initialization finished after unmount, log it
      if (!didInitialize) {
          console.log('AuthProvider: Unmounted before initialization could complete.');
      }
    };
  }, [fetchUserData, setAuthHeader]); // Add setAuthHeader dependency

  // --- Login Function ---
  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    console.log('AuthProvider: Attempting login...');
    let success = false;
    let finalUserData: User | null = null;
    let redirectPath = '/'; // Default redirect path

    try {
      // 1. Get Tokens
      const tokenResponse = await api.post<TokenResponse>('/auth/token/', { username, password });
      const { access, refresh, user: userFromToken } = tokenResponse.data;

      // 2. Set Header & Store Tokens (pass both tokens)
      setAuthHeader(access, refresh);

      // 3. Get User Data
      finalUserData = userFromToken || await fetchUserData();

      if (finalUserData) {
        success = true;
        redirectPath = determineRedirectPath(finalUserData.role);
        // Safely access searchParams
        if (searchParams) {
          const nextPath = searchParams.get('next');
          if (nextPath && nextPath.startsWith('/')) {
            redirectPath = nextPath;
          }
        }
        console.log('AuthProvider: Login successful, user data obtained:', finalUserData);
      } else {
        throw new Error('Login succeeded (tokens received) but failed to get user data.');
      }

    } catch (err) {
      setError(parseApiError(err)); // Use centralized parser
      setAuthHeader(null); // Clear tokens on failure
      finalUserData = null; // Ensure user is null
      success = false;
    } finally {
      // --- FIX: Ensure state updates happen before loading is false, only if mounted ---
      if (isMounted.current) {
        setUser(finalUserData); // Set user state (null or object)
        setIsLoading(false); // NOW set loading false
        console.log('AuthProvider: Login attempt complete. isLoading: false, User:', finalUserData);
      }
    }

    // --- Perform Redirect AFTER state updates ---
    if (success && finalUserData && isMounted.current) {
        console.log(`AuthProvider: Redirecting to ${redirectPath}`);
        router.push(redirectPath);
    } else if (success && !isMounted.current) {
        console.warn("AuthProvider: Login successful but component unmounted before redirect.");
    }

    return success; // Return success status

  }, [fetchUserData, router, searchParams, setAuthHeader]); // Added dependencies

  // --- Logout Function ---
  const logout = useCallback(() => {
    console.log('AuthProvider: Logging out.');
    setUser(null);
    setAuthHeader(null); // Clears header and tokens from localStorage
    setError(null);
    // Redirect to login page after logout
            router.push('/sign-in');
  }, [router, setAuthHeader]); // Added dependencies

  // --- Clear Error ---
  const clearAuthError = useCallback(() => {
    setError(null);
  }, []);

  // --- Memoized Context Value ---
  const value = useMemo(() => ({
    user,
    isAuthenticated: !!user, // Derived state
    isLoading,
    error,
    login,
    logout,
    clearAuthError,
  }), [user, isLoading, error, login, logout, clearAuthError]);

  // --- Render Provider ---
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// --- Auth Provider Component with Suspense ---
export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div>Loading authentication...</div>}>
      <ClientAuthProvider>{children}</ClientAuthProvider>
    </Suspense>
  );
}

// --- Custom Hook for Consuming Context ---
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
