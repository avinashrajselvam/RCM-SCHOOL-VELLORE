import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        twoFactorEnabled: true,
        lastLoginAt: true,
        headmaster: {
          select: {
            id: true,
            name: true,
            schoolId: true,
            school: { select: { id: true, name: true, latitude: true, longitude: true, attendanceRadius: true } },
          },
        },
        teacher: {
          select: {
            id: true,
            name: true,
            employeeId: true,
            designation: true,
            phone: true,
            assignments: {
              where: { isCurrent: true },
              select: {
                school: { select: { id: true, name: true, latitude: true, longitude: true, attendanceRadius: true } },
              },
            },
          },
        },
      },
    })

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'User not found or inactive' }, { status: 401 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Auth me error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
