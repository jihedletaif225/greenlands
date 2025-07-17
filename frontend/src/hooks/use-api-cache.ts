import { useState, useEffect, useRef } from 'react'

interface CacheItem<T> {
  data: T
  timestamp: number
  ttl: number
}

interface UseApiCacheOptions {
  ttl?: number // Time to live in milliseconds
  key?: string
}

export function useApiCache<T>(
  fetchFn: () => Promise<T>,
  options: UseApiCacheOptions = {}
) {
  const { ttl = 5 * 60 * 1000, key } = options // Default 5 minutes
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const cacheRef = useRef<Map<string, CacheItem<T>>>(new Map())

  const cacheKey = key || fetchFn.toString()

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Check cache first
        const cached = cacheRef.current.get(cacheKey)
        const now = Date.now()

        if (cached && (now - cached.timestamp) < cached.ttl) {
          setData(cached.data)
          setLoading(false)
          return
        }

        // Fetch fresh data
        const freshData = await fetchFn()
        
        // Cache the result
        cacheRef.current.set(cacheKey, {
          data: freshData,
          timestamp: now,
          ttl
        })

        setData(freshData)
      } catch (err) {
        setError(err as Error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [fetchFn, cacheKey, ttl])

  const invalidateCache = () => {
    cacheRef.current.delete(cacheKey)
  }

  return { data, loading, error, invalidateCache }
} 