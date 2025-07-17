
// src/utils/axios.ts
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1', // Use localhost to match cookie domain
  headers: { // Good practice to set default headers here if applicable
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true, // This tells Axios to send cookies with requests
});

// --- Request Interceptor ---
// Adds the Authorization header to requests
api.interceptors.request.use(
  (config) => {
    // This interceptor should only run on the client-side where localStorage is available.
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);


// --- Response Interceptor ---
// Handles token expiry and refresh logic, preventing race conditions

let isRefreshing = false; // Flag to indicate if a token refresh is in progress
let failedQueue: { resolve: (value: unknown) => void; reject: (reason?: unknown) => void; }[] = []; // Queue for requests that failed while refreshing

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error); // Reject queued requests if refresh failed
    } else {
      prom.resolve(token); // Resolve queued requests with the new token
    }
  });
  failedQueue = []; // Clear the queue
};

api.interceptors.response.use(
  response => response, // Simply return successful responses
  async (error) => {
    const originalRequest = error.config;

    // This entire token refresh logic is client-side only.
    // It will not run during Server-Side Rendering (SSR) or in Server Components.
    if (typeof window !== 'undefined') {
      // Check if it's a 401 error and not related to the refresh endpoint itself
      if (error.response?.status === 401 && !originalRequest._retry && originalRequest.url !== '/auth/token/refresh/') {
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

        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          console.error("No refresh token available.");
          isRefreshing = false; // Reset flag
          // Redirect or handle logout globally
          window.location.href = '/login';
          return Promise.reject(error); // Reject the original error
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

          localStorage.setItem('token', newAccessToken);
          // If the refresh endpoint also returns a new refresh token, update it too
          if (refreshResponse.data.refresh) localStorage.setItem('refresh_token', refreshResponse.data.refresh);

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
          localStorage.removeItem('token');
          localStorage.removeItem('refresh_token');

          // Process the queue with the error
          processQueue(refreshError instanceof Error ? refreshError : new Error('Token refresh failed'), null);

          // Redirect or handle logout globally
          window.location.href = '/login';

          return Promise.reject(refreshError); // Reject with the refresh error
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
