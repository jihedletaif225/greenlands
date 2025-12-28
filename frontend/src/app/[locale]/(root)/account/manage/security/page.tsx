'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { useUser } from '@/components/providers/client-user-provider'

const PAGE_TITLE = 'Security Settings'

export default function SecurityPage() {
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
        {/* Email Section */}
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Email</h3>
            <p>{user.email}</p>
            <p className='text-sm text-muted-foreground'>
              Email changes will be implemented in the next version
            </p>
          </div>
          <div>
            <Button
              disabled
              className='rounded-full w-32'
              variant='outline'
            >
              Edit
            </Button>
          </div>
        </CardContent>
        
        <Separator />
        
        {/* Password Section */}
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Password</h3>
            <p>************</p>
            <p className='text-sm text-muted-foreground'>
              Password changes will be implemented in the next version
            </p>
          </div>
          <div>
            <Button
              disabled
              className='rounded-full w-32'
              variant='outline'
            >
              Edit
            </Button>
          </div>
        </CardContent>
        
        <Separator />
        
        {/* Two-Factor Authentication Section */}
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Two-Factor Authentication</h3>
            <p className='text-muted-foreground'>Not enabled</p>
            <p className='text-sm text-muted-foreground'>
              Add an extra layer of security to your account
            </p>
          </div>
          <div>
            <Button
              disabled
              className='rounded-full w-32'
              variant='outline'
            >
              Enable
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}