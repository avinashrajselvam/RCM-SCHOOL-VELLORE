import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const markSchema = z.object({
  teacherId: z.string(),
  date: z.string().optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'LEAVE']),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token)
    if (!payload || payload.role !== 'HEADMASTER') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const headmaster = await prisma.headmaster.findUnique({
      where: { userId: payload.userId },
      select: { id: true, schoolId: true, name: true },
    })

    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })

    const body = await request.json()
    const parsed = markSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { teacherId, status, notes } = parsed.data
    const targetDate = parsed.data.date ? new Date(parsed.data.date) : new Date()
    targetDate.setHours(0, 0, 0, 0)

    const attendance = await prisma.attendance.upsert({
      where: {
        teacherId_date: {
          teacherId,
          date: targetDate,
        },
      },
      create: {
        teacherId,
        schoolId: headmaster.schoolId,
        date: targetDate,
        status,
        notes: notes || `Marked by HM ${headmaster.name}`,
        checkInTime: status === 'PRESENT' || status === 'LATE' ? new Date() : undefined,
      },
      update: {
        status,
        notes: notes || `Updated by HM ${headmaster.name}`,
        ...(status === 'PRESENT' || status === 'LATE' ? { checkInTime: new Date() } : {}),
      },
    })

    return NextResponse.json({ success: true, attendance })
  } catch (error: any) {
    console.error('Headmaster attendance mark error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
