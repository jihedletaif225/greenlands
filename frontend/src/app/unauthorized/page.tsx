
// src/app/unauthorized/page.tsx
'use client';

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4">
      <h1 className="text-3xl font-bold mb-4">Unauthorized Access</h1>
      <p className="text-lg mb-8">You do not have permission to view this page.</p>
      <a
        href="/dashboard"
        className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
      >
        Go Back to Dashboard
      </a>
    </div>
  );
}
