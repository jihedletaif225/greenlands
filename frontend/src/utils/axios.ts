
// src/utils/axios.ts
import axios from 'axios';

/**
 * Axios instance configured for Next.js with proper SSR support
 * 
 * Best Practices Applied:
 * - Environment variable handling for different deployment environments
 * - Proper headers for API communication
 * - Credentials handling for authentication
 * - TypeScript support with proper error handling
 */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true, // Send cookies with requests for authentication
  timeout: 10000, // 10 second timeout to prevent hanging requests
});

/**
 * Request Interceptor
 * 
 * Adds Authorization header to requests when available.
 * Only runs on client-side to prevent SSR issues.
 */
api.interceptors.request.use(
  (config) => {
    // Only run on client-side where localStorage is available
    if (typeof window !== 'undefined') {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        // Handle localStorage access errors gracefully
        console.warn('Failed to access localStorage for token:', error);
      }
    }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);


/**
 * Response Interceptor
 * 
 * Handles token expiry and refresh logic with proper race condition prevention.
 * Uses Next.js compatible navigation instead of direct window.location.
 */

// Global state for token refresh management
let isRefreshing = false;
let failedQueue: { resolve: (value: unknown) => void; reject: (reason?: unknown) => void; }[] = [];

/**
 * Process queued requests after token refresh attempt
 */
const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Navigate to sign-in page using Next.js router
 * This is a callback that should be set by the AuthContext
 */
let navigateToSignIn: (() => void) | null = null;

export const setNavigateToSignIn = (callback: () => void) => {
  navigateToSignIn = callback;
};

api.interceptors.response.use(
  response => response, // Simply return successful responses
  async (error) => {
    const originalRequest = error.config;

    // This entire token refresh logic is client-side only.
    // It will not run during Server-Side Rendering (SSR) or in Server Components.
    if (typeof window !== 'undefined') {
      // List of URLs that should not trigger the token refresh logic on a 401 error.
      const excludedUrls = [
        '/auth/token/', // Login endpoint
        '/auth/token/refresh/', // Refresh endpoint
      ];

      // Check if it's a 401 error, not a retry, and not an excluded URL.
      if (error.response?.status === 401 && !originalRequest._retry && !excludedUrls.includes(originalRequest.url || '')) {
        if (isRefreshing) {
          // If already refreshing, queue the original request
          return new Promise(function (resolve, reject) {
            failedQueue.push({ resolve, reject });
          }).then(token => {
            // When refresh is done, retry the request with the new token
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            return api(originalRequest);
          }).catch(err => {
            // If the queued request fails after refresh attempt, propagate the error
            return Promise.reject(err);
          });
        }

        // Mark the request as retried and start the refresh process
        originalRequest._retry = true;
        isRefreshing = true;

        let refreshToken: string | null = null;
        if (typeof window !== 'undefined') {
          try {
            refreshToken = localStorage.getItem('refresh_token');
          } catch (error) {
            console.warn('Failed to access localStorage for refresh token:', error);
          }
        }
        
        if (!refreshToken) {
          console.error("No refresh token available.");
          isRefreshing = false;
          // Use Next.js compatible navigation
          if (navigateToSignIn) {
            navigateToSignIn();
          } else if (typeof window !== 'undefined') {
            // Fallback for cases where navigateToSignIn is not set
            window.location.href = '/sign-in';
          }
          return Promise.reject(error);
        }

        try {
          console.log('Attempting token refresh...');
          // Use a separate, clean axios instance or the global one for the refresh call
          // to avoid interceptor loops if the refresh endpoint itself requires auth (it shouldn't)
          // or if it fails in a way that triggers this interceptor again.
          const refreshResponse = await axios.post(
            `${api.defaults.baseURL}/auth/token/refresh/`, // Use baseURL from the instance
            { refresh: refreshToken }
          );

          const newAccessToken = refreshResponse.data.access;
          console.log('Token refreshed successfully.');

          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('token', newAccessToken);
              if (refreshResponse.data.refresh) {
                localStorage.setItem('refresh_token', refreshResponse.data.refresh);
              }
            } catch (error) {
              console.warn('Failed to save tokens to localStorage:', error);
            }
          }


          // Update the default Authorization header for subsequent requests
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;

          // Process the queue with the new token
          processQueue(null, newAccessToken);

          // Update the header of the original request being retried
          originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;

          // Retry the original request
          return api(originalRequest);
        } catch (refreshError: unknown) {
          console.error('Token refresh failed:', refreshError);
          
          // Clear tokens and redirect on refresh failure
          if (typeof window !== 'undefined') {
            try {
              localStorage.removeItem('token');
              localStorage.removeItem('refresh_token');
            } catch (error) {
              console.warn('Failed to clear tokens from localStorage:', error);
            }
          }
          
          // Use Next.js compatible navigation
          if (navigateToSignIn) {
            navigateToSignIn();
          } else if (typeof window !== 'undefined') {
            // Fallback for cases where navigateToSignIn is not set
            window.location.href = '/sign-in';
          }

          // Process the queue with the error
          processQueue(refreshError instanceof Error ? refreshError : new Error('Token refresh failed'), null);

          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false; // Ensure the flag is reset whether refresh succeeded or failed
        }
      }
    }

    // For errors other than 401, or if it's already a retry, just reject
    return Promise.reject(error);
  }
);

export default api;
