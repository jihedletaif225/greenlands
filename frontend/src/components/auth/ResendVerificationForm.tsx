
// src/components/auth/ResendVerificationForm.tsx
'use client';

import React, { useState, FormEvent, useId } from 'react';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';

// --- Types (Can share with VerifyEmailPage or define locally) ---
type ResendApiErrorResponse = { error?: string; detail?: string; message?: string; email?: string[]; } | string;
type ResendSuccessResponse = { message?: string; };

// --- Helper Function (Use shared or define locally) ---
const parseApiError = (err: unknown): string => {
    // (Same implementation as before)
     let errorMessage = "An unexpected error occurred. Please try again.";
    if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<ResendApiErrorResponse>;
        const data = axiosError.response?.data;
        if (data) {
            if (typeof data === 'string' && data.trim().length > 0) errorMessage = data.trim();
            else if (typeof data === 'object' && data !== null) {
                if (data.error) errorMessage = data.error;
                else if (data.detail) errorMessage = data.detail;
                else if (data.message) errorMessage = data.message;
                else if (data.email) errorMessage = `Email: ${data.email.join(', ')}`;
            }
        } else if (axiosError.request) errorMessage = "Could not connect to the server.";
        else errorMessage = `Error setting up request: ${axiosError.message}`;
    } else if (err instanceof Error) errorMessage = err.message;
    if (process.env.NODE_ENV === 'development') console.error("API Error:", err);
    return errorMessage;
};

// --- Component ---
export default function ResendVerificationForm() {
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const emailInputId = useId();
    const feedbackId = useId();

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);
        setSuccess(null);

        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            setError("Please enter a valid email address.");
            return;
        }

        setIsLoading(true);
        try {
            const resendUrl = `${process.env.NEXT_PUBLIC_API_URL}/auth/verify/resend/`;
            const response = await axios.post<ResendSuccessResponse>(resendUrl, { email });
            // Use the message from backend, or a default one
            setSuccess(response.data.message || "If an account with this email exists and requires verification, a new link has been sent.");
            setEmail(''); // Clear email field on success
        } catch (err) {
            setError(parseApiError(err));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Feedback Area */}
            {(success || error) && (
                <div
                    id={feedbackId}
                    role="status"
                    aria-live="polite"
                    className={`p-3 text-sm rounded border ${
                        success
                            ? 'text-green-700 bg-green-100 border-green-400'
                            : 'text-red-700 bg-red-100 border-red-400'
                    }`}
                >
                    {success || error}
                </div>
            )}

            {/* Email Input Field */}
            {!success && ( // Hide input field after success
                <div className="space-y-1">
                    <label htmlFor={emailInputId} className="block text-sm font-medium text-gray-700">
                        Email Address
                    </label>
                    <input
                        id={emailInputId}
                        type="email"
                        autoComplete="email"
                        className={`w-full px-3 py-2 border rounded shadow-sm focus:outline-none focus:ring-2 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                            error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                        }`}
                        placeholder="Enter your registration email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError(null); setSuccess(null); }}
                        required
                        disabled={isLoading}
                        aria-invalid={!!error}
                        aria-describedby={error ? feedbackId : undefined}
                    />
                </div>
            )}

            {/* Submit Button */}
            {!success && ( // Hide button after success
                <button
                    type="submit"
                    className={`w-full px-4 py-2 font-medium text-white rounded transition duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${
                        isLoading ? 'bg-green-300 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
                    }`}
                    disabled={isLoading}
                    aria-busy={isLoading}
                >
                    {isLoading ? 'Sending...' : 'Send New Verification Link'}
                </button>
            )}

            {/* Navigation Links */}
            <div className="text-sm text-center text-gray-600 space-x-1">
                <Link href="/login" className="font-medium text-green-600 hover:text-green-500">
                    Back to Login
                </Link>
                {!success && ( // Show register link only if not successful yet
                    <>
                        <span>|</span>
                        <Link href="/register" className="font-medium text-green-600 hover:text-green-500">
                            Register
                        </Link>
                    </>
                )}
            </div>
        </form>
    );
}
