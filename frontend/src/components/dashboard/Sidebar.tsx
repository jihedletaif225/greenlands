
// src/components/dashboard/Sidebar.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

// Icons
import {
  LuLayoutDashboard,
  LuPackage,
  LuLogOut,
  LuUsers,
  LuBadgePercent,
} from 'react-icons/lu';

const navLinks = [
  { href: '/dashboard', label: 'Overview', icon: LuLayoutDashboard },
  { href: '/dashboard/products', label: 'My Products', icon: LuPackage },
  // Add role-based links later dynamically
];

const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="w-64 min-h-screen bg-gray-800 text-gray-100 flex flex-col">
      <div className="p-5 border-b border-gray-700">
        <Link href="/dashboard" className="text-xl font-bold hover:text-white">
          Vendor Panel
        </Link>
        {user && (
          <p className="text-xs text-gray-400 mt-1 truncate">Welcome, {user.username}</p>
        )}
      </div>

      <nav className="flex-1 mt-4 px-2 space-y-1">
        {navLinks.map(
          (link) =>
            link && (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors ${
                  isActive(link.href)
                    ? 'bg-gray-700 text-white'
                    : 'hover:bg-gray-700 hover:text-white text-gray-300'
                }`}
              >
                <link.icon className="w-5 h-5" />
                <span>{link.label}</span>
              </Link>
            )
        )}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-md text-gray-300 hover:bg-red-600 hover:text-white transition"
        >
          <LuLogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
