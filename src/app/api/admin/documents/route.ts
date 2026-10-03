import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DocumentCategory } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const search = searchParams.get('search') || ''
    const teacherId = searchParams.get('teacherId')

    const where: any = {}
    if (category) where.category = category as DocumentCategory
    if (teacherId) where.teacherId = teacherId
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { teacher: { name: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [documents, categories] = await Promise.all([
      prisma.teacherDocument.findMany({
        where,
        include: {
          teacher: {
            select: {
              id: true,
              name: true,
              employeeId: true,
              assignments: {
                where: { isCurrent: true },
                select: { school: { select: { name: true, block: { select: { name: true } } } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.teacherDocument.groupBy({
        by: ['category'],
        _count: { _all: true },
      }),
    ])

    return NextResponse.json({
      documents: documents.map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        fileUrl: d.fileUrl,
        fileSize: d.fileSize,
        mimeType: d.mimeType,
        expiryDate: d.expiryDate,
        createdAt: d.createdAt,
        teacherId: d.teacherId,
        teacherName: d.teacher.name,
        employeeId: d.teacher.employeeId,
        schoolName: d.teacher.assignments[0]?.school.name || 'Unassigned',
        blockName: d.teacher.assignments[0]?.school.block.name || '—',
      })),
      categories,
    })
  } catch (error: any) {
    console.error('Documents fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
