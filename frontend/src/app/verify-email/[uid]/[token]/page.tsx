
// src/app/verify-email/[uid]/[token]/page.tsx
'use client'; // Keep this directive

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';

// --- Types ---
type VerifyApiErrorResponse = {
    error?: string;
    detail?: string;
    message?: string;
} | string;

type VerifySuccessResponse = {
    message?: string;
};

// --- Helper Function ---
const parseApiError = (err: unknown): string => {
    // (Keep your existing parseApiError function)
     let errorMessage = "An unexpected error occurred. Please try again.";
    if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<VerifyApiErrorResponse>;
        const data = axiosError.response?.data;
        if (data) {
            if (typeof data === 'string' && data.trim().length > 0) errorMessage = data.trim();
            else if (typeof data === 'object' && data !== null) {
                if (data.error) errorMessage = data.error;
                else if (data.detail) errorMessage = data.detail;
                else if (data.message) errorMessage = data.message;
            }
        } else if (axiosError.request) errorMessage = "Could not connect to the server.";
        else errorMessage = `Error setting up request: ${axiosError.message}`;
    } else if (err instanceof Error) errorMessage = err.message;
    if (process.env.NODE_ENV === 'development') console.error("API Error:", err);
    return errorMessage;
};


// --- Component ---
export default function VerifyEmailPage() {
    const params = useParams();
    const router = useRouter();
    const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
    const [message, setMessage] = useState('Verifying your account...');

    const uid = typeof params.uid === 'string' ? params.uid : null;
    const token = typeof params.token === 'string' ? params.token : null;

    // --- FIX: Set document title dynamically ---
    useEffect(() => {
        if (status === 'pending') {
            document.title = 'Verifying Email... - GreenLands';
        } else if (status === 'success') {
            document.title = 'Account Verified! - GreenLands';
        } else if (status === 'error') {
            document.title = 'Verification Failed - GreenLands';
        }
    }, [status]); // Update title when status changes
    // --- END FIX ---

    useEffect(() => {
        if (uid && token) {
            const attemptVerification = async () => {
                setMessage('Verifying your account...');
                setStatus('pending');
                try {
                    const verifyUrl = `${process.env.NEXT_PUBLIC_API_URL}/auth/verify/${uid}/${token}/`;
                    const response = await axios.post<VerifySuccessResponse>(verifyUrl);
                    setMessage(response.data.message || 'Account verified successfully!');
                    setStatus('success');
                    setTimeout(() => { router.push('/login'); }, 3000);
                } catch (err) {
                    const errorMessage = parseApiError(err);
                    setMessage(errorMessage);
                    setStatus('error');
                }
            };
            attemptVerification();
        } else {
             setMessage('Invalid or incomplete verification link.');
             setStatus('error');
        }
    }, [uid, token, router]);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen py-2 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
            <div className="p-8 bg-white shadow-xl rounded-lg max-w-md text-center border border-green-100">
                <h1 className="text-2xl font-bold mb-4 text-green-800">Account Verification</h1>

                {/* Keep the rest of the JSX for displaying status, messages, and links */}
                {status === 'pending' && (
                    <>
                        <GlobalLoadingSpinner />
                        <p className="text-gray-600 mt-4">{message}</p>
                    </>
                )}
                {status === 'success' && (
                    <>
                        {/* Success Icon */}
                        <svg className="mx-auto h-12 w-12 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                        <p className="text-green-700 mt-4 mb-4">{message}</p>
                        <Link href="/login" legacyBehavior>
                            <a className="text-indigo-600 hover:text-indigo-800 font-medium">
                                Proceed to Login
                            </a>
                        </Link>
                    </>
                )}
                {status === 'error' && (
                     <>
                        {/* Error Icon */}
                        <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-red-600 mt-4 mb-4">{message}</p>
                        <Link href="/resend-verification" legacyBehavior>
                             <a className="text-indigo-600 hover:text-indigo-800 font-medium">
                                Request a new verification link?
                             </a>
                        </Link>
                     </>
                )}
            </div>
        </div>
    );
}
