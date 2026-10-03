import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { Gender } from '@prisma/client'
import { z } from 'zod'

const studentCreateSchema = z.object({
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

    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const className = searchParams.get('class')
    const gender = searchParams.get('gender')

    const where: any = { schoolId: headmaster.schoolId, isActive: true }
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

    const [students, total, classCounts, genderCounts] = await Promise.all([
      prisma.student.findMany({
        where,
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

    const maleCount = genderCounts.find((g) => g.gender === 'MALE')?._count._all || 0
    const femaleCount = genderCounts.find((g) => g.gender === 'FEMALE')?._count._all || 0

    return NextResponse.json({
      students,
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

    const { dateOfBirth, admissionDate, ...rest } = parsed.data

    const student = await prisma.student.create({
      data: {
        ...rest,
        schoolId: headmaster.schoolId,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        admissionDate: admissionDate ? new Date(admissionDate) : undefined,
      },
    })

    return NextResponse.json({ success: true, student }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Admission No or EMIS already exists' }, { status: 409 })
    }
    console.error('Headmaster student create error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
