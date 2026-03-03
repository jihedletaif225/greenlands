'use server'

import { serverApi as api } from '@/lib/api/server';
import { User } from '@/types';
import * as DTO from '@/types/api';
import { mapUserDTOToUser } from '@/lib/api/mapping';
import { UserNameSchema } from '@/lib/validator';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { z } from 'zod';

// =================================================================
// USER PROFILE ACTIONS
// =================================================================

/**
 * Updates the user's name
 * @param data - The user name data
 * @returns A success or error object with a message
 */
export async function updateUserName(data: z.infer<typeof UserNameSchema>) {
  try {
    const userResponse = await api.get<DTO.UserDTO>(API_ENDPOINTS.AUTH.ME);
    const userId = userResponse.data.id;

    const response = await api.patch<DTO.UserDTO>(API_ENDPOINTS.USERS.UPDATE(userId), {
      name: data.name,
    });

    return {
      success: true,
      message: 'Name updated successfully.',
      data: mapUserDTOToUser(response.data),
    };
  } catch (error: any) {
    console.error('Failed to update user name:', error.message || error);
    const errorMessage = error.response?.data?.detail || 'An unknown error occurred while updating your name.';
    return { success: false, message: errorMessage };
  }
}

/**
 * Updates the user's email
 * @param data - The user email data
 * @returns A success or error object with a message
 */
export async function updateUserEmail(data: { email: string }) {
  try {
    const userResponse = await api.get<DTO.UserDTO>(API_ENDPOINTS.AUTH.ME);
    const userId = userResponse.data.id;

    const response = await api.patch<DTO.UserDTO>(API_ENDPOINTS.USERS.UPDATE(userId), {
      email: data.email,
    });

    return {
      success: true,
      message: 'Email updated successfully.',
      data: mapUserDTOToUser(response.data),
    };
  } catch (error: any) {
    console.error('Failed to update user email:', error.message || error);
    const errorMessage = error.response?.data?.detail || 'An unknown error occurred while updating your email.';
    return { success: false, message: errorMessage };
  }
}

/**
 * Updates the user's password
 */
export async function updateUserPassword(data: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  try {
    const userResponse = await api.get<DTO.UserDTO>(API_ENDPOINTS.AUTH.ME);
    const userId = userResponse.data.id;

    const response = await api.patch(API_ENDPOINTS.USERS.UPDATE(userId), {
      current_password: data.currentPassword,
      new_password: data.newPassword,
      confirm_password: data.confirmPassword,
    });

    return {
      success: true,
      message: 'Password updated successfully.',
      data: response.data,
    };
  } catch (error: any) {
    console.error('Failed to update user password:', error.message || error);
    const errorMessage = error.response?.data?.detail || 'An unknown error occurred while updating your password.';
    return { success: false, message: errorMessage };
  }
}

/**
 * Gets the current user's profile information
 * @returns The user profile data
 */
export async function getUserProfile(): Promise<{ success: boolean; data: User | null; message?: string }> {
  try {
    const response = await api.get<DTO.UserDTO>(API_ENDPOINTS.AUTH.ME);
    return {
      success: true,
      data: mapUserDTOToUser(response.data),
    };
  } catch (error: any) {
    console.error('Failed to get user profile:', error.message || error);
    return {
      success: false,
      message: 'Failed to load user profile.',
      data: null
    };
  }
}
