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
          <span 
            className='nav-line-1 nav-progressive-content'
            style={{
              WebkitTextSizeAdjust: '100%',
              cursor: 'pointer',
              WebkitBoxSizing: 'border-box',
              clear: 'both',
              whiteSpace: 'nowrap',
              fontFamily: 'inherit',
              fontSize: '12px',
              lineHeight: '14px',
              height: '14px',
              fontWeight: '400',
              color: '#fff',
              display: 'flex',
              position: 'static',
              float: 'none',
              WebkitBoxAlign: 'center',
              alignItems: 'center',
              padding: '0',
              margin: '0',
            }}
          >
            Hello, {user ? user.username : 'sign in'}
          </span>
          <span className='font-bold'>Account & Orders</span>
        </div>
        <ChevronDownIcon />
      </div>

      {/* Account Flyout */}
      <div 
        className='accountFlyout'
        style={{
          position: 'absolute',
          top: '100%',
          right: '0',
          width: '240px',
          backgroundColor: '#ffffff',
          border: '1px solid #cccccc',
          borderRadius: '4px',
          boxShadow: '0 2px 5px rgba(0,0,0,0.15)',
          padding: '15px',
          color: '#111',
          zIndex: '110',
          opacity: isHovered ? '1' : '0',
          visibility: isHovered ? 'visible' : 'hidden',
          transform: isHovered ? 'translateY(0)' : 'translateY(-5px)',
          transition: 'opacity 0.15s ease-out, visibility 0.15s ease-out, transform 0.15s ease-out',
        }}
      >
        {user ? (
          <div>
            <div className='flyoutSectionTitle' style={{ fontSize: '16px', fontWeight: '700', marginBottom: '5px' }}>
              {user.username}
            </div>
            <div className='flyoutLinkList' style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <Link href='/account' className='flyoutLink' style={{ fontSize: '13px', color: '#111', textDecoration: 'none', background: 'none', border: 'none', padding: '0', textAlign: 'left', cursor: 'pointer' }}>
                Your account
              </Link>
              <Link href='/account/customer/orders' className='flyoutLink' style={{ fontSize: '13px', color: '#111', textDecoration: 'none', background: 'none', border: 'none', padding: '0', textAlign: 'left', cursor: 'pointer' }}>
                Your orders
              </Link>
              {user.role === 'ADMIN' && (
                <Link href='/admin/overview' className='flyoutLink' style={{ fontSize: '13px', color: '#111', textDecoration: 'none', background: 'none', border: 'none', padding: '0', textAlign: 'left', cursor: 'pointer' }}>
                  Admin
                </Link>
              )}
            </div>
            <div className='flyoutDivider' style={{ borderTop: '1px solid #e7e7e7', margin: '10px 0' }}></div>
            <button
              onClick={handleSignOut}
              className='flyoutLogoutButton'
              style={{ fontSize: '13px', color: '#111', textDecoration: 'none', background: 'none', border: 'none', padding: '0', textAlign: 'left', cursor: 'pointer' }}
            >
              Sign out
            </button>
          </div>
        ) : (
          <div>
            <Link
              href='/sign-in'
              className='flyoutSignInButton'
              style={{ display: 'block', width: '100%', padding: '8px 0', backgroundColor: 'hsl(var(--primary))', border: '1px solid hsl(var(--primary))', borderRadius: '3px', color: 'hsl(var(--primary-foreground))', textAlign: 'center', cursor: 'pointer', textDecoration: 'none', marginBottom: '10px' }}
            >
              Sign in
            </Link>
            <div className='flyoutNewCustomer' style={{ fontSize: '11px', textAlign: 'center', color: '#555' }}>
              New Customer?{' '}
              <Link href='/sign-up' style={{ color: '#0066c0', textDecoration: 'none' }}>
                Sign up
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
