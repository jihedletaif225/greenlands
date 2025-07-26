
// src/app/(auth)/sign-in/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import SeparatorWithOr from '@/components/shared/separator-or';
import { BRAND_CONFIG } from '@/lib/constants';
import SignInForm from './signin-form';
// import { GoogleSignInForm } from './google-signin-form';

export const metadata: Metadata = {
  title: 'Sign In',
};

export default async function SignInPage(props: {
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
            <CardTitle className="text-2xl font-bold text-foreground">Sign In</CardTitle>
          </CardHeader>
          <CardContent>
            <SignInForm />
          </CardContent>
        </Card>
        
        <SeparatorWithOr />
        
        {/* <GoogleSignInForm /> */}
        
        <SeparatorWithOr>New to {BRAND_CONFIG.NAME}?</SeparatorWithOr>

        <Link href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
          <Button className="w-full" variant="outline">
            Create your {BRAND_CONFIG.NAME} account
          </Button>
        </Link>
      </div>
    </div>
  );
}