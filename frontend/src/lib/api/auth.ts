
// src/lib/api/auth.ts

import api from '../../utils/axios'; // <-- Use the robust api instance

// --- Types for API Responses (Optional but Recommended) ---
interface ApiSuccessResponse {
  message?: string;
}
interface LoginSuccessResponse {
  access: string;
  refresh: string;
  user: { /* ... user fields ... */ };
}

// --- Verification API Functions ---
export const verifyAccountWithLink = async (data: { uidb64: string; token: string }): Promise<ApiSuccessResponse> => {
  const url = `/auth/verify/${data.uidb64}/${data.token}/`;
  const response = await api.post<ApiSuccessResponse>(url);
  return response.data;
};

export const resendVerificationLink = async (data: { email: string }): Promise<ApiSuccessResponse> => {
  const url = '/auth/verify/resend/';
  const response = await api.post<ApiSuccessResponse>(url, data);
  return response.data;
};

// --- Other Auth API Functions ---
export const registerUser = async (userData: any): Promise<any> => {
  const response = await api.post('/auth/register/', userData);
  return response.data;
};

export const loginUser = async (credentials: any): Promise<LoginSuccessResponse> => {
  const response = await api.post<LoginSuccessResponse>('/auth/token/', credentials);
  return response.data;
};

export const logoutUser = async (refreshToken: string): Promise<ApiSuccessResponse> => {
    const response = await api.post<ApiSuccessResponse>('/auth/logout/', { refresh: refreshToken });
    return response.data;
};

export const getMe = async (): Promise<any> => {
    const response = await api.get('/auth/me/');
    return response.data;
};

// ... (add other auth-related functions if needed)
