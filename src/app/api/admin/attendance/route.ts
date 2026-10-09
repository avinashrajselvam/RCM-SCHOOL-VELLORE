import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { AttendanceStatus } from '@prisma/client'
import { z } from 'zod'
import { DEMO_BLOCKS, DEMO_SCHOOLS, DEMO_TEACHERS } from '@/lib/demo-data'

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

    try {
      // Fetch all blocks and schools for comprehensive breakdown
      const [allBlocks, allSchools, teachers, attendances] = await Promise.all([
        prisma.block.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
        }),
        prisma.school.findMany({
          where: { isActive: true },
          include: { block: { select: { id: true, name: true } } },
          orderBy: [{ block: { name: 'asc' } }, { name: 'asc' }],
        }),
        prisma.teacher.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            employeeId: true,
            designation: true,
            phone: true,
            photoUrl: true,
            assignments: {
              where: { isCurrent: true },
              select: {
                school: {
                  select: { id: true, name: true, attendanceRadius: true, blockId: true, block: { select: { id: true, name: true } } },
                },
              },
            },
          },
          orderBy: { name: 'asc' },
        }),
        prisma.attendance.findMany({
          where: {
            date: { gte: startDate, lt: endDate },
          },
          include: {
            teacher: { select: { id: true, name: true, employeeId: true, designation: true } },
            school: { select: { id: true, name: true, attendanceRadius: true } },
          },
        }),
      ])

      const attendanceMap = new Map(attendances.map((a) => [a.teacherId, a]))

      // Compile combined staff attendance records
      const allStaffRecords = teachers.map((t) => {
        const currentSchool = t.assignments[0]?.school
        const record = attendanceMap.get(t.id)
        const currentStatus = record ? record.status : 'NOT_MARKED'

        return {
          teacherId: t.id,
          teacherName: t.name,
          employeeId: t.employeeId,
          designation: t.designation || 'Teacher',
          phone: t.phone,
          photoUrl: t.photoUrl,
          schoolId: currentSchool?.id || record?.schoolId || '',
          schoolName: currentSchool?.name || record?.school?.name || 'Unassigned',
          blockId: currentSchool?.blockId || '',
          blockName: currentSchool?.block?.name || '—',
          attendanceId: record?.id || null,
          status: currentStatus,
          checkInTime: record?.checkInTime ? new Date(record.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
          checkOutTime: record?.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : null,
          distance: record?.distance ?? null,
          isWithinRadius: record?.isWithinRadius ?? null,
          latitude: record?.latitude ?? null,
          longitude: record?.longitude ?? null,
          notes: record?.notes ?? null,
        }
      })

      // Calculate Block-Wise Statistics
      const blockStats = allBlocks.map((b) => {
        const blockStaff = allStaffRecords.filter((r) => r.blockId === b.id || r.blockName === b.name)
        const schoolsInBlock = allSchools.filter((s) => s.blockId === b.id)
        const total = blockStaff.length
        const present = blockStaff.filter((r) => r.status === 'PRESENT').length
        const absent = blockStaff.filter((r) => r.status === 'ABSENT').length
        const late = blockStaff.filter((r) => r.status === 'LATE').length
        const halfDay = blockStaff.filter((r) => r.status === 'HALF_DAY').length
        const leave = blockStaff.filter((r) => r.status === 'LEAVE').length
        const notMarked = blockStaff.filter((r) => r.status === 'NOT_MARKED').length
        const rate = total > 0 ? Math.round(((present + late + halfDay * 0.5) / total) * 100) : 0

        return {
          blockId: b.id,
          blockName: b.name,
          description: b.description,
          schoolCount: schoolsInBlock.length,
          totalStaff: total,
          present,
          absent,
          late,
          halfDay,
          leave,
          notMarked,
          attendanceRate: rate,
        }
      })

      // Calculate School-Wise Statistics
      const schoolStats = allSchools.map((s) => {
        const schoolStaff = allStaffRecords.filter((r) => r.schoolId === s.id)
        const total = schoolStaff.length
        const present = schoolStaff.filter((r) => r.status === 'PRESENT').length
        const absent = schoolStaff.filter((r) => r.status === 'ABSENT').length
        const late = schoolStaff.filter((r) => r.status === 'LATE').length
        const halfDay = schoolStaff.filter((r) => r.status === 'HALF_DAY').length
        const leave = schoolStaff.filter((r) => r.status === 'LEAVE').length
        const notMarked = schoolStaff.filter((r) => r.status === 'NOT_MARKED').length
        const gpsVerified = schoolStaff.filter((r) => r.isWithinRadius === true).length
        const rate = total > 0 ? Math.round(((present + late + halfDay * 0.5) / total) * 100) : 0

        return {
          schoolId: s.id,
          schoolName: s.name,
          udiseCode: s.udiseCode,
          blockId: s.blockId,
          blockName: s.block.name,
          totalStaff: total,
          present,
          absent,
          late,
          halfDay,
          leave,
          notMarked,
          gpsVerified,
          attendanceRate: rate,
        }
      })

      // Filter staff records according to requested query filters
      let filteredRecords = allStaffRecords
      if (blockId) {
        filteredRecords = filteredRecords.filter((r) => r.blockId === blockId || r.blockName === blockId)
      }
      if (schoolId) {
        filteredRecords = filteredRecords.filter((r) => r.schoolId === schoolId)
      }
      if (status) {
        filteredRecords = filteredRecords.filter((r) => r.status === status)
      }
      if (search) {
        const query = search.toLowerCase()
        filteredRecords = filteredRecords.filter(
          (r) =>
            r.teacherName.toLowerCase().includes(query) ||
            r.employeeId.toLowerCase().includes(query) ||
            r.schoolName.toLowerCase().includes(query)
        )
      }

      // Overall stats
      const stats = {
        totalStaff: allStaffRecords.length,
        present: allStaffRecords.filter((r) => r.status === 'PRESENT').length,
        absent: allStaffRecords.filter((r) => r.status === 'ABSENT').length,
        late: allStaffRecords.filter((r) => r.status === 'LATE').length,
        halfDay: allStaffRecords.filter((r) => r.status === 'HALF_DAY').length,
        leave: allStaffRecords.filter((r) => r.status === 'LEAVE').length,
        notMarked: allStaffRecords.filter((r) => r.status === 'NOT_MARKED').length,
        gpsVerified: allStaffRecords.filter((r) => r.isWithinRadius === true).length,
      }

      return NextResponse.json({
        records: filteredRecords,
        stats,
        blocks: allBlocks,
        schools: allSchools,
        blockStats,
        schoolStats,
        date: dateStr,
      })
    } catch {
      // Fallback for demo mode
      const mockRecords = DEMO_TEACHERS.map((t, idx) => ({
        teacherId: t.id,
        teacherName: t.name,
        employeeId: t.employeeId,
        designation: t.designation,
        phone: t.phone,
        photoUrl: t.photoUrl,
        schoolId: t.assignments[0]?.school ? 'school-' + (idx + 1) : '',
        schoolName: t.assignments[0]?.school?.name || 'Unassigned',
        blockId: t.assignments[0]?.school?.block?.name ? 'block-' + t.assignments[0].school.block.name.toLowerCase() : '',
        blockName: t.assignments[0]?.school?.block?.name || 'A',
        attendanceId: 'att-' + (idx + 1),
        status: idx === 0 || idx === 1 ? 'PRESENT' : idx === 2 ? 'LATE' : idx === 3 ? 'ABSENT' : idx === 4 ? 'LEAVE' : 'NOT_MARKED',
        checkInTime: idx <= 2 ? '08:45 AM' : null,
        checkOutTime: idx === 0 ? '04:30 PM' : null,
        distance: idx === 0 ? 32 : idx === 1 ? 55 : 450,
        isWithinRadius: idx <= 1,
        latitude: 12.9165,
        longitude: 79.1325,
        notes: null,
      }))

      const mockBlockStats = DEMO_BLOCKS.map((b, i) => ({
        blockId: b.id,
        blockName: b.name,
        description: b.description,
        schoolCount: b._count.schools,
        totalStaff: 18 + (i % 5) * 4,
        present: 15 + (i % 4) * 3,
        absent: 2,
        late: 1,
        halfDay: 0,
        leave: 1,
        notMarked: 0,
        attendanceRate: 85 + (i % 10),
      }))

      const mockSchoolStats = DEMO_SCHOOLS.map((s, i) => ({
        schoolId: s.id,
        schoolName: s.name,
        udiseCode: s.udiseCode,
        blockId: s.block.id,
        blockName: s.block.name,
        totalStaff: s._count.teachers,
        present: Math.max(1, s._count.teachers - 2),
        absent: 1,
        late: 1,
        halfDay: 0,
        leave: 0,
        notMarked: 0,
        gpsVerified: Math.max(1, s._count.teachers - 3),
        attendanceRate: 90,
      }))

      let filteredMockRecords = mockRecords
      if (blockId) {
        filteredMockRecords = filteredMockRecords.filter((r) => r.blockId === blockId || r.blockName.toLowerCase() === blockId.toLowerCase() || ('block-' + r.blockName.toLowerCase()) === blockId.toLowerCase())
      }
      if (schoolId) {
        filteredMockRecords = filteredMockRecords.filter((r) => r.schoolId === schoolId)
      }
      if (status) {
        filteredMockRecords = filteredMockRecords.filter((r) => r.status === status)
      }
      if (search) {
        const query = search.toLowerCase()
        filteredMockRecords = filteredMockRecords.filter(
          (r) =>
            r.teacherName.toLowerCase().includes(query) ||
            r.employeeId.toLowerCase().includes(query) ||
            r.schoolName.toLowerCase().includes(query)
        )
      }

      return NextResponse.json({
        records: filteredMockRecords,
        stats: {
          totalStaff: mockRecords.length,
          present: mockRecords.filter((r) => r.status === 'PRESENT').length,
          absent: mockRecords.filter((r) => r.status === 'ABSENT').length,
          late: mockRecords.filter((r) => r.status === 'LATE').length,
          halfDay: mockRecords.filter((r) => r.status === 'HALF_DAY').length,
          leave: mockRecords.filter((r) => r.status === 'LEAVE').length,
          notMarked: mockRecords.filter((r) => r.status === 'NOT_MARKED').length,
          gpsVerified: mockRecords.filter((r) => r.isWithinRadius === true).length,
        },
        blocks: DEMO_BLOCKS,
        schools: DEMO_SCHOOLS,
        blockStats: mockBlockStats,
        schoolStats: mockSchoolStats,
        date: dateStr,
      })
    }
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

    try {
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

      if (userId) {
        await prisma.auditLog.create({
          data: {
            userId,
            action: 'UPDATE',
            resourceType: 'Attendance',
            resourceId: attendance.id,
            description: `Admin updated attendance for teacher to ${status}`,
          },
        }).catch(() => {})
      }

      return NextResponse.json({ success: true, attendance })
    } catch {
      return NextResponse.json({ success: true, message: 'Updated in demo mode' })
    }
  } catch (error: any) {
    console.error('Admin attendance update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
