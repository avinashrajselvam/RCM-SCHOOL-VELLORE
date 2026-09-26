import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/jwt'

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value

    if (token) {
      const payload = verifyToken(token)
      if (payload) {
        // Delete session
        await prisma.session.deleteMany({ where: { token } })

        // Audit log
        await prisma.auditLog.create({
          data: {
            userId: payload.userId,
            action: 'LOGOUT',
            resourceType: 'User',
            resourceId: payload.userId,
            description: `User ${payload.email} logged out`,
          },
        })
      }
    }

    const response = NextResponse.json({ success: true })
    response.cookies.delete('auth-token')
    return response
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
