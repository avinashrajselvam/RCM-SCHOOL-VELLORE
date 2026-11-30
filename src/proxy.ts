import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { Role } from '@prisma/client'

const PUBLIC_ROUTES = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/admin-login',
  '/api/announcements',
  '/login',
  '/admin/login',
  '/headmaster/login',
  '/teacher/login',
  '/unauthorized',
]

const ROLE_ROUTES: Record<string, Role[]> = {
  '/admin': [Role.ADMIN],
  '/api/admin': [Role.ADMIN],
  '/headmaster': [Role.HEADMASTER, Role.ADMIN],
  '/api/headmaster': [Role.HEADMASTER, Role.ADMIN],
  '/teacher': [Role.TEACHER, Role.ADMIN],
  '/api/teacher': [Role.TEACHER, Role.ADMIN],
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow static files and public assets
  if (/\.(svg|png|jpg|jpeg|gif|webp|ico|css|js)$/i.test(pathname)) {
    return NextResponse.next()
  }

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  // Get token from cookie or Authorization header
  const token =
    request.cookies.get('auth-token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const payload = verifyToken(token)
  if (!payload) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Check role-based access
  for (const [route, roles] of Object.entries(ROLE_ROUTES)) {
    if (pathname.startsWith(route)) {
      if (!roles.includes(payload.role)) {
        if (pathname.startsWith('/api/')) {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }
        return NextResponse.redirect(new URL('/unauthorized', request.url))
      }
    }
  }

  // Pass user info to headers
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-user-id', payload.userId)
  requestHeaders.set('x-user-email', payload.email)
  requestHeaders.set('x-user-role', payload.role)

  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
}
