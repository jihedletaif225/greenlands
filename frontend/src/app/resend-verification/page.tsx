
// src/app/resend-verification/page.tsx
import React from 'react';
import ResendVerificationForm from '@/components/auth/ResendVerificationForm'; // We will create this next

export const metadata = {
  title: 'Resend Verification Link - GreenLands',
};

export default function ResendVerificationPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-xl border border-green-100">
        <h2 className="text-2xl font-bold text-center text-green-800">Resend Verification Link</h2>
        <p className="text-sm text-center text-gray-600">
            Enter the email address you registered with to receive a new verification link.
        </p>
        <ResendVerificationForm /> {/* Render the new form */}
      </div>
    </div>
  );
}
