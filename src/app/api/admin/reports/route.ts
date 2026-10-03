import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const [blocks, schools, teachers, students, attendances, documents] = await Promise.all([
      prisma.block.count(),
      prisma.school.count(),
      prisma.teacher.count(),
      prisma.student.count(),
      prisma.attendance.count(),
      prisma.teacherDocument.count(),
    ])

    const blockDistribution = await prisma.block.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { schools: true } },
        schools: {
          select: {
            _count: { select: { teachers: true, students: true } },
          },
        },
      },
    })

    const summary = blockDistribution.map((b) => ({
      blockName: `Block ${b.name}`,
      schools: b._count.schools,
      teachers: b.schools.reduce((acc, s) => acc + s._count.teachers, 0),
      students: b.schools.reduce((acc, s) => acc + s._count.students, 0),
    }))

    return NextResponse.json({
      totals: { blocks, schools, teachers, students, attendances, documents },
      summary,
    })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
