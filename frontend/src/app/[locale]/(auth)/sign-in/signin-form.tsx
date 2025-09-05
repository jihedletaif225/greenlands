'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';

const signInSchema = z.object({
  username: z.string().min(1, 'Username or Email is required'),
  password: z.string().min(1, 'Password is required'),
});

type SignInFormData = z.infer<typeof signInSchema>;

interface SignInFormProps {
  nextPath?: string;
}

export default function SignInForm({ nextPath }: SignInFormProps) {
  const auth = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const handleInputChange = (field: 'username' | 'password') => (event: React.ChangeEvent<HTMLInputElement>) => {
    form.setValue(field, event.currentTarget.value);
    if (auth.error) {
      auth.clearAuthError();
    }
  };

  const onSubmit = async (values: SignInFormData) => {
    setIsLoading(true);
    if (auth.error) {
      auth.clearAuthError();
    }

    // Pass nextPath to login
    const success = await auth.login(values.username, values.password, nextPath);

    setIsLoading(false);

    if (!success) {
      form.setValue('password', '');
    }
  };

  return (
    <div className="space-y-6">
      {auth.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{auth.error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username" className="text-foreground">Username or Email</Label>
          <Input
            id="username"
            type="text"
            placeholder="your@email.com or username"
            {...form.register('username')}
            onChange={handleInputChange('username')}
            disabled={isLoading}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.username && (
            <p className="text-sm text-destructive">{form.formState.errors.username.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-foreground">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Your password"
            {...form.register('password')}
            onChange={handleInputChange('password')}
            disabled={isLoading}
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
            Forgot password?
          </Link>
          <Button type="submit" disabled={isLoading} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {isLoading ? 'Signing in...' : 'Sign In'}
          </Button>
        </div>
      </form>
    </div>
  );
}
