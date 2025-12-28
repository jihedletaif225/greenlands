'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function CustomerManageNameRedirect() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to the new shared profile route
    router.replace('/account/manage/profile')
  }, [router])

  return (
    <div className='mb-24'>
      <div className='flex items-center justify-center min-h-64'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4'></div>
          <p className='text-foreground'>Redirecting...</p>
        </div>
      </div>
    </div>
  )
}
