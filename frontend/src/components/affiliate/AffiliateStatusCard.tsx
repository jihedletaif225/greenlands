'use client'

import { AffiliateApplication, AffiliateStatus } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface Props {
  status: AffiliateStatus
  application: AffiliateApplication | null
}

const statusConfig = {
  PENDING: {
    icon: Clock,
    color: 'bg-yellow-100 text-yellow-800',
    title: 'Application Under Review',
    description: 'Your affiliate application is being reviewed by our team.'
  },
  APPROVED: {
    icon: CheckCircle,
    color: 'bg-green-100 text-green-800',
    title: 'Application Approved',
    description: 'Congratulations! Your affiliate application has been approved.'
  },
  REJECTED: {
    icon: XCircle,
    color: 'bg-red-100 text-red-800',
    title: 'Application Rejected',
    description: 'Unfortunately, your affiliate application was not approved.'
  }
}

export default function AffiliateStatusCard({ status, application }: Props) {
  const config = statusConfig[status as keyof typeof statusConfig]
  
  if (!config) return null

  const Icon = config.icon

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <div className={`p-3 rounded-full ${config.color}`}>
            <Icon className="w-8 h-8" />
          </div>
        </div>
        <CardTitle className="text-2xl">{config.title}</CardTitle>
        <p className="text-gray-600">{config.description}</p>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="flex justify-center">
          <Badge variant="secondary" className={config.color}>
            {status}
          </Badge>
        </div>

        {application && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Applied:</span>
                <p className="text-gray-600">
                  {new Date(application.applied_at).toLocaleDateString()}
                </p>
              </div>
              
              {application.reviewed_at && (
                <div>
                  <span className="font-medium text-gray-700">Reviewed:</span>
                  <p className="text-gray-600">
                    {new Date(application.reviewed_at).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            {application.rejection_reason && (
              <div className="p-4 bg-red-50 rounded-lg">
                <h4 className="font-medium text-red-800 mb-2">Rejection Reason:</h4>
                <p className="text-red-700 text-sm">{application.rejection_reason}</p>
              </div>
            )}

            {application.notes && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Additional Notes:</h4>
                <p className="text-blue-700 text-sm">{application.notes}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center space-x-4">
          {status === 'PENDING' && (
            <p className="text-sm text-gray-600 text-center">
              We typically review applications within 2-3 business days. 
              You'll receive an email notification once your application is processed.
            </p>
          )}
          
          {status === 'APPROVED' && (
            <Button asChild>
              <Link href="/account/affiliate/dashboard">
                Go to Affiliate Dashboard
              </Link>
            </Button>
          )}
          
          {status === 'REJECTED' && (
            <Button asChild variant="outline">
              <Link href="/affiliate/apply">
                Submit New Application
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}