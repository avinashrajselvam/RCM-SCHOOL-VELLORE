import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { DEMO_STUDENTS } from '@/lib/demo-data'
import { Gender } from '@prisma/client'
import { z } from 'zod'

const studentCreateSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  name: z.string().optional(),
  admissionNo: z.string().min(1),
  class: z.string().min(1),
  section: z.string().optional().nullable(),
  rollNo: z.string().optional().nullable(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  dateOfBirth: z.string().optional().nullable(),
  motherTongue: z.string().optional().nullable(),
  religion: z.string().optional().nullable(),
  caste: z.string().optional().nullable(),
  community: z.string().optional().nullable(),
  aadharNumber: z.string().optional().nullable(),
  emis: z.string().optional().nullable(),
  academicYear: z.string().default('2024-2025'),
  admissionDate: z.string().optional().nullable(),
  fatherName: z.string().optional().nullable(),
  motherName: z.string().optional().nullable(),
  guardianName: z.string().optional().nullable(),
  parentPhone: z.string().optional().nullable(),
  parentEmail: z.string().optional().nullable(),
  parentOccupation: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
})

const studentUpdateSchema = studentCreateSchema.partial().extend({
  id: z.string().min(1),
})

export async function GET(request: NextRequest) {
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
      select: { schoolId: true },
    })

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')?.toLowerCase() || ''
    const className = searchParams.get('class')
    const gender = searchParams.get('gender')

    if (!headmaster) {
      // Demo fallback if headmaster not mapped in DB
      let filtered = [...DEMO_STUDENTS]
      if (className) filtered = filtered.filter((s) => s.class === className)
      if (gender) filtered = filtered.filter((s) => s.gender === gender)
      if (search) {
        filtered = filtered.filter(
          (s) =>
            s.name.toLowerCase().includes(search) ||
            s.admissionNo.toLowerCase().includes(search) ||
            (s.fatherName && s.fatherName.toLowerCase().includes(search))
        )
      }
      return NextResponse.json({
        students: filtered,
        stats: {
          total: filtered.length,
          maleCount: filtered.filter((s) => s.gender === 'MALE').length,
          femaleCount: filtered.filter((s) => s.gender === 'FEMALE').length,
          classCounts: [
            { class: '6', _count: { _all: 1 } },
            { class: '7', _count: { _all: 1 } },
            { class: '8', _count: { _all: 1 } },
            { class: '9', _count: { _all: 1 } },
            { class: '10', _count: { _all: 2 } },
          ],
        },
      })
    }

    const where: any = { schoolId: headmaster.schoolId, isActive: true }
    if (className) where.class = className
    if (gender) where.gender = gender as Gender
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { admissionNo: { contains: search, mode: 'insensitive' } },
        { emis: { contains: search, mode: 'insensitive' } },
        { fatherName: { contains: search, mode: 'insensitive' } },
        { motherName: { contains: search, mode: 'insensitive' } },
        { parentPhone: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [students, total, classCounts, genderCounts] = await Promise.all([
      prisma.student.findMany({
        where,
        include: {
          documents: {
            where: { title: 'Profile Photo' },
            select: { fileUrl: true },
          },
        },
        orderBy: [{ class: 'asc' }, { rollNo: 'asc' }, { name: 'asc' }],
      }),
      prisma.student.count({ where: { schoolId: headmaster.schoolId, isActive: true } }),
      prisma.student.groupBy({
        by: ['class'],
        where: { schoolId: headmaster.schoolId, isActive: true },
        _count: { _all: true },
        orderBy: { class: 'asc' },
      }),
      prisma.student.groupBy({
        by: ['gender'],
        where: { schoolId: headmaster.schoolId, isActive: true },
        _count: { _all: true },
      }),
    ])

    const formattedStudents = students.map((s) => ({
      ...s,
      photoUrl: s.documents?.[0]?.fileUrl || null,
    }))

    const maleCount = genderCounts.find((g) => g.gender === 'MALE')?._count._all || 0
    const femaleCount = genderCounts.find((g) => g.gender === 'FEMALE')?._count._all || 0

    return NextResponse.json({
      students: formattedStudents,
      stats: {
        total,
        maleCount,
        femaleCount,
        classCounts,
      },
    })
  } catch (error: any) {
    console.error('Headmaster students fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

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
      select: { schoolId: true, name: true },
    })

    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })

    const body = await request.json()
    const parsed = studentCreateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { firstName, lastName, dateOfBirth, admissionDate, photoUrl, ...rest } = parsed.data
    const fullName = rest.name || [firstName, lastName].filter(Boolean).join(' ') || 'Unnamed Student'

    const student = await prisma.student.create({
      data: {
        ...rest,
        name: fullName,
        schoolId: headmaster.schoolId,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        admissionDate: admissionDate ? new Date(admissionDate) : undefined,
      },
    })

    if (photoUrl) {
      try {
        await prisma.studentDocument.create({
          data: {
            studentId: student.id,
            title: 'Profile Photo',
            fileUrl: photoUrl,
            fileKey: `photo-${student.id}`,
            mimeType: 'image/jpeg',
          },
        })
      } catch {}
    }

    return NextResponse.json({ success: true, student: { ...student, photoUrl } }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Admission No or EMIS already registered' }, { status: 409 })
    }
    console.error('Headmaster student create error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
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
      select: { schoolId: true, name: true },
    })

    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })

    const body = await request.json()
    const parsed = studentUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid student data', details: parsed.error.flatten() }, { status: 400 })
    }

    const { id, firstName, lastName, dateOfBirth, admissionDate, photoUrl, ...rest } = parsed.data

    const existing = await prisma.student.findUnique({
      where: { id },
      select: { schoolId: true },
    })

    if (!existing || existing.schoolId !== headmaster.schoolId) {
      return NextResponse.json({ error: 'Student record not found in your school' }, { status: 404 })
    }

    const fullName = rest.name || (firstName !== undefined ? [firstName, lastName].filter(Boolean).join(' ') : undefined)

    const updated = await prisma.student.update({
      where: { id },
      data: {
        ...rest,
        ...(fullName ? { name: fullName } : {}),
        ...(dateOfBirth !== undefined ? { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null } : {}),
        ...(admissionDate !== undefined ? { admissionDate: admissionDate ? new Date(admissionDate) : null } : {}),
      },
    })

    if (photoUrl !== undefined) {
      try {
        const existingDoc = await prisma.studentDocument.findFirst({
          where: { studentId: id, title: 'Profile Photo' },
        })
        if (photoUrl) {
          if (existingDoc) {
            await prisma.studentDocument.update({
              where: { id: existingDoc.id },
              data: { fileUrl: photoUrl },
            })
          } else {
            await prisma.studentDocument.create({
              data: {
                studentId: id,
                title: 'Profile Photo',
                fileUrl: photoUrl,
                fileKey: `photo-${id}`,
                mimeType: 'image/jpeg',
              },
            })
          }
        } else if (existingDoc) {
          await prisma.studentDocument.delete({ where: { id: existingDoc.id } })
        }
      } catch {}
    }

    return NextResponse.json({ success: true, student: { ...updated, photoUrl } })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Admission number or EMIS already registered' }, { status: 409 })
    }
    console.error('Headmaster student update error:', error)
    return NextResponse.json({ error: error.message || 'Failed to update student' }, { status: 500 })
  }
}
