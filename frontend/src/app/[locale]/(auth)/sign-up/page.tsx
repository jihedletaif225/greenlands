// src/app/(auth)/sign-up/page.tsx
import { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BRAND_CONFIG } from '@/lib/constants';
import SignUpForm from './signup-form';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata() {
  const t = await getTranslations('Auth');
  return {
    title: t('Sign Up'),
  };
}

export default async function SignUpPage() {
  const t = await getTranslations('Auth');

  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-foreground">{t('Sign Up')}</CardTitle>
          </CardHeader>
          <CardContent>
            <SignUpForm />
          </CardContent>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          {t('Already have an account?')}{' '}
          <Link href="/sign-in" className="text-primary hover:text-primary/80 underline-offset-4 hover:underline">
            {t('Sign In')}
          </Link>
        </div>
      </div>
    </div>
  );
}