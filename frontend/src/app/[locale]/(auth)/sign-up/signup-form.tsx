'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import api from '@/utils/axios';
import { isAxiosError } from 'axios';
import { API_ENDPOINTS } from '@/lib/constants';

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
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string().email('Valid email is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine((password) => validatePassword(password).isValid, {
      message: 'Password must contain uppercase, lowercase, and number'
    }),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  role: z.string().min(1, 'Role is required'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignUpFormData = z.infer<typeof signUpSchema>;

export default function SignUpForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
      let errorMessage = "Registration failed. Please try again.";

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
          errorMessage = "Could not connect to the server. Please check your connection.";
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
          <CheckCircle className="h-12 w-12 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-foreground">Registration Successful!</h3>
        <p className="text-muted-foreground">
          Please check your email inbox (and spam folder) for a verification <strong className="font-medium">link</strong> to activate your account.
        </p>
        <p className="text-sm text-muted-foreground">
          Click the link in the email to complete the process.
        </p>
        <Link href="/sign-in" className="inline-block mt-4 font-medium text-primary hover:text-primary/80">
          Go to Login (after verifying)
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
          <Label htmlFor="username" className="text-foreground">Username</Label>
          <Input
            id="username"
            type="text"
            placeholder="Enter your username"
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
          <Label htmlFor="email" className="text-foreground">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="your@email.com"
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
          <Label htmlFor="password" className="text-foreground">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Create a password"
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
          <Label htmlFor="confirmPassword" className="text-foreground">Confirm Password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="Confirm your password"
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
          <Label htmlFor="role" className="text-foreground">Register As</Label>
          <Select
            value={form.watch('role')}
            onValueChange={(value) => {
              form.setValue('role', value);
              if (error) setError(null);
            }}
            disabled={isLoading}
          >
            <SelectTrigger className="bg-background border-border text-foreground">
              <SelectValue placeholder="Choose your role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CUSTOMER">Customer</SelectItem>
              <SelectItem value="VENDOR">Vendor</SelectItem>
              {/* <SelectItem value="AFFILIATE">Affiliate</SelectItem> */}
            </SelectContent>
          </Select>
          {form.formState.errors.role && (
            <p className="text-sm text-destructive">{form.formState.errors.role.message}</p>
          )}
        </div>
        {/* Legal Text Section - Replaces the checkbox */}
          <div className="a-row a-spacing-top-medium a-size-small pt-2 text-xs text-muted-foreground">
            By creating an account, you agree to Greenland&apos;s{' '}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
              Conditions of Use & Sale
            </a>
            . Please see our{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
              Privacy Notice
            </a>
            , our{' '}
            <a href="/cookies" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
              Cookies Notice
            </a>{' '}
            and our{' '}
            <a href="/ads" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
              Interest-Based Ads Notice
            </a>
            .
          </div>

        <Button 
          type="submit" 
          disabled={isLoading} 
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </Button>
      </form>
    </div>
  );
} 