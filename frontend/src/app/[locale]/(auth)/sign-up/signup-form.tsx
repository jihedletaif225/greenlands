'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { clientApi as api } from '@/lib/api/client';
import { isAxiosError } from 'axios';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { useTranslations } from 'next-intl';

export default function SignUpForm() {
  const t = useTranslations('Auth');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  // Password validation function
  const validatePassword = (password: string) => {
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasMinLength = password.length >= 8;

    return {
      isValid: hasUppercase && hasLowercase && hasNumber && hasMinLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasMinLength
    };
  };

  const signUpSchema = z.object({
    username: z.string()
      .min(3, t('Username min length'))
      .max(30, t('Username max length'))
      .regex(/^[a-zA-Z0-9_]+$/, t('Username invalid')),
    email: z.string().email(t('Email invalid')),
    password: z.string()
      .min(8, t('Password min length'))
      .refine((password) => validatePassword(password).isValid, {
        message: t('Password requirements')
      }),
    confirmPassword: z.string().min(1, t('Confirm password required')),
    role: z.string().min(1, t('Role required')),
  }).refine((data) => data.password === data.confirmPassword, {
    message: t('Passwords dont match'),
    path: ["confirmPassword"],
  });

  type SignUpFormData = z.infer<typeof signUpSchema>;

  const form = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'CUSTOMER',
    },
  });

  const handleInputChange = (field: keyof SignUpFormData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    form.setValue(field, value);

    if (error) {
      setError(null);
    }
  };

  const onSubmit = async (values: SignUpFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      await api.post(API_ENDPOINTS.AUTH.REGISTER, {
        username: values.username,
        email: values.email,
        password: values.password,
        role: values.role,
      });

      setRegistrationSuccess(true);
      setError(null);
    } catch (err: unknown) {
      console.error("Registration failed:", err);
      let errorMessage = t('Registration failed');

      if (isAxiosError(err)) {
        const responseData = err.response?.data;

        if (responseData) {
          const fieldErrors = Object.entries(responseData)
            .filter(([key, value]) => key !== 'detail' && key !== 'message' && Array.isArray(value) && value.length > 0)
            .map(([key, value]) =>
              `${key.charAt(0).toUpperCase() + key.slice(1)}: ${Array.isArray(value) ? value.join(', ') : value}`);

          if (fieldErrors.length > 0) {
            errorMessage = fieldErrors.join('; ');
          } else if (responseData.detail) {
            errorMessage = responseData.detail;
          } else if (responseData.message) {
            errorMessage = responseData.message;
          } else if (typeof responseData === 'string') {
            errorMessage = responseData;
          }
        } else if (err.request) {
          errorMessage = t('Connection error');
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      setRegistrationSuccess(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (registrationSuccess) {
    return (
      <div className="p-4 text-center space-y-4">
        <div className="flex justify-center">
          <CheckCircle className="h-12 w-12 text-brand-primary" />
        </div>
        <h3 className="text-xl font-semibold text-foreground">{t('Registration Successful!')}</h3>
        <p className="text-muted-foreground">
          {t('Check email for verification')}
        </p>
        <p className="text-sm text-muted-foreground">
          {t('Click verification link')}
        </p>
        <Link href="/sign-in" className="inline-block mt-4 font-medium text-primary hover:text-primary/80">
          {t('Go to Login')}
        </Link>
      </div>
    );
  }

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
          <Label htmlFor="username" className="text-foreground">{t('Username')}</Label>
          <Input
            id="username"
            type="text"
            placeholder={t('Username input placeholder')}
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
          <Label htmlFor="email" className="text-foreground">{t('Email')}</Label>
          <Input
            id="email"
            type="email"
            placeholder={t('Email placeholder')}
            {...form.register('email')}
            onChange={handleInputChange('email')}
            disabled={isLoading}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.email && (
            <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-foreground">{t('Password')}</Label>
          <Input
            id="password"
            type="password"
            placeholder={t('Create password placeholder')}
            {...form.register('password')}
            onChange={handleInputChange('password')}
            disabled={isLoading}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.password && (
            <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-foreground">{t('Confirm Password')}</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder={t('Confirm password placeholder')}
            {...form.register('confirmPassword')}
            onChange={handleInputChange('confirmPassword')}
            disabled={isLoading}
            className="bg-background border-border text-foreground"
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-sm text-destructive">{form.formState.errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="role" className="text-foreground">{t('Register As')}</Label>
          <Select
            value={form.watch('role')}
            onValueChange={(value) => {
              form.setValue('role', value);
              if (error) setError(null);
            }}
            disabled={isLoading}
          >
            <SelectTrigger className="bg-background border-border text-foreground">
              <SelectValue placeholder={t('Choose role placeholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CUSTOMER">{t('Customer')}</SelectItem>
              <SelectItem value="VENDOR">{t('Vendor')}</SelectItem>
            </SelectContent>
          </Select>
          {form.formState.errors.role && (
            <p className="text-sm text-destructive">{form.formState.errors.role.message}</p>
          )}
        </div>

        {/* Legal Text Section */}
        <div className="a-row a-spacing-top-medium a-size-small pt-2 text-xs text-muted-foreground">
          {t('Legal text')}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {isLoading ? t('Creating Account') : t('Create Account')}
        </Button>
      </form>
    </div>
  );
} 
