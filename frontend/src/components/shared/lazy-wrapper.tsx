'use client'

import { Suspense, lazy, ComponentType } from 'react'
import LoadingSpinner from '@/components/ui/loading-spinner'

interface LazyWrapperProps {
  component: ComponentType<any>
  fallback?: React.ReactNode
  loadingText?: string
}

export default function LazyWrapper({ 
  component: Component, 
  fallback,
  loadingText = 'Loading...'
}: LazyWrapperProps) {
  const LazyComponent = lazy(() => Promise.resolve({ default: Component }))

  return (
    <Suspense fallback={fallback || <LoadingSpinner text={loadingText} />}>
      <LazyComponent />
    </Suspense>
  )
} 