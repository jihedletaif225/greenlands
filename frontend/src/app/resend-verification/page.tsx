
// src/app/resend-verification/page.tsx
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import ResendVerificationForm from '@/components/auth/ResendVerificationForm';
import { BRAND_CONFIG } from '@/lib/constants';

export const metadata = {
  title: `Resend Verification Link - ${BRAND_CONFIG.NAME}`,
};

export default function ResendVerificationPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-foreground">Resend Verification Link</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-center text-muted-foreground mb-6">
              Enter the email address you registered with to receive a new verification link.
            </p>
            <ResendVerificationForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
