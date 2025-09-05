'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'
import { getUserProfile } from '@/lib/actions/user.actions'
import { User } from '@/types'

const PAGE_TITLE = 'Login & Security'

export default function ProfilePage() {
  const { user, isLoading } = useAuth()
  const [userData, setUserData] = useState<User | null>(null)
  const [isLoadingData, setIsLoadingData] = useState(true)

  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        try {
          const result = await getUserProfile()
          if (result.success) {
            setUserData(result.data)
          }
        } catch (error) {
          console.error('Failed to fetch user data:', error)
        } finally {
          setIsLoadingData(false)
        }
      } else {
        setIsLoadingData(false)
      }
    }

    if (!isLoading) {
      fetchUserData()
    }
  }, [user, isLoading])

  if (isLoading || isLoadingData) {
    return (
      <div className='mb-24'>
        <div className='flex items-center justify-center min-h-64'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4'></div>
            <p className='text-foreground'>Loading profile...</p>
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
            <p className='text-foreground'>Please sign in to view your profile.</p>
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
        <span>{PAGE_TITLE}</span>
      </div>
      <h1 className='h1-bold py-4'>{PAGE_TITLE}</h1>
      <Card className='max-w-2xl '>
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Name</h3>
            <p>{userData?.name || user.name || user.username || 'Not set'}</p>
          </div>
          <div>
            <Link href='/account/customer/manage/name'>
              <Button className='rounded-full w-32' variant='outline'>
                Edit
              </Button>
            </Link>
          </div>
        </CardContent>
        <Separator />
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Email</h3>
            <p>{userData?.email || user.email}</p>
            <p className='text-sm text-muted-foreground'>Email updates coming soon</p>
          </div>
          <div>
            <Link href='#'>
              <Button
                disabled
                className='rounded-full w-32'
                variant='outline'
              >
                Edit
              </Button>
            </Link>
          </div>
        </CardContent>
        <Separator />
        <CardContent className='p-4 flex justify-between flex-wrap'>
          <div>
            <h3 className='font-bold'>Password</h3>
            <p>************</p>
            <p className='text-sm text-muted-foreground'>Password updates coming soon</p>
          </div>
          <div>
            <Link href='#'>
              <Button
                disabled
                className='rounded-full w-32'
                variant='outline'
              >
                Edit
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
