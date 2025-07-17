import api from '@/utils/axios';
import { API_ENDPOINTS } from '@/lib/constants';
import { UserNameSchema } from '@/lib/validator';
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
    // Get current user from auth context or session
    const userResponse = await api.get('/auth/me/');
    const userId = userResponse.data.id;

    // Update the user's name - use the correct endpoint
    const response = await api.patch(`/auth/users/${userId}/`, {
      name: data.name,
    });

    return {
      success: true,
      message: 'Name updated successfully.',
      data: response.data,
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Failed to update user name:', error.message);
    } else {
      console.error('Unknown error updating user name:', error);
    }
    const errorMessage =
      (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
      'An unknown error occurred while updating your name.';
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
    // Get current user from auth context or session
    const userResponse = await api.get('/auth/me/');
    const userId = userResponse.data.id;

    // Update the user's email - use the correct endpoint
    const response = await api.patch(`/auth/users/${userId}/`, {
      email: data.email,
    });

    return {
      success: true,
      message: 'Email updated successfully.',
      data: response.data,
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Failed to update user email:', error.message);
    } else {
      console.error('Unknown error updating user email:', error);
    }
    const errorMessage =
      (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
      'An unknown error occurred while updating your email.';
    return { success: false, message: errorMessage };
  }
}

/**
 * Updates the user's password
 * @param data - The password data
 * @returns A success or error object with a message
 */
export async function updateUserPassword(data: { 
  currentPassword: string; 
  newPassword: string; 
  confirmPassword: string; 
}) {
  try {
    // Get current user from auth context or session
    const userResponse = await api.get('/auth/me/');
    const userId = userResponse.data.id;

    // Update the user's password - use the correct endpoint
    const response = await api.patch(`/auth/users/${userId}/`, {
      current_password: data.currentPassword,
      new_password: data.newPassword,
      confirm_password: data.confirmPassword,
    });

    return {
      success: true,
      message: 'Password updated successfully.',
      data: response.data,
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Failed to update user password:', error.message);
    } else {
      console.error('Unknown error updating user password:', error);
    }
    const errorMessage =
      (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
      'An unknown error occurred while updating your password.';
    return { success: false, message: errorMessage };
  }
}

/**
 * Gets the current user's profile information
 * @returns The user profile data
 */
export async function getUserProfile() {
  try {
    const response = await api.get('/auth/me/');
    return {
      success: true,
      data: response.data,
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Failed to get user profile:', error.message);
    } else {
      console.error('Unknown error getting user profile:', error);
    }
    return { 
      success: false, 
      message: 'Failed to load user profile.',
      data: null 
    };
  }
} 