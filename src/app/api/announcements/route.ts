import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/jwt'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roleParam = searchParams.get('role')
    const schoolIdParam = searchParams.get('schoolId')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50)

    // Check optional authenticated user role from token
    let userRole = roleParam?.toUpperCase()
    let userSchoolId = schoolIdParam

    const token =
      request.cookies.get('auth-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')

    if (token) {
      const payload = verifyToken(token)
      if (payload) {
        if (!userRole) userRole = payload.role
        if (!userSchoolId) {
          if (payload.role === 'HEADMASTER') {
            const hm = await prisma.headmaster.findUnique({
              where: { userId: payload.userId },
              select: { schoolId: true },
            })
            if (hm) userSchoolId = hm.schoolId
          } else if (payload.role === 'TEACHER') {
            const assignment = await prisma.teacherAssignment.findFirst({
              where: {
                teacher: { userId: payload.userId },
                isCurrent: true,
              },
              select: { schoolId: true },
            })
            if (assignment) userSchoolId = assignment.schoolId
          }
        }
      }
    }

    // Build target filter:
    // ALL = Overall General (received by everyone)
    // HEADMASTER = Headmasters
    // TEACHER = Teachers
    // STUDENT = Students & Parents
    const targetRoles = ['ALL']
    if (userRole === 'TEACHER') {
      targetRoles.push('TEACHER', 'STUDENT')
    } else if (userRole === 'HEADMASTER') {
      targetRoles.push('HEADMASTER', 'TEACHER', 'STUDENT')
    } else if (userRole === 'STUDENT') {
      targetRoles.push('STUDENT')
    } else if (userRole === 'ADMIN') {
      targetRoles.push('TEACHER', 'HEADMASTER', 'STUDENT')
    } else {
      // General public or unauthenticated
      targetRoles.push('STUDENT')
    }

    // School filter: either no specific school (broadcast to all) or targeted to user's school
    const schoolFilter = userSchoolId
      ? [{ targetSchoolId: null }, { targetSchoolId: userSchoolId }]
      : [{ targetSchoolId: null }]

    const announcements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        targetRole: { in: targetRoles as any },
        OR: schoolFilter,
      },
      include: {
        school: {
          select: { id: true, name: true },
        },
      },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
      take: limit,
    })

    return NextResponse.json({ announcements })
  } catch (error: any) {
    console.error('Error fetching announcements:', error)
    return NextResponse.json(
      { error: 'Failed to fetch announcements' },
      { status: 500 }
    )
  }
}
