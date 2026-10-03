import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  udiseCode: z.string().optional(),
  address: z.string().optional(),
  pincode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  attendanceRadius: z.number().min(10).max(500).optional(),
  isActive: z.boolean().optional(),
})

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const school = await prisma.school.findUnique({
      where: { id },
      include: {
        block: true,
        headmaster: { include: { user: { select: { email: true } } } },
        teachers: {
          where: { isCurrent: true },
          include: { teacher: { select: { id: true, name: true, designation: true, phone: true } } },
        },
        _count: { select: { students: true, schoolDocuments: true } },
      },
    })
    if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 })
    return NextResponse.json({ school })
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
    const school = await prisma.school.update({ where: { id }, data: parsed.data })

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'UPDATE',
        resourceType: 'School',
        resourceId: school.id,
        description: `Updated school "${school.name}"`,
      },
    })
    return NextResponse.json({ school })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const userId = request.headers.get('x-user-id')
    const school = await prisma.school.update({ where: { id }, data: { isActive: false } })
    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'DELETE',
        resourceType: 'School',
        resourceId: school.id,
        description: `Deactivated school "${school.name}"`,
      },
    })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
