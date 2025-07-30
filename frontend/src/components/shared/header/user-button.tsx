'use client'

import { ChevronDownIcon } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useState } from 'react'

export default function UserButton() {
  const { user, logout } = useAuth()
  const [isHovered, setIsHovered] = useState(false)

  const handleSignOut = () => {
    logout()
  }

  return (
    <div 
      className='relative'
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className='header-button flex items-center'>
        <div className='flex flex-col text-xs text-left'>
          <span className='whitespace-nowrap text-xs leading-tight'>
            Hello, {user ? user.username : 'sign in'}
          </span>
          <span className='font-bold'>Account & Orders</span>
        </div>
        <ChevronDownIcon />
      </div>
      {/* Account Flyout */}
      <div
        className={`
          absolute top-full right-0 w-[240px] bg-background text-foreground
          border rounded-md shadow-lg p-4 z-[110]
          transition-all duration-150 ease-out
          ${isHovered ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-1'}
        `}
      >
        {user ? (
          <div>
            <div className='text-base font-bold mb-1'>
              {user.username}
            </div>
            <div className='flex flex-col gap-1'>
              <Link href='/account' className='text-sm hover:underline'>
                Your account
              </Link>
              <Link href='/account/customer/orders' className='text-sm hover:underline'>
                Your orders
              </Link>
              {user.role === 'ADMIN' && (
                <Link href='/admin/overview' className='text-sm hover:underline'>
                  Admin
                </Link>
              )}
            </div>
            <div className='border-t my-2.5'></div>
            <button
              onClick={handleSignOut}
              className='text-sm hover:underline text-left w-full'
            >
              Sign out
            </button>
          </div>
        ) : (
          <div>
            <Link
              href='/sign-in'
              className='block w-full py-2 text-center bg-primary text-primary-foreground rounded border border-primary no-underline mb-2.5'
            >
              Sign in
            </Link>
            <div className='text-xs text-center text-muted-foreground'>
              New Customer?{' '}
              <Link href='/sign-up' className='text-primary no-underline'>
                Sign up
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
