import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Gender } from '@prisma/client'
import { z } from 'zod'

const studentAdminSchema = z.object({
  schoolId: z.string().cuid(),
  name: z.string().min(1),
  admissionNo: z.string().min(1),
  class: z.string().min(1),
  section: z.string().optional(),
  rollNo: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  dateOfBirth: z.string().optional(),
  motherTongue: z.string().optional(),
  religion: z.string().optional(),
  caste: z.string().optional(),
  community: z.string().optional(),
  aadharNumber: z.string().optional(),
  emis: z.string().optional(),
  academicYear: z.string().default('2024-2025'),
  admissionDate: z.string().optional(),
  fatherName: z.string().optional(),
  motherName: z.string().optional(),
  guardianName: z.string().optional(),
  parentPhone: z.string().optional(),
  parentEmail: z.string().optional(),
  parentOccupation: z.string().optional(),
  address: z.string().optional(),
  pincode: z.string().optional(),
  photoUrl: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const schoolId = searchParams.get('schoolId')
    const blockId = searchParams.get('blockId')
    const className = searchParams.get('class')
    const gender = searchParams.get('gender')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: any = { isActive: true }
    if (schoolId) where.schoolId = schoolId
    if (blockId) where.school = { blockId }
    if (className) where.class = className
    if (gender) where.gender = gender as Gender
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { admissionNo: { contains: search, mode: 'insensitive' } },
        { emis: { contains: search, mode: 'insensitive' } },
        { fatherName: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [students, total, schools, blocks, classCounts, genderCounts] = await Promise.all([
      prisma.student.findMany({
        where,
        include: {
          school: {
            select: { id: true, name: true, block: { select: { id: true, name: true } } },
          },
          documents: {
            where: { title: 'Profile Photo' },
            take: 1,
          },
        },
        orderBy: [{ class: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.student.count({ where }),
      prisma.school.findMany({
        where: { isActive: true },
        select: { id: true, name: true, blockId: true, block: { select: { name: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.block.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.student.groupBy({
        by: ['class'],
        where: { isActive: true },
        _count: { _all: true },
        orderBy: { class: 'asc' },
      }),
      prisma.student.groupBy({
        by: ['gender'],
        where: { isActive: true },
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
      total,
      page,
      totalPages: Math.ceil(total / limit),
      schools,
      blocks,
      stats: {
        totalStrength: total,
        maleCount,
        femaleCount,
        classCounts,
      },
    })
  } catch (error: any) {
    console.error('Admin students fetch error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = studentAdminSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { dateOfBirth, admissionDate, photoUrl, ...rest } = parsed.data
    const student = await prisma.student.create({
      data: {
        ...rest,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        admissionDate: admissionDate ? new Date(admissionDate) : undefined,
      },
      include: {
        school: { select: { name: true, block: { select: { name: true } } } },
      },
    })

    if (photoUrl) {
      await prisma.studentDocument.create({
        data: {
          studentId: student.id,
          title: 'Profile Photo',
          fileUrl: photoUrl,
          fileKey: `photo-${student.id}`,
          mimeType: 'image/jpeg',
        },
      })
    }

    return NextResponse.json({ student: { ...student, photoUrl } }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Admission No or EMIS already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
