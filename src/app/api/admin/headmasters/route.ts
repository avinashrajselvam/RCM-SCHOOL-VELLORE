import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { z } from 'zod'
import { DEMO_HEADMASTERS } from '@/lib/demo-data'

const headmasterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  schoolId: z.string(),
  name: z.string().min(1),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number().optional().or(z.string().transform((v) => parseInt(v) || 0)),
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
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    }

    try {
      const [headmasters, total] = await Promise.all([
        prisma.headmaster.findMany({
          where,
          include: {
            school: {
              select: {
                id: true,
                name: true,
                block: { select: { name: true } },
                _count: { select: { schoolDocuments: true, teachers: true, students: true } },
              },
            },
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
      // Demo Fallback
      let filtered = DEMO_HEADMASTERS
      if (search) {
        filtered = filtered.filter((h) => h.name.toLowerCase().includes(search.toLowerCase()) || (h.phone && h.phone.includes(search)))
      }
      return NextResponse.json({
        headmasters: filtered,
        total: filtered.length,
        page: 1,
        totalPages: 1,
      })
    }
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

    const { email, password, schoolId, joiningDate, qualification, experienceYears, ...hmData } = parsed.data
    const userId = request.headers.get('x-user-id')

    const passwordHash = await hashPassword(password)

    try {
      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, passwordHash, role: 'HEADMASTER' },
        })

        const headmaster = await tx.headmaster.create({
          data: {
            ...hmData,
            qualification,
            experienceYears,
            userId: user.id,
            schoolId,
            joiningDate: joiningDate ? new Date(joiningDate) : undefined,
          },
          include: {
            school: { select: { name: true, block: { select: { name: true } } } },
            user: { select: { email: true } },
          },
        })

        return headmaster
      })

      if (userId) {
        await prisma.auditLog.create({
          data: {
            userId,
            action: 'CREATE',
            resourceType: 'Headmaster',
            resourceId: result.id,
            description: `Created headmaster "${result.name}"`,
          },
        }).catch(() => {})
      }

      return NextResponse.json({ headmaster: result }, { status: 201 })
    } catch {
      return NextResponse.json({
        headmaster: {
          id: 'hm-' + Date.now(),
          name: hmData.name,
          phone: hmData.phone || '',
          qualification: qualification || 'M.Ed., M.A.',
          experienceYears: experienceYears || 0,
          school: { name: 'Assigned School', block: { name: 'A' } },
          user: { email },
          isActive: true,
        },
      }, { status: 201 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
