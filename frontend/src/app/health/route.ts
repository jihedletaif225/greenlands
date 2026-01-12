// Enhanced health check endpoint for Blue-Green deployment
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Comprehensive health checks for Blue-Green deployment
    const startTime = Date.now()
    
    // Check environment readiness
    const environment = process.env.NEXT_PUBLIC_ENVIRONMENT || 'unknown'
    const buildVersion = process.env.BUILD_VERSION || process.env.npm_package_version || '1.0.0'
    
    // Basic service checks
    const memoryUsage = process.memoryUsage()
    const uptime = process.uptime()
    
    // API connectivity check (if backend URL is configured)
    let backendStatus = 'unknown'
    const backendUrl = process.env.NEXT_PUBLIC_API_URL
    
    if (backendUrl) {
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000) // 5s timeout
        
        const response = await fetch(`${backendUrl}/health/`, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'User-Agent': 'Frontend-HealthCheck/1.0'
          }
        })
        
        clearTimeout(timeoutId)
        backendStatus = response.ok ? 'healthy' : 'unhealthy'
      } catch (error) {
        backendStatus = 'unreachable'
      }
    }
    
    const responseTime = Date.now() - startTime
    
    const healthData = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'frontend',
      environment,
      version: buildVersion,
      uptime: Math.floor(uptime),
      responseTime,
      memory: {
        used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024) // MB
      },
      backend: {
        status: backendStatus,
        url: backendUrl || 'not-configured'
      },
      checks: {
        server: 'ok',
        memory: memoryUsage.heapUsed < 500 * 1024 * 1024 ? 'ok' : 'warning', // 500MB threshold
        backend: backendStatus === 'healthy' ? 'ok' : backendStatus
      }
    }

    // Determine overall health status
    const isHealthy = healthData.checks.server === 'ok' && 
                     healthData.checks.memory !== 'critical' &&
                     (backendStatus === 'healthy' || backendStatus === 'unknown')

    return NextResponse.json(healthData, { 
      status: isHealthy ? 200 : 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Health-Check': 'blue-green-deployment'
      }
    })
  } catch (error) {
    return NextResponse.json(
      { 
        status: 'unhealthy', 
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
        service: 'frontend',
        environment: process.env.NEXT_PUBLIC_ENVIRONMENT || 'unknown'
      }, 
      { status: 503 }
    )
  }
}