import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { AttendanceStatus } from '@prisma/client'
import { z } from 'zod'

const manualAttendanceSchema = z.object({
  teacherId: z.string(),
  schoolId: z.string(),
  date: z.string(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'LEAVE']),
  checkInTime: z.string().optional(),
  checkOutTime: z.string().optional(),
  notes: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateStr = searchParams.get('date') || new Date().toISOString().split('T')[0]
    const schoolId = searchParams.get('schoolId')
    const blockId = searchParams.get('blockId')
    const status = searchParams.get('status')
    const search = searchParams.get('search') || ''

    const startDate = new Date(dateStr)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(startDate)
    endDate.setDate(endDate.getDate() + 1)

    // Fetch teachers matching school/block/search
    const teacherWhere: any = { isActive: true }
    if (search) {
      teacherWhere.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (schoolId || blockId) {
      teacherWhere.assignments = {
        some: {
          isCurrent: true,
          ...(schoolId ? { schoolId } : {}),
          ...(blockId ? { school: { blockId } } : {}),
        },
      }
    }

    const [teachers, attendances, schools] = await Promise.all([
      prisma.teacher.findMany({
        where: teacherWhere,
        select: {
          id: true,
          name: true,
          employeeId: true,
          designation: true,
          phone: true,
          assignments: {
            where: { isCurrent: true },
            select: {
              school: {
                select: { id: true, name: true, attendanceRadius: true, block: { select: { id: true, name: true } } },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.attendance.findMany({
        where: {
          date: { gte: startDate, lt: endDate },
          ...(schoolId ? { schoolId } : {}),
          ...(status ? { status: status as AttendanceStatus } : {}),
        },
        include: {
          teacher: { select: { id: true, name: true, employeeId: true, designation: true } },
          school: { select: { id: true, name: true, attendanceRadius: true } },
        },
      }),
      prisma.school.findMany({
        where: { isActive: true },
        select: { id: true, name: true, block: { select: { name: true } } },
        orderBy: { name: 'asc' },
      }),
    ])

    // Map attendances to teachers
    const attendanceMap = new Map(attendances.map((a) => [a.teacherId, a]))

    const combined = teachers.map((t) => {
      const currentSchool = t.assignments[0]?.school
      const record = attendanceMap.get(t.id)

      return {
        teacherId: t.id,
        teacherName: t.name,
        employeeId: t.employeeId,
        designation: t.designation || 'Teacher',
        phone: t.phone,
        schoolId: currentSchool?.id || record?.schoolId || '',
        schoolName: currentSchool?.name || record?.school?.name || 'Unassigned',
        blockName: currentSchool?.block?.name || '—',
        attendanceId: record?.id || null,
        status: record ? record.status : 'NOT_MARKED',
        checkInTime: record?.checkInTime ? new Date(record.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
        checkOutTime: record?.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
        distance: record?.distance ?? null,
        isWithinRadius: record?.isWithinRadius ?? null,
        latitude: record?.latitude ?? null,
        longitude: record?.longitude ?? null,
        notes: record?.notes ?? null,
      }
    })

    // Filter by status if requested
    const filteredRecords = status
      ? combined.filter((r) => r.status === status)
      : combined

    // Calculate summary statistics
    const stats = {
      totalStaff: combined.length,
      present: combined.filter((r) => r.status === 'PRESENT').length,
      absent: combined.filter((r) => r.status === 'ABSENT').length,
      late: combined.filter((r) => r.status === 'LATE').length,
      halfDay: combined.filter((r) => r.status === 'HALF_DAY').length,
      leave: combined.filter((r) => r.status === 'LEAVE').length,
      notMarked: combined.filter((r) => r.status === 'NOT_MARKED').length,
      gpsVerified: combined.filter((r) => r.isWithinRadius === true).length,
    }

    return NextResponse.json({
      records: filteredRecords,
      stats,
      schools,
      date: dateStr,
    })
  } catch (error: any) {
    console.error('Admin attendance fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = manualAttendanceSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { teacherId, schoolId, date, status, notes } = parsed.data
    const targetDate = new Date(date)
    targetDate.setHours(0, 0, 0, 0)

    const userId = request.headers.get('x-user-id')

    const attendance = await prisma.attendance.upsert({
      where: {
        teacherId_date: {
          teacherId,
          date: targetDate,
        },
      },
      create: {
        teacherId,
        schoolId,
        date: targetDate,
        status,
        notes: notes || 'Admin manual override',
        checkInTime: status === 'PRESENT' || status === 'LATE' ? new Date() : undefined,
      },
      update: {
        status,
        notes: notes || 'Admin manual override',
        ...(status === 'PRESENT' || status === 'LATE' ? { checkInTime: new Date() } : {}),
      },
    })

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'UPDATE',
        resourceType: 'Attendance',
        resourceId: attendance.id,
        description: `Admin updated attendance for teacher to ${status}`,
      },
    })

    return NextResponse.json({ success: true, attendance })
  } catch (error: any) {
    console.error('Admin attendance update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
