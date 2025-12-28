'use client'

import React from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { User, Shield, MapPin, CreditCard } from 'lucide-react'
import { useUser } from '@/components/providers/client-user-provider'

const PAGE_TITLE = 'Login & Security'

export default function AccountManagePage() {
  const { user, isLoading } = useUser()

  if (isLoading) {
    return (
      <div className='mb-24'>
        <div className='flex items-center justify-center min-h-64'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4'></div>
            <p className='text-foreground'>Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className='mb-24'>
        <div className='flex items-center justify-center min-h-64'>
          <div className='text-center'>
            <p className='text-foreground'>Please sign in to view this page.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='mb-24'>
      <div className='flex gap-2 mb-4'>
        <Link href='/account'>Your Account</Link>
        <span>›</span>
        <span>{PAGE_TITLE}</span>
      </div>
      
      <h1 className='h1-bold py-4'>{PAGE_TITLE}</h1>

      <div className='grid md:grid-cols-2 gap-4 max-w-4xl'>
        {/* Profile Information */}
        <Card>
          <Link href='/account/manage/profile'>
            <CardContent className='flex items-start gap-4 p-6'>
              <div>
                <User className='w-12 h-12' />
              </div>
              <div>
                <h2 className='text-xl font-bold'>Profile Information</h2>
                <p className='text-muted-foreground'>
                  Manage your name and personal details
                </p>
                <p className='text-sm text-gray-600 mt-2'>
                  Current name: {user.name || user.username}
                </p>
              </div>
            </CardContent>
          </Link>
        </Card>

        {/* Security Settings */}
        <Card>
          <Link href='/account/manage/security'>
            <CardContent className='flex items-start gap-4 p-6'>
              <div>
                <Shield className='w-12 h-12' />
              </div>
              <div>
                <h2 className='text-xl font-bold'>Security Settings</h2>
                <p className='text-muted-foreground'>
                  Manage password, email and security options
                </p>
                <p className='text-sm text-gray-600 mt-2'>
                  Email: {user.email}
                </p>
              </div>
            </CardContent>
          </Link>
        </Card>

        {/* Address Management */}
        <Card>
          <Link href='/account/customer/addresses'>
            <CardContent className='flex items-start gap-4 p-6'>
              <div>
                <MapPin className='w-12 h-12' />
              </div>
              <div>
                <h2 className='text-xl font-bold'>Addresses</h2>
                <p className='text-muted-foreground'>
                  Edit, remove or set default address
                </p>
              </div>
            </CardContent>
          </Link>
        </Card>

        {/* Payment Methods (Future) */}
        <Card className='opacity-60'>
          <CardContent className='flex items-start gap-4 p-6'>
            <div>
              <CreditCard className='w-12 h-12' />
            </div>
            <div>
              <h2 className='text-xl font-bold'>Payment Methods</h2>
              <p className='text-muted-foreground'>
                Manage your payment options
              </p>
              <p className='text-sm text-gray-500 mt-2'>
                Coming soon
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}