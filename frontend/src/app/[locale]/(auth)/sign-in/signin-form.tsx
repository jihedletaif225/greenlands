'use client';

import React, { useTransition } from 'react';
import { useUser } from '@/components/providers/client-user-provider';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

interface SignInFormProps {
  nextPath?: string;
}

export default function SignInForm({ nextPath }: SignInFormProps) {
  const t = useTranslations('Auth');
  const auth = useUser();
  const { formAction, error, isPending } = auth.useLoginForm();
  const [, startTransition] = useTransition();
  const router = useRouter();

  const signInSchema = z.object({
    username: z.string().min(1, t('Username required')),
    password: z.string().min(1, t('Password required')),
  });

  type SignInFormData = z.infer<typeof signInSchema>;

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  // Redirect authenticated users
  useEffect(() => {
    if (auth.isAuthenticated && auth.user) {
      const role = auth.user.role.toLowerCase();
      let redirectPath: string;

      switch (role) {
        case 'admin':
          redirectPath = '/account/admin';
          break;
        case 'vendor':
          redirectPath = '/account/vendor';
          break;
        case 'affiliate':
          redirectPath = '/account/affiliate/dashboard';
          break;
        case 'customer':
          redirectPath = '/account/customer';
          break;
        default:
          redirectPath = '/account/customer';
      }

      console.log('Client-side redirect to:', redirectPath);
      router.push(redirectPath);
    }
  }, [auth.isAuthenticated, auth.user, router]);

  const handleInputChange = (field: 'username' | 'password') => (event: React.ChangeEvent<HTMLInputElement>) => {
    form.setValue(field, event.currentTarget.value);
  };

  const onSubmit = (values: SignInFormData) => {
    const formData = new FormData();
    formData.append('username', values.username);
    formData.append('password', values.password);
    if (nextPath) {
      formData.append('callbackUrl', nextPath);
    }

    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username" className="text-foreground">{t('Username or Email')}</Label>
          <Input
            id="username"
            type="text"
            placeholder={t('Username placeholder')}
            {...form.register('username')}
            onChange={handleInputChange('username')}
            disabled={isPending}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.username && (
            <p className="text-sm text-destructive">{form.formState.errors.username.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-foreground">{t('Password')}</Label>
          <Input
            id="password"
            type="password"
            placeholder={t('Password placeholder')}
            {...form.register('password')}
            onChange={handleInputChange('password')}
            disabled={isPending}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.password && (
            <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <Link
            href="/forgot-password"
            className="text-sm text-primary hover:text-primary/80 underline-offset-4 hover:underline"
          >
            {t('Forgot password?')}
          </Link>
          <Button type="submit" disabled={isPending} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {isPending ? t('Signing in') : t('Sign In')}
          </Button>
        </div>
      </form>
    </div>
  );
}
