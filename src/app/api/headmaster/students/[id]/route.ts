import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const studentUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  admissionNo: z.string().min(1).optional(),
  class: z.string().min(1).optional(),
  section: z.string().optional().nullable(),
  rollNo: z.string().optional().nullable(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  dateOfBirth: z.string().optional().nullable(),
  motherTongue: z.string().optional().nullable(),
  religion: z.string().optional().nullable(),
  caste: z.string().optional().nullable(),
  community: z.string().optional().nullable(),
  aadharNumber: z.string().optional().nullable(),
  emis: z.string().optional().nullable(),
  academicYear: z.string().optional(),
  admissionDate: z.string().optional().nullable(),
  fatherName: z.string().optional().nullable(),
  motherName: z.string().optional().nullable(),
  guardianName: z.string().optional().nullable(),
  parentPhone: z.string().optional().nullable(),
  parentEmail: z.string().optional().nullable(),
  parentOccupation: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        documents: true,
      },
    })

    if (!student || student.schoolId !== headmaster.schoolId) {
      return NextResponse.json({ error: 'Student not found in your school' }, { status: 404 })
    }

    return NextResponse.json({ student })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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

    const existing = await prisma.student.findUnique({
      where: { id },
      select: { schoolId: true },
    })

    if (!existing || existing.schoolId !== headmaster.schoolId) {
      return NextResponse.json({ error: 'Student not found in your school' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = studentUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { dateOfBirth, admissionDate, ...rest } = parsed.data

    const student = await prisma.student.update({
      where: { id },
      data: {
        ...rest,
        ...(dateOfBirth !== undefined ? { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null } : {}),
        ...(admissionDate !== undefined ? { admissionDate: admissionDate ? new Date(admissionDate) : null } : {}),
      },
    })

    return NextResponse.json({ success: true, student })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Admission No or EMIS already registered' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message || 'Failed to update student' }, { status: 500 })
  }
}
