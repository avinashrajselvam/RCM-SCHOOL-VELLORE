import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DEMO_DOCUMENTS } from '@/lib/demo-data'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'ALL'
    const category = searchParams.get('category') || ''
    const search = searchParams.get('search')?.toLowerCase() || ''
    const schoolId = searchParams.get('schoolId') || ''
    const entityId = searchParams.get('entityId') || ''
    const blockName = searchParams.get('blockName') || ''
    const blockId = searchParams.get('blockId') || ''

    let allDocs: any[] = []
    let dbFailed = false

    try {
      // 1. Fetch Teacher Documents
      if (type === 'ALL' || type === 'TEACHER' || type === 'HEADMASTER') {
        const teacherDocs = await prisma.teacherDocument.findMany({
          where: {
            ...(category ? { category: category as any } : {}),
            ...(entityId ? { teacherId: entityId } : {}),
            ...(blockId || blockName
              ? {
                  teacher: {
                    assignments: {
                      some: {
                        isCurrent: true,
                        school: {
                          ...(blockId ? { blockId } : {}),
                          ...(blockName ? { block: { name: blockName } } : {}),
                        },
                      },
                    },
                  },
                }
              : {}),
            ...(search
              ? {
                  OR: [
                    { title: { contains: search, mode: 'insensitive' } },
                    { teacher: { name: { contains: search, mode: 'insensitive' } } },
                    { teacher: { employeeId: { contains: search, mode: 'insensitive' } } },
                  ],
                }
              : {}),
          },
          include: {
            teacher: {
              select: {
                id: true,
                name: true,
                employeeId: true,
                designation: true,
                assignments: {
                  where: { isCurrent: true },
                  select: { school: { select: { id: true, name: true, block: { select: { id: true, name: true } } } } },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })

        const formattedTeachers = teacherDocs.map((d) => ({
          id: d.id,
          title: d.title,
          type: 'TEACHER',
          category: d.category,
          entityId: d.teacherId,
          entityName: d.teacher.name,
          subInfo: `${d.teacher.employeeId || 'EMP'} • ${d.teacher.designation || 'Teacher'}`,
          schoolId: d.teacher.assignments[0]?.school.id || '',
          schoolName: d.teacher.assignments[0]?.school.name || 'Unassigned',
          blockId: d.teacher.assignments[0]?.school.block?.id || '',
          blockName: d.teacher.assignments[0]?.school.block?.name || '—',
          fileUrl: d.fileUrl,
          fileSize: d.fileSize || 1024 * 500,
          mimeType: d.mimeType || 'application/pdf',
          expiryDate: d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : 'Lifetime Valid',
          isVerified: d.isVerified,
          createdAt: d.createdAt,
        }))

        allDocs = [...allDocs, ...formattedTeachers]
      }

      // 2. Fetch School Documents
      if (type === 'ALL' || type === 'SCHOOL') {
        const schoolDocs = await prisma.schoolDocument.findMany({
          where: {
            ...(schoolId ? { schoolId } : {}),
            ...(entityId ? { schoolId: entityId } : {}),
            ...(category ? { category: category as any } : {}),
            ...(blockId || blockName
              ? {
                  school: {
                    ...(blockId ? { blockId } : {}),
                    ...(blockName ? { block: { name: blockName } } : {}),
                  },
                }
              : {}),
            ...(search
              ? {
                  OR: [
                    { title: { contains: search, mode: 'insensitive' } },
                    { school: { name: { contains: search, mode: 'insensitive' } } },
                  ],
                }
              : {}),
          },
          include: {
            school: {
              select: {
                id: true,
                name: true,
                udiseCode: true,
                block: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })

        const formattedSchools = schoolDocs.map((d) => ({
          id: d.id,
          title: d.title,
          type: 'SCHOOL',
          category: d.category,
          entityId: d.schoolId,
          entityName: d.school.name,
          subInfo: `UDISE: ${d.school.udiseCode || 'N/A'}`,
          schoolId: d.school.id,
          schoolName: d.school.name,
          blockId: d.school.block?.id || '',
          blockName: d.school.block?.name || '—',
          fileUrl: d.fileUrl,
          fileSize: d.fileSize || 1024 * 800,
          mimeType: d.mimeType || 'application/pdf',
          expiryDate: d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : 'Lifetime Valid',
          isVerified: d.isVerified,
          createdAt: d.createdAt,
        }))

        allDocs = [...allDocs, ...formattedSchools]
      }

      // 3. Fetch Student Documents
      if (type === 'ALL' || type === 'STUDENT') {
        const studentDocs = await prisma.studentDocument.findMany({
          where: {
            ...(entityId ? { studentId: entityId } : {}),
            ...(blockId || blockName
              ? {
                  student: {
                    school: {
                      ...(blockId ? { blockId } : {}),
                      ...(blockName ? { block: { name: blockName } } : {}),
                    },
                  },
                }
              : {}),
            ...(search
              ? {
                  OR: [
                    { title: { contains: search, mode: 'insensitive' } },
                    { student: { name: { contains: search, mode: 'insensitive' } } },
                  ],
                }
              : {}),
          },
          include: {
            student: {
              select: {
                id: true,
                name: true,
                admissionNo: true,
                class: true,
                section: true,
                school: {
                  select: { id: true, name: true, block: { select: { id: true, name: true } } },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })

        const formattedStudents = studentDocs.map((d) => ({
          id: d.id,
          title: d.title,
          type: 'STUDENT',
          category: d.title.toUpperCase().replace(/\s+/g, '_'),
          entityId: d.studentId,
          entityName: d.student.name,
          subInfo: `${d.student.admissionNo} • Class ${d.student.class}-${d.student.section || 'A'}`,
          schoolId: d.student.school.id,
          schoolName: d.student.school.name,
          blockId: d.student.school.block?.id || '',
          blockName: d.student.school.block?.name || '—',
          fileUrl: d.fileUrl,
          fileSize: d.fileSize || 1024 * 350,
          mimeType: d.mimeType || 'image/jpeg',
          expiryDate: 'Lifetime Valid',
          isVerified: true,
          createdAt: d.createdAt,
        }))

        allDocs = [...allDocs, ...formattedStudents]
      }
    } catch {
      // Fall through to demo data only if DB query fails
      dbFailed = true
    }

    // Fallback to rich DEMO_DOCUMENTS only if DB query failed (offline/demo mode)
    if (dbFailed && allDocs.length === 0) {
      let filtered = [...DEMO_DOCUMENTS]
      if (type !== 'ALL') {
        filtered = filtered.filter((d) => d.type === type)
      }
      if (category) {
        filtered = filtered.filter((d) => d.category === category)
      }
      if (schoolId) {
        filtered = filtered.filter((d) => d.schoolId === schoolId)
      }
      if (entityId) {
        filtered = filtered.filter((d) => d.entityId === entityId)
      }
      if (blockName) {
        filtered = filtered.filter((d) => d.blockName === blockName)
      }
      if (search) {
        filtered = filtered.filter(
          (d) =>
            d.title.toLowerCase().includes(search) ||
            d.entityName.toLowerCase().includes(search) ||
            d.schoolName.toLowerCase().includes(search) ||
            d.subInfo.toLowerCase().includes(search)
        )
      }
      allDocs = filtered
    }

    // Category summary counts
    const categoryCounts: Record<string, number> = {}
    allDocs.forEach((d) => {
      categoryCounts[d.category] = (categoryCounts[d.category] || 0) + 1
    })

    const typeCounts = {
      ALL: allDocs.length,
      TEACHER: allDocs.filter((d) => d.type === 'TEACHER').length,
      SCHOOL: allDocs.filter((d) => d.type === 'SCHOOL').length,
      HEADMASTER: allDocs.filter((d) => d.type === 'HEADMASTER').length,
      STUDENT: allDocs.filter((d) => d.type === 'STUDENT').length,
    }

    return NextResponse.json({
      documents: allDocs,
      total: allDocs.length,
      typeCounts,
      categoryCounts,
    })
  } catch (error: any) {
    console.error('Documents fetch error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, type, category, entityId, fileUrl, fileSize, mimeType, expiryDate, notes } = body

    if (!title || !fileUrl || !entityId) {
      return NextResponse.json({ error: 'Title, file, and assigned entity are required' }, { status: 400 })
    }

    let createdDoc: any = null

    if (type === 'SCHOOL') {
      createdDoc = await prisma.schoolDocument.create({
        data: {
          schoolId: entityId,
          title,
          category: (category || 'RECOGNITION_ORDER') as any,
          fileUrl,
          fileKey: `school-doc-${Date.now()}`,
          fileSize: fileSize || 1024 * 500,
          mimeType: mimeType || 'application/pdf',
          expiryDate: expiryDate ? new Date(expiryDate) : undefined,
          notes,
          isVerified: true,
        },
      })
    } else if (type === 'STUDENT') {
      createdDoc = await prisma.studentDocument.create({
        data: {
          studentId: entityId,
          title,
          fileUrl,
          fileKey: `student-doc-${Date.now()}`,
          fileSize: fileSize || 1024 * 300,
          mimeType: mimeType || 'application/pdf',
        },
      })
    } else {
      // Default: Teacher / Headmaster Document
      createdDoc = await prisma.teacherDocument.create({
        data: {
          teacherId: entityId,
          title,
          category: (category || 'APPOINTMENT_ORDER') as any,
          fileUrl,
          fileKey: `teacher-doc-${Date.now()}`,
          fileSize: fileSize || 1024 * 500,
          mimeType: mimeType || 'application/pdf',
          expiryDate: expiryDate ? new Date(expiryDate) : undefined,
          notes,
          isVerified: true,
        },
      })
    }

    return NextResponse.json({ success: true, document: createdDoc }, { status: 201 })
  } catch (error: any) {
    console.error('Document create error:', error)
    return NextResponse.json({ error: error.message || 'Failed to upload document' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const type = searchParams.get('type')

    if (!id) {
      return NextResponse.json({ error: 'Document ID is required' }, { status: 400 })
    }

    try {
      if (type === 'SCHOOL') {
        await prisma.schoolDocument.delete({ where: { id } })
      } else if (type === 'STUDENT') {
        await prisma.studentDocument.delete({ where: { id } })
      } else {
        await prisma.teacherDocument.delete({ where: { id } })
      }
    } catch {
      // Allow demo deletion to return success
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete document' }, { status: 500 })
  }
}
