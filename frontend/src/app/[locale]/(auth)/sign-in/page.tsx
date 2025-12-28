// src/app/(auth)/sign-in/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import SeparatorWithOr from '@/components/shared/separator-or';
import { BRAND_CONFIG } from '@/lib/constants';
import SignInForm from './signin-form';

export const metadata: Metadata = {
  title: 'Sign In',
};

export default function SignInPage(props: { searchParams: Promise<{ callbackUrl?: string }> }) {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-foreground">Sign In</CardTitle>
          </CardHeader>
          <CardContent>
            <SignInForm />
          </CardContent>
        </Card>

        <SeparatorWithOr>New customer?</SeparatorWithOr>

        <Link href="/sign-up">
          <Button className="w-full" variant="outline">
            Create your account
          </Button>
        </Link>
      </div>
    </div>
  );
}
