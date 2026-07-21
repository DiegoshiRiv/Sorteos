import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

const PROTECTED_PREFIXES = ['/dashboard', '/onboarding']

export async function middleware(request: NextRequest) {
  const response = await updateSession(request)
  const { pathname } = request.nextUrl

  // Future subdomain support: gdl.dominio.com → rewrite to /gdl
  const host = (request.headers.get('host') ?? '').split(':')[0]
  const isLocal =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local')
  const subdomain = host.split('.')[0]
  const reserved = new Set(['www', 'localhost', 'sorteos', 'app', 'api', '127'])
  if (
    !isLocal &&
    host.includes('.') &&
    subdomain &&
    !reserved.has(subdomain) &&
    pathname === '/'
  ) {
    const url = request.nextUrl.clone()
    url.pathname = `/${subdomain}`
    return NextResponse.rewrite(url)
  }

  const needsAuth = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  if (needsAuth) {
    // Cookie presence check is soft; pages do hard auth redirect.
    const hasSession =
      request.cookies.getAll().some((c) => c.name.includes('auth-token') || c.name.includes('sb-'))
    if (!hasSession && pathname.startsWith('/dashboard')) {
      const url = request.nextUrl.clone()
      url.pathname = '/auth/login'
      url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
