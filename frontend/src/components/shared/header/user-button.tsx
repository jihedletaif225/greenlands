'use client'

import { ChevronDownIcon, UserIcon } from 'lucide-react'
import Link from 'next/link'
import { useUser } from '@/components/providers/client-user-provider'
import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'

interface UserButtonProps {
  onClose?: () => void
}

export default function UserButton({ onClose }: UserButtonProps) {
  const { user, signOut } = useUser()
  const [isHovered, setIsHovered] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const t = useTranslations()

  // Prevent hydration mismatch
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleLinkClick = () => {
    onClose?.()
  }

  const handleSignOut = () => {
    signOut()
    onClose?.()
  }

  if (!isMounted) {
    return (
      <div className='header-button flex h-10 items-center gap-1 px-2'>
        <UserIcon className='h-6 w-6' />
        <div className='flex flex-col text-xs leading-none'>
          <span className='text-xs leading-none'>{t('Header.Hello')}</span>
          <span className='font-bold text-sm leading-none'>{t('Header.Account')}</span>
        </div>
        <ChevronDownIcon className='h-4 w-4' />
      </div>
    )
  }

  return (
    <div
      className='relative'
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className='header-button flex h-10 items-center gap-1 px-2'>
        <UserIcon className='h-6 w-6' />
        <div className='flex max-w-[110px] flex-col text-xs leading-none'>
          <span className='truncate text-xs leading-none'>
            {t('Header.Hello')}, {user ? user.username : t('Header.sign in')}
          </span>
          <span className='font-bold text-sm leading-none'>{t('Header.Account')}</span>
        </div>
        <ChevronDownIcon className='h-4 w-4' />
      </div>

      {/* Dropdown Menu */}
      <div
        className={`
          absolute top-full right-0 w-64 bg-greenland-background text-greenland-text-primary border border-greenland-border-light rounded-md shadow-greenland z-50
          transition-all duration-200 ease-out
          ${isHovered ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-1'}
        `}
      >
        {user ? (
          <div className='p-4'>
            <div className='text-base font-bold mb-3 text-greenland-text-primary'>
              {user.username}
            </div>
            <div className='space-y-2'>
              <Link href='/account' className='block text-sm text-greenland-text-primary hover:text-greenland-link-hover' onClick={handleLinkClick}>
                {t('Header.Your account')}
              </Link>
              <Link href='/account/customer/orders' className='block text-sm text-greenland-text-primary hover:text-greenland-link-hover' onClick={handleLinkClick}>
                {t('Header.Your orders')}
              </Link>
              {user.role === 'ADMIN' && (
                <Link href='/account/admin' className='block text-sm text-greenland-text-primary hover:text-greenland-link-hover' onClick={handleLinkClick}>
                  {t('Header.Admin')}
                </Link>
              )}
            </div>
            <div className='border-t border-greenland-border-light my-3'></div>
            <button
              onClick={handleSignOut}
              className='text-sm text-greenland-text-primary hover:text-greenland-link-hover w-full text-left'
            >
              {t('Header.Sign out')}
            </button>
          </div>
        ) : (
          <div className='p-4'>
            <Link
              href='/sign-in'
              className='block w-full py-2 px-4 text-center bg-primary hover:bg-primary/90 text-primary-foreground rounded border border-primary font-medium mb-3 transition-colors'
              onClick={handleLinkClick}
            >
              {t('Header.Sign in')}
            </Link>
            <div className='text-xs text-center text-greenland-text-secondary'>
              {t('Header.New Customer')}{' '}
              <Link href='/sign-up' className='text-greenland-blue hover:text-greenland-link-hover' onClick={handleLinkClick}>
                {t('Header.Sign up')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
