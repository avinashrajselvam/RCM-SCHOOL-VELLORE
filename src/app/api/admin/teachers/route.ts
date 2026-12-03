import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const blockId = searchParams.get('blockId') || ''
    const schoolId = searchParams.get('schoolId') || ''
    const serviceType = searchParams.get('serviceType') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const where: any = { isActive: true }
    if (serviceType) {
      where.serviceType = { equals: serviceType, mode: 'insensitive' }
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
        { ifhrmsId: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (schoolId || blockId) {
      where.assignments = {
        some: {
          isCurrent: true,
          ...(schoolId ? { schoolId } : {}),
          ...(blockId ? { school: { blockId } } : {}),
        },
      }
    }
    
    const [teachers, total] = await Promise.all([
      prisma.teacher.findMany({
        where,
        include: { assignments: { where: { isCurrent: true }, include: { school: { select: { id: true, name: true, block: { select: { id: true, name: true } } } } } }, _count: { select: { documents: true, attendances: true } } },
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.teacher.count({ where }),
    ])
    return NextResponse.json({ teachers, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, schoolId, dateOfBirth, dateOfJoining, dateOfPromotion, dateOfRetirement, ...teacherData } = body
    const passwordHash = await hashPassword(password)
    
    const result = await prisma.$transaction(async (tx) => {
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email
      const user = await tx.user.create({ data: { email: normalizedEmail, passwordHash, issuedPassword: password, role: 'TEACHER' } })
      const teacher = await tx.teacher.create({
        data: {
          ...teacherData,
          userId: user.id,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
          dateOfJoining: dateOfJoining ? new Date(dateOfJoining) : undefined,
          dateOfPromotion: dateOfPromotion ? new Date(dateOfPromotion) : undefined,
          dateOfRetirement: dateOfRetirement ? new Date(dateOfRetirement) : undefined
        }
      })
      if (schoolId) await tx.teacherAssignment.create({ data: { teacherId: teacher.id, schoolId, isCurrent: true } })
      return teacher
    })
    return NextResponse.json({ teacher: result }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
