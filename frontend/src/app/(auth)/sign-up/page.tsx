// src/app/(auth)/sign-up/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import SeparatorWithOr from '@/components/shared/separator-or';

import SignUpForm from './signup-form';

export const metadata: Metadata = {
  title: 'Sign Up',
};

export default async function SignUpPage(props: {
  searchParams: Promise<{
    callbackUrl: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const { callbackUrl = '/' } = searchParams;

  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-foreground">Create Account</CardTitle>
          </CardHeader>
          <CardContent>
            <SignUpForm />
          </CardContent>
        </Card>
        
        <SeparatorWithOr>Already have an account?</SeparatorWithOr>

        <Link href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
          <Button className="w-full" variant="outline">
            Sign in to your account
          </Button>
        </Link>
      </div>
    </div>
  );
} 