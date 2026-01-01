import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const publicPages = [
  '/',
  '/search',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password/(.*)',
  '/verify-email/(.*)',
  '/help',
  '/cart',
  '/cart/(.*)',
  '/product/(.*)',
  '/products/(.*)',
  '/page/(.*)',
]

const intlMiddleware = createMiddleware(routing)

export async function middleware(request: NextRequest) {
  const publicPathnameRegex = RegExp(
    `^(/(${routing.locales.join('|')}))?(${publicPages
      .flatMap((p) => (p === '/' ? ['', '/'] : p))
      .join('|')})/?$`,
    'i'
  )
  const isPublicPage = publicPathnameRegex.test(request.nextUrl.pathname)

  if (isPublicPage) {
    return intlMiddleware(request)
  } else {
    // Check if user has access token
    const accessToken = request.cookies.get('access_token')?.value

    if (!accessToken) {
      // No token, redirect to sign-in
      const pathWithoutLocale = request.nextUrl.pathname.replace(/^\/[a-z]{2}(\/|$)/, '/')
      const newUrl = new URL(
        `/sign-in?callbackUrl=${encodeURIComponent(pathWithoutLocale || '/')}`,
        request.nextUrl.origin
      )
      return NextResponse.redirect(newUrl)
    } else {
      // Has token, allow access
      return intlMiddleware(request)
    }
  }
}

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'], // all pages except API, _next, files
}