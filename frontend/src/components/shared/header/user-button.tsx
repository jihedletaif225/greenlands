'use client'

import { ChevronDownIcon } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { getDirection } from '@/i18n-config'
import { useLocale } from 'next-intl'

export default function UserButton() {
  const { user, logout, isLoading } = useAuth()
  const [isHovered, setIsHovered] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  // Prevent hydration mismatch by only showing user state after mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleSignOut = () => {
    logout()
  }
  
  const t =  useTranslations()
  const locale = useLocale()
  
  // Show loading state during initial render to prevent hydration mismatch
  if (!isMounted || isLoading) {
    return (
      <div className='header-button flex items-center'>
        <div className='flex flex-col text-xs text-left'>
          <span className='whitespace-nowrap text-xs leading-tight'>
            {t('Header.Hello')},{' '}{t('Header.sign in')}
          </span>
          <span className='font-bold'>{t('Header.Account & Orders')}</span>
        </div>
        <ChevronDownIcon />
      </div>
    )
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
            {t('Header.Hello')},{' '}{user ? user.username : t('Header.sign in')}
          </span>
          <span className='font-bold'>{t('Header.Account & Orders')}</span>
        </div>
        <ChevronDownIcon />
      </div>
      {/* Account Flyout */}
      <div dir={getDirection(locale) === 'rtl' ? 'rtl' : 'ltr'}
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
               {t('Header.Your account')}
              </Link>
              <Link href='/account/customer/orders' className='text-sm hover:underline'>
                {t('Header.Your orders')}
              </Link>
              {user.role === 'ADMIN' && (
                <Link href='/admin/overview' className='text-sm hover:underline'>
                  {t('Header.Admin')}
                </Link>
              )}
            </div>
            <div className='border-t my-2.5'></div>
            <button
              onClick={handleSignOut}
               className='text-sm hover:underline text-start w-full'
            >
              {t('Header.Sign out')}
            </button>
          </div>
        ) : (
          <div>
            <Link
              href='/sign-in'
              className='block w-full py-2 text-center bg-primary text-primary-foreground rounded border border-primary no-underline mb-2.5'
            >
              {t('Header.Sign in')}
            </Link>
            <div className='text-xs text-center text-muted-foreground'>
              {t('Header.New Customer')}{' '}
              <Link href='/sign-up' className='text-primary no-underline'>
                {t('Header.Sign up')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
