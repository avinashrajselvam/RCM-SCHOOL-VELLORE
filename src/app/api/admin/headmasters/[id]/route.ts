import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number().optional().or(z.string().transform((v) => parseInt(v) || 0)),
  employeeId: z.string().optional(),
  isActive: z.boolean().optional(),
})

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const headmaster = await prisma.headmaster.findUnique({
      where: { id },
      include: {
        school: {
          include: {
            block: true,
            _count: { select: { teachers: true, students: true } },
          },
        },
        user: { select: { email: true, lastLoginAt: true, isActive: true } },
      },
    })
    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })
    return NextResponse.json({ headmaster })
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
    const headmaster = await prisma.headmaster.update({
      where: { id },
      data: parsed.data,
    })

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'UPDATE',
        resourceType: 'Headmaster',
        resourceId: headmaster.id,
        description: `Updated headmaster "${headmaster.name}"`,
      },
    })
    return NextResponse.json({ headmaster })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const userId = request.headers.get('x-user-id')
    const headmaster = await prisma.headmaster.findUnique({ where: { id } })
    if (!headmaster) return NextResponse.json({ error: 'Headmaster not found' }, { status: 404 })

    if (headmaster.userId) {
      await prisma.user.delete({ where: { id: headmaster.userId } })
    } else {
      await prisma.headmaster.delete({ where: { id } })
    }

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'DELETE',
        resourceType: 'Headmaster',
        resourceId: id,
        description: `Deleted headmaster "${headmaster.name}"`,
      },
    })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Delete headmaster error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to delete headmaster' }, { status: 500 })
  }
}
