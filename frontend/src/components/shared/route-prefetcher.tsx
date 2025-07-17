'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface RoutePrefetcherProps {
  routes: string[]
}

export default function RoutePrefetcher({ routes }: RoutePrefetcherProps) {
  const router = useRouter()

  useEffect(() => {
    // Prefetch routes when component mounts
    routes.forEach(route => {
      router.prefetch(route)
    })
  }, [router, routes])

  return null // This component doesn't render anything
} 