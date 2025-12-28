'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { ProfileForm } from './profile-form'
import { useUser } from '@/components/providers/client-user-provider'
import { BRAND_CONFIG } from '@/lib/constants'

const PAGE_TITLE = 'Change Your Name'

export default function ProfilePage() {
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
      <div className='flex gap-2 '>
        <Link href='/account'>Your Account</Link>
        <span>›</span>
        <Link href='/account/manage'>Login & Security</Link>
        <span>›</span>
        <span>{PAGE_TITLE}</span>
      </div>
      <h1 className='h1-bold py-4'>{PAGE_TITLE}</h1>
      <Card className='max-w-2xl'>
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <p className='text-sm py-2'>
            If you want to change the name associated with your {BRAND_CONFIG.NAME}
            &apos;s account, you may do so below. Be sure to click the Save
            Changes button when you are done.
          </p>
          <ProfileForm />
        </CardContent>
      </Card>
    </div>
  )
}