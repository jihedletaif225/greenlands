
// src/app/(auth)/login/page.tsx
import React from 'react';
import LoginForm from '@/components/auth/LoginForm'; // Adjust path

export const metadata = { // Add metadata here
  title: 'Login',
};

export default function LoginPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center">Login</h2>
        <LoginForm /> {/* Render the form component */}
      </div>
    </div>
  );
}