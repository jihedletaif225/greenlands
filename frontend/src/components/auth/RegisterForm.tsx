
// src/components/auth/RegisterForm.tsx
'use client';

import React, { useState, FormEvent } from "react";
import { clientApi as api } from '@/lib/api/client'; // Import your custom Axios instance
import axios, { AxiosError } from "axios"; // Keep for isAxiosError type checking if needed, or remove if api instance handles all
import Link from 'next/link';
import { API_ENDPOINTS } from '@/lib/api/endpoints';

// ... (Keep existing imports and type definitions) ...
type ApiErrorResponse = {
  message?: string;
  username?: string[];
  email?: string[];
  password?: string[];
  role?: string[];
  detail?: string;
};


export default function RegisterForm() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("CUSTOMER");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setRegistrationSuccess(false);

    if (!username || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      // Use your custom 'api' instance here
      await api.post(API_ENDPOINTS.AUTH.REGISTER, { // The baseURL from your api instance will be prepended
        username,
        email,
        password,
        role
      });
      setRegistrationSuccess(true); // Show success message
      // Clear form fields
      setUsername("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setRole("CUSTOMER");

    } catch (err) {
      // ... (Keep existing error handling logic) ...
      console.error("Registration failed:", err);
      let errorMessage = "Registration failed. Please try again."; // Default message
      // Ensure you're using the global axios for type checking if 'api' doesn't expose it directly
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<ApiErrorResponse>;
        if (axiosError.response?.data) {
          const responseData = axiosError.response.data;
          const fieldErrors = Object.entries(responseData)
            .filter(([key, value]) => key !== 'detail' && key !== 'message' && Array.isArray(value) && value.length > 0)
            .map(([key, value]) =>
              `${key.charAt(0).toUpperCase() + key.slice(1)}: ${Array.isArray(value) ? value.join(', ') : value}`);

          if (fieldErrors.length > 0) {
            errorMessage = fieldErrors.join('; ');
          } else if (responseData.detail) {
            errorMessage = responseData.detail;
          } else if (responseData.message) {
            errorMessage = responseData.message;
          } else if (typeof responseData === 'string') {
            errorMessage = responseData;
          }
        } else if (axiosError.request) {
          errorMessage = "Could not connect to the server. Please check your connection.";
        }
      }
      setError(errorMessage);
      setRegistrationSuccess(false);
    } finally {
      setIsLoading(false);
    }
  };

  // --- UPDATED SUCCESS MESSAGE ---
  if (registrationSuccess) {
    return (
      <div className="p-4 text-center space-y-4">
        <h3 className="text-xl font-semibold text-brand-primary">Registration Successful!</h3>
        <p className="text-gray-600">
          Please check your email inbox (and spam folder) for a verification <strong className="font-medium">link</strong> to activate your account.
        </p>
        <p className="text-sm text-gray-500">
          Click the link in the email to complete the process.
        </p>
        {/* Removed link to code verification page. Optionally link to login or just let user close. */}
        <Link href="/sign-in" className="inline-block mt-4 font-medium text-brand-primary hover:text-brand-secondary">
          Go to Login (after verifying)
        </Link>
      </div>
    );
  }
  // --- END UPDATED SUCCESS MESSAGE ---

  // Otherwise, show the registration form (Keep existing form JSX)
  return (
    <form onSubmit={handleRegister} className="space-y-4">
      {/* ... Keep all form inputs and error display ... */}
      {error && (
        <div className="p-3 text-sm text-red-700 bg-red-100 border border-red-400 rounded">
          {error}
        </div>
      )}
      {/* Username */}
      <div>
        <label htmlFor="reg-username" className="block text-sm font-medium text-gray-700">Username</label>
        <input
          id="reg-username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          disabled={isLoading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-primary focus:border-brand-primary sm:text-sm disabled:bg-gray-100"
          autoComplete="username"
        />
      </div>
      {/* Email */}
      <div>
        <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700">Email</label>
        <input
          id="reg-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-primary focus:border-brand-primary sm:text-sm disabled:bg-gray-100"
          autoComplete="email"
        />
      </div>
      {/* Password */}
      <div>
        <label htmlFor="reg-password" className="block text-sm font-medium text-gray-700">Password</label>
        <input
          id="reg-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={isLoading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-primary focus:border-brand-primary sm:text-sm disabled:bg-gray-100"
          autoComplete="new-password"
        />
      </div>
      {/* Confirm Password */}
      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm Password</label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          disabled={isLoading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm disabled:bg-gray-100"
          autoComplete="new-password"
        />
      </div>
      {/* Role */}
      <div>
        <label htmlFor="role" className="block text-sm font-medium text-gray-700">Register As</label>
        <select
          id="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          disabled={isLoading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-brand-primary focus:border-brand-primary sm:text-sm disabled:bg-gray-100"
        >
          <option value="CUSTOMER">Customer</option>
          <option value="VENDOR">Vendor</option>
          <option value="AFFILIATE">Affiliate</option>
        </select>
      </div>
      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-primary
          ${isLoading
            ? 'bg-brand-primary/30 cursor-not-allowed'
            : 'bg-brand-primary hover:bg-brand-secondary'
          }`}
      >
        {isLoading ? 'Registering...' : 'Create Account'}
      </button>
      {/* Link to Login */}
      {/* Removed duplicate Link to Login, assuming one is enough or placed elsewhere in the page layout */}
    </form>
  );
}

/*
Original JSX for reference if needed:

    <form onSubmit={handleRegister} className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-red-700 bg-red-100 border border-red-400 rounded">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="reg-username" className="block text-sm font-medium text-gray-700">Username</label>
        <input id="reg-username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required disabled={isLoading} />
      </div>
      <div>
        <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700">Email</label>
        <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={isLoading} />
      </div>
      <div>
        <label htmlFor="reg-password" className="block text-sm font-medium text-gray-700">Password</label>
        <input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={isLoading} />
      </div>
      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm Password</label>
        <input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={isLoading} />
      </div>
      <div>
        <label htmlFor="role" className="block text-sm font-medium text-gray-700">Register As</label>
        <select id="role" value={role} onChange={(e) => setRole(e.target.value)} disabled={isLoading}>
          <option value="CUSTOMER">Customer</option>
          <option value="VENDOR">Vendor</option>
          <option value="AFFILIATE">Affiliate</option>
        </select>
      </div>
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Registering...' : 'Create Account'}
      </button>
      <p className="text-sm text-center text-gray-600">
        Already have an account?{' '}
        <Link href="/sign-in" className="font-medium text-brand-primary hover:text-brand-secondary">
          Login here
        </Link>
      </p>
    </form>
  );
}
*/

