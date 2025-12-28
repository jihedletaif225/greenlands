'use client'

import React, { useEffect, useState } from 'react'
import { useUser } from '@/components/providers/client-user-provider'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle, Clock, XCircle } from 'lucide-react'
import Link from 'next/link'
import GlobalLoadingSpinner from '@/components/GlobalLoadingSpinner'

interface Props {
  children: React.ReactNode
  requireApproved?: boolean
}

export default function AffiliateProtected({ children, requireApproved = true }: Props) {
  const { user, isAuthenticated } = useUser()
  const router = useRouter()
  const [isClientMounted, setIsClientMounted] = useState(false)

  useEffect(() => {
    setIsClientMounted(true)
  }, [])

  useEffect(() => {
    if (!isClientMounted) return

    if (!isAuthenticated) {
      router.replace('/sign-in')
      return
    }
  }, [isClientMounted, isAuthenticated, router])

  if (!isClientMounted) {
    return <GlobalLoadingSpinner />
  }

  if (!isAuthenticated || !user) {
    return <GlobalLoadingSpinner />
  }

  const affiliateStatus = user.affiliate_status || 'NONE'

  // If approved access is required and user is not approved
  if (requireApproved && affiliateStatus !== 'APPROVED') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              {affiliateStatus === 'PENDING' && (
                <div className="p-3 rounded-full bg-yellow-100">
                  <Clock className="w-8 h-8 text-yellow-600" />
                </div>
              )}
              {affiliateStatus === 'REJECTED' && (
                <div className="p-3 rounded-full bg-red-100">
                  <XCircle className="w-8 h-8 text-red-600" />
                </div>
              )}
              {affiliateStatus === 'NONE' && (
                <div className="p-3 rounded-full bg-blue-100">
                  <AlertCircle className="w-8 h-8 text-blue-600" />
                </div>
              )}
            </div>
            <CardTitle>
              {affiliateStatus === 'PENDING' && 'Application Under Review'}
              {affiliateStatus === 'REJECTED' && 'Application Rejected'}
              {affiliateStatus === 'NONE' && 'Affiliate Access Required'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            {affiliateStatus === 'PENDING' && (
              <>
                <p className="text-gray-600">
                  Your affiliate application is being reviewed. You'll receive an email notification once it's processed.
                </p>
                <Button asChild variant="outline">
                  <Link href="/affiliate/status">Check Status</Link>
                </Button>
              </>
            )}
            {affiliateStatus === 'REJECTED' && (
              <>
                <p className="text-gray-600">
                  Your affiliate application was not approved. You can submit a new application.
                </p>
                <Button asChild>
                  <Link href="/affiliate/apply">Apply Again</Link>
                </Button>
              </>
            )}
            {affiliateStatus === 'NONE' && (
              <>
                <p className="text-gray-600">
                  You need to be an approved affiliate to access this page. Apply to join our affiliate program.
                </p>
                <Button asChild>
                  <Link href="/affiliate/apply">Become an Affiliate</Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}