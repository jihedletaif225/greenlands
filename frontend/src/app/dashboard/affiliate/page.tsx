
'use client';

import RoleProtected from '@/components/auth/RoleProtected';

export default function AffiliateDashboard() {
  return (
    <RoleProtected allowedRoles={['AFFILIATE']}>
      <div className="p-8">
        <h1 className="text-3xl font-bold">Affiliate Dashboard</h1>
        <p>Welcome, Affiliate!</p>
        {/* Affiliate-specific content here */}
      </div>
    </RoleProtected>
  );
}
