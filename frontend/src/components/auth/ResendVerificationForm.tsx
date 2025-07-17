
// src/components/auth/ResendVerificationForm.tsx
'use client';

import React, { useState, FormEvent, useId } from 'react';
import axios, { AxiosError } from 'axios';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertCircle } from 'lucide-react';

// --- Types ---
type ResendApiErrorResponse = { error?: string; detail?: string; message?: string; email?: string[]; } | string;
type ResendSuccessResponse = { message?: string; };

// --- Helper Function ---
const parseApiError = (err: unknown): string => {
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
            {success && (
                <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>{success}</AlertDescription>
                </Alert>
            )}
            
            {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {/* Email Input Field */}
            {!success && (
                <div className="space-y-2">
                    <Label htmlFor={emailInputId} className="text-foreground">
                        Email Address
                    </Label>
                    <Input
                        id={emailInputId}
                        type="email"
                        autoComplete="email"
                        className="bg-background border-border text-foreground"
                        placeholder="Enter your registration email"
                        value={email}
                        onChange={(e) => { 
                            setEmail(e.target.value); 
                            setError(null); 
                            setSuccess(null); 
                        }}
                        required
                        disabled={isLoading}
                        aria-invalid={!!error}
                        aria-describedby={error ? feedbackId : undefined}
                    />
                </div>
            )}

            {/* Submit Button */}
            {!success && (
                <Button 
                    type="submit" 
                    disabled={isLoading} 
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                    {isLoading ? 'Sending...' : 'Send New Verification Link'}
                </Button>
            )}

            {/* Navigation Links */}
            <div className="text-sm text-center text-muted-foreground space-x-1">
                <Link href="/sign-in" className="font-medium text-primary hover:text-primary/80">
                    Back to Login
                </Link>
                {!success && (
                    <>
                        <span>|</span>
                        <Link href="/sign-up" className="font-medium text-primary hover:text-primary/80">
                            Register
                        </Link>
                    </>
                )}
            </div>
        </form>
    );
}
