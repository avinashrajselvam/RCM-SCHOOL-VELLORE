import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DEMO_DASHBOARD } from '@/lib/demo-data'

export async function GET(_request: NextRequest) {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const in30Days = new Date(today)
    in30Days.setDate(in30Days.getDate() + 30)

    const [
      totalBlocks, totalSchools, totalTeachers, totalStudents,
      presentToday, absentToday, teacherDocsCount, schoolDocsCount, studentDocsCount,
      recentAuditLogs, blockSummary,
    ] = await Promise.all([
      prisma.block.count({ where: { isActive: true } }),
      prisma.school.count({ where: { isActive: true } }),
      prisma.teacher.count({ where: { isActive: true } }),
      prisma.student.count({ where: { isActive: true } }),
      prisma.attendance.count({ where: { date: { gte: today, lt: tomorrow }, status: 'PRESENT' } }),
      prisma.attendance.count({ where: { date: { gte: today, lt: tomorrow }, status: 'ABSENT' } }),
      prisma.teacherDocument.count(),
      prisma.schoolDocument.count(),
      prisma.studentDocument.count(),
      prisma.auditLog.findMany({ take: 10, orderBy: { createdAt: 'desc' }, select: { id: true, action: true, description: true, createdAt: true } }),
      prisma.block.findMany({
        where: { isActive: true }, orderBy: { name: 'asc' },
        include: { schools: { where: { isActive: true }, include: { teachers: { where: { isCurrent: true } }, students: { where: { isActive: true } } } } },
      }),
    ])

    if (totalBlocks === 0 && totalSchools === 0) {
      return NextResponse.json(DEMO_DASHBOARD)
    }

    return NextResponse.json({
      totalBlocks, totalSchools, totalTeachers, totalStudents,
      presentToday, absentToday,
      totalDocuments: teacherDocsCount + schoolDocsCount + studentDocsCount,
      recentAuditLogs,
      blockSummary: blockSummary.map((b) => ({
        id: b.id, name: b.name,
        schoolCount: b.schools.length,
        teacherCount: b.schools.reduce((s, sc) => s + sc.teachers.length, 0),
        studentCount: b.schools.reduce((s, sc) => s + sc.students.length, 0),
      })),
    })
  } catch (error: any) {
    console.error('Dashboard API fallback to DEMO_DASHBOARD:', error?.message)
    return NextResponse.json(DEMO_DASHBOARD)
  }
}

