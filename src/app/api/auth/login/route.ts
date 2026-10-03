import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { comparePassword } from '@/lib/password'
import { signToken } from '@/lib/jwt'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  totpCode: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { email, password, totpCode } = parsed.data

    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const isValid = await comparePassword(password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // TOTP check for Admin
    if (user.role === 'ADMIN' && user.twoFactorEnabled) {
      if (!totpCode) {
        return NextResponse.json({ error: '2FA code required', requires2FA: true }, { status: 200 })
      }
      const speakeasy = await import('speakeasy')
      const verified = speakeasy.default.totp.verify({
        secret: user.twoFactorSecret!,
        encoding: 'base32',
        token: totpCode,
        window: 2,
      })
      if (!verified) {
        return NextResponse.json({ error: 'Invalid 2FA code' }, { status: 401 })
      }
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role })

    // Store session (non-blocking)
    try {
      await prisma.session.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          ipAddress: request.headers.get('x-forwarded-for') || '',
          userAgent: request.headers.get('user-agent') || '',
        },
      })
    } catch (e) {
      console.warn('Session creation non-critical error:', e)
    }

    // Update last login (non-blocking)
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
    } catch (e) {
      console.warn('User lastLoginAt update non-critical error:', e)
    }

    // Audit log (non-blocking)
    try {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN',
          resourceType: 'User',
          resourceId: user.id,
          description: `User ${user.email} logged in`,
        },
      })
    } catch (e) {
      console.warn('AuditLog non-critical error:', e)
    }

    const response = NextResponse.json({
      success: true,
      token,
      user: { id: user.id, email: user.email, role: user.role },
    })

    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    })

    return response
  } catch (error: any) {
    console.error('Login error:', error)
    return NextResponse.json({ 
      error: error?.message || 'Internal server error',
      code: error?.code || 'AUTH_ERROR'
    }, { status: 500 })
  }
}
