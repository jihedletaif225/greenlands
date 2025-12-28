
// src/utils/axios.ts
import axios from 'axios';

/**
 * Production-grade Axios instance for Django REST Framework JWT authentication
 * 
 * Architecture:
 * - HTTP-only cookies store JWT tokens securely
 * - Automatic token refresh on 401 errors
 * - Single instance for entire application
 * - Follows DRF + Next.js App Router best practices
 */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true, // Essential: Send HTTP-only cookies
  timeout: 15000,
});

// Token refresh state management
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: any) => void;
  reject: (reason: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Response interceptor with automatic token refresh
 * Official JWT pattern for SPA applications
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Exclude auth endpoints from refresh logic
      const excludedUrls = ['/auth/login/', '/auth/logout/', '/auth/register/'];
      const requestUrl = originalRequest.url || '';
      const isExcludedUrl = excludedUrls.some(url => requestUrl.includes(url));

      if (isExcludedUrl) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue the request while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt token refresh using refresh_token cookie
        const refreshResponse = await fetch(`${api.defaults.baseURL}/auth/token/refresh/`, {
          method: 'POST',
          credentials: 'include', // Send refresh_token cookie
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (refreshResponse.ok) {
          // Token refreshed successfully, retry original request
          processQueue(null, 'refreshed');
          return api(originalRequest);
        } else {
          throw new Error('Token refresh failed');
        }
      } catch (refreshError) {
        // Refresh failed, redirect to sign-in
        processQueue(refreshError, null);
        
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/sign-in')) {
          window.location.href = '/sign-in';
        }
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
