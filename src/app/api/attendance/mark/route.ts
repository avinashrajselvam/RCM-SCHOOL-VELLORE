import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const attendanceSchema = z.object({
  teacherId: z.string().cuid(),
  schoolId: z.string().cuid(),
  latitude: z.number(),
  longitude: z.number(),
  notes: z.string().optional(),
})

/** Haversine formula — returns distance in meters */
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000 // Earth radius in meters
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// POST /api/attendance/mark — Teacher marks attendance via GPS
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = attendanceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { teacherId, schoolId, latitude, longitude, notes } = parsed.data

    // Get school location & radius
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { latitude: true, longitude: true, attendanceRadius: true, name: true },
    })

    if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 })

    let distance: number | null = null
    let isWithinRadius: boolean | null = null

    if (school.latitude && school.longitude) {
      distance = haversineDistance(latitude, longitude, school.latitude, school.longitude)
      isWithinRadius = distance <= school.attendanceRadius
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Upsert attendance for today
    const attendance = await prisma.attendance.upsert({
      where: { teacherId_date: { teacherId, date: today } },
      create: {
        teacherId,
        schoolId,
        date: today,
        checkInTime: new Date(),
        status: isWithinRadius === false ? 'ABSENT' : 'PRESENT',
        latitude,
        longitude,
        distance: distance ?? undefined,
        isWithinRadius: isWithinRadius ?? undefined,
        notes,
      },
      update: {
        checkOutTime: new Date(),
        latitude,
        longitude,
        distance: distance ?? undefined,
        isWithinRadius: isWithinRadius ?? undefined,
        notes,
      },
    })

    return NextResponse.json({
      attendance,
      distance: distance ? Math.round(distance) : null,
      isWithinRadius,
      message: isWithinRadius === false
        ? `You are ${Math.round(distance!)}m away from school. Outside allowed radius of ${school.attendanceRadius}m.`
        : 'Attendance marked successfully!',
    })
  } catch (error) {
    console.error('Attendance error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET /api/attendance/mark — Fetch today's attendance summary
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const schoolId = searchParams.get('schoolId')
    const teacherId = searchParams.get('teacherId')
    const dateStr = searchParams.get('date')
    const all = searchParams.get('all') === 'true'
    const limit = parseInt(searchParams.get('limit') || '30')

    let where: any = {}
    if (all && teacherId) {
      where = { teacherId }
    } else {
      const date = dateStr ? new Date(dateStr) : new Date()
      date.setHours(0, 0, 0, 0)
      const tomorrow = new Date(date)
      tomorrow.setDate(tomorrow.getDate() + 1)

      where = { date: { gte: date, lt: tomorrow } }
      if (schoolId) where.schoolId = schoolId
      if (teacherId) where.teacherId = teacherId
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        teacher: { select: { id: true, name: true, employeeId: true, designation: true } },
        school: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
      take: all ? limit : undefined,
    })

    return NextResponse.json({ records, date: dateStr || new Date().toISOString() })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
