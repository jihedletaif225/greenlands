
// src/components/auth/LoginForm.tsx
'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
// useRouter is not needed here as context handles redirection
import { useForm } from '@mantine/form';
import {
    TextInput,
    PasswordInput,
    Button,
    Alert,
    Group,
    Anchor,
    LoadingOverlay,
    Box,
    Text 
} from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import Link from 'next/link';

export default function LoginForm() {
    const auth = useAuth();
    const [isLoading, setIsLoading] = useState(false); // Local loading state

    const form = useForm({
        initialValues: {
            username: '',
            password: '',
        },
        validate: {
            // Added string type annotation for value
            username: (value: string) => (value.trim().length > 0 ? null : 'Username or Email is required'),
            password: (value: string) => (value.length > 0 ? null : 'Password is required'),
        },
    });

    // Clear auth error when user starts typing again
    const handleInputChange = (field: 'username' | 'password') => (event: React.ChangeEvent<HTMLInputElement>) => {
        form.setFieldValue(field, event.currentTarget.value);
        if (auth.error) {
            auth.clearAuthError();
        }
    };

    const handleSubmit = async (values: typeof form.values) => {
        setIsLoading(true);
        // Clear any previous auth error *before* attempting login
        if (auth.error) {
            auth.clearAuthError();
        }

        const success = await auth.login(values.username, values.password);

        setIsLoading(false);

        // No explicit navigation here! AuthContext handles redirection on success.
        if (!success) {
            // Error is already set in AuthContext, it will be displayed by the Alert below.
            // Optionally, reset password field on failure for security
            form.setFieldValue('password', '');
        }
    };

    return (
        <Box pos="relative">
            {/* Loading overlay for the form submission process */}
            <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />

            {/* Display error from AuthContext */}
            {auth.error && (
                <Alert
                    icon={<IconAlertCircle size="1rem" />}
                    title="Login Failed"
                    color="red"
                    withCloseButton
                    onClose={auth.clearAuthError} // Allow manual closing
                    mb="md"
                >
                    {auth.error}
                </Alert>
            )}

            <form onSubmit={form.onSubmit(handleSubmit)}>
                <TextInput
                    required
                    label="Username or Email"
                    placeholder="your@email.com or username"
                    {...form.getInputProps('username')}
                    onChange={handleInputChange('username')} // Clear error on change
                    disabled={isLoading}
                />
                <PasswordInput
                    required
                    label="Password"
                    placeholder="Your password"
                    mt="md"
                    {...form.getInputProps('password')}
                    onChange={handleInputChange('password')} // Clear error on change
                    disabled={isLoading}
                />
                <Group justify="space-between" mt="lg">
                    <Anchor component={Link} href="/forgot-password" size="sm">
                        Forgot password?
                    </Anchor>
                    <Button type="submit" loading={isLoading}>
                        Login
                    </Button>
                </Group>
                 <Group justify="center" mt="xl">
                     {/* This Text component will now work correctly */}
                     <Text size="sm">Don't have an account?</Text>
                     <Anchor component={Link} href="/register" size="sm" fw={500}>
                        Register
                    </Anchor>
                 </Group>
            </form>
        </Box>
    );
}
