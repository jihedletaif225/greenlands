
// src/app/verify-email/[uid]/[token]/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner';
import { BRAND_CONFIG } from '@/lib/constants';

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

    // --- Set document title dynamically ---
    useEffect(() => {
        if (status === 'pending') {
            document.title = `Verifying Email... - ${BRAND_CONFIG.NAME}`;
        } else if (status === 'success') {
            document.title = `Account Verified! - ${BRAND_CONFIG.NAME}`;
        } else if (status === 'error') {
            document.title = `Verification Failed - ${BRAND_CONFIG.NAME}`;
        }
    }, [status]);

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
                    setTimeout(() => { router.push('/sign-in'); }, 3000);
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
        <div className="flex justify-center items-center min-h-screen bg-background">
            <div className="w-full max-w-md space-y-6 p-4">
                <Card className="shadow-lg border-border">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl font-bold text-foreground">Account Verification</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center space-y-4">
                        {status === 'pending' && (
                            <>
                                <GlobalLoadingSpinner />
                                <p className="text-muted-foreground">{message}</p>
                            </>
                        )}
                        
                        {status === 'success' && (
                            <>
                                <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
                                <p className="text-foreground font-medium">{message}</p>
                                <p className="text-sm text-muted-foreground">
                                    Redirecting to login page...
                                </p>
                                <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
                                    <Link href="/sign-in">
                                        Proceed to Login
                                    </Link>
                                </Button>
                            </>
                        )}
                        
                        {status === 'error' && (
                             <>
                                <XCircle className="mx-auto h-12 w-12 text-destructive" />
                                <p className="text-destructive font-medium">{message}</p>
                                <Button asChild variant="outline">
                                    <Link href="/resend-verification">
                                        Request a new verification link
                                    </Link>
                                </Button>
                             </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
