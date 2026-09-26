import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { z } from 'zod'

const headmasterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  schoolId: z.string().cuid(),
  name: z.string().min(1),
  phone: z.string().optional(),
  employeeId: z.string().optional(),
  joiningDate: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = { isActive: true }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [headmasters, total] = await Promise.all([
      prisma.headmaster.findMany({
        where,
        include: {
          school: { select: { name: true, block: { select: { name: true } } } },
          user: { select: { email: true, lastLoginAt: true } },
        },
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.headmaster.count({ where }),
    ])

    return NextResponse.json({ headmasters, total, page, totalPages: Math.ceil(total / limit) })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = headmasterSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { email, password, schoolId, joiningDate, ...hmData } = parsed.data
    const userId = request.headers.get('x-user-id')

    const passwordHash = await hashPassword(password)

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash, role: 'HEADMASTER' },
      })

      const headmaster = await tx.headmaster.create({
        data: {
          ...hmData,
          userId: user.id,
          schoolId,
          joiningDate: joiningDate ? new Date(joiningDate) : undefined,
        },
      })

      return headmaster
    })

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'CREATE',
        resourceType: 'Headmaster',
        resourceId: result.id,
        description: `Created headmaster "${result.name}"`,
      },
    })

    return NextResponse.json({ headmaster: result }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Email, Employee ID, or School already has a Headmaster' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
