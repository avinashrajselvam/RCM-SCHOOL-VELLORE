import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  ifhrmsId: z.string().optional(),
  fatherName: z.string().optional(),
  motherName: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  religion: z.string().optional(),
  caste: z.string().optional(),
  community: z.string().optional(),
  maritalStatus: z.string().optional(),
  phone: z.string().optional(),
  altPhone: z.string().optional(),
  permanentAddress: z.string().optional(),
  presentAddress: z.string().optional(),
  pincode: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  panNumber: z.string().optional(),
  bankAccountNo: z.string().optional(),
  bankName: z.string().optional(),
  bankBranch: z.string().optional(),
  ifscCode: z.string().optional(),
  designation: z.string().optional(),
  subjectSpecialization: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number().optional(),
  dateOfJoining: z.string().optional(),
  dateOfPromotion: z.string().optional(),
  dateOfRetirement: z.string().optional(),
  serviceType: z.string().optional(),
  salaryGrade: z.string().optional(),
  photoUrl: z.string().optional(),
  isActive: z.boolean().optional(),
})

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const teacher = await prisma.teacher.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, lastLoginAt: true } },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: { school: { select: { id: true, name: true, block: { select: { name: true } } } } },
        },
        documents: { orderBy: { createdAt: 'desc' } },
        attendances: { orderBy: { date: 'desc' }, take: 30 },
      },
    })
    if (!teacher) return NextResponse.json({ error: 'Teacher not found' }, { status: 404 })
    return NextResponse.json({ teacher })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

    const userId = request.headers.get('x-user-id')
    const { dateOfBirth, dateOfJoining, dateOfPromotion, dateOfRetirement, aadhaarNumber, panNumber, ...rest } = parsed.data

    const teacher = await prisma.teacher.update({
      where: { id },
      data: {
        ...rest,
        aadhaarNumber: aadhaarNumber === '' ? null : aadhaarNumber,
        panNumber: panNumber === '' ? null : panNumber?.toUpperCase(),
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : (dateOfBirth === '' ? null : undefined),
        dateOfJoining: dateOfJoining ? new Date(dateOfJoining) : (dateOfJoining === '' ? null : undefined),
        dateOfPromotion: dateOfPromotion ? new Date(dateOfPromotion) : (dateOfPromotion === '' ? null : undefined),
        dateOfRetirement: dateOfRetirement ? new Date(dateOfRetirement) : (dateOfRetirement === '' ? null : undefined),
      },
    })

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'UPDATE',
        resourceType: 'Teacher',
        resourceId: teacher.id,
        description: `Updated teacher "${teacher.name}"`,
      },
    })
    return NextResponse.json({ teacher })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const userId = request.headers.get('x-user-id')
    const teacher = await prisma.teacher.findUnique({ where: { id } })
    if (!teacher) return NextResponse.json({ error: 'Teacher not found' }, { status: 404 })

    await prisma.attendance.deleteMany({ where: { teacherId: id } })
    await prisma.teacherAssignment.deleteMany({ where: { teacherId: id } })
    await prisma.teacherDocument.deleteMany({ where: { teacherId: id } })

    if (teacher.userId) {
      await prisma.user.delete({ where: { id: teacher.userId } })
    } else {
      await prisma.teacher.delete({ where: { id } })
    }

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'DELETE',
        resourceType: 'Teacher',
        resourceId: id,
        description: `Deleted teacher "${teacher.name}"`,
      },
    })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Delete teacher error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to delete teacher' }, { status: 500 })
  }
}
