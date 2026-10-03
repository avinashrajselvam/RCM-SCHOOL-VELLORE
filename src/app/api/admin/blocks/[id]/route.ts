import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const blockSchema = z.object({
  name: z.string().min(1).max(10).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
})

// GET /api/admin/blocks/[id]
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const block = await prisma.block.findUnique({
      where: { id },
      include: {
        schools: {
          where: { isActive: true },
          include: {
            _count: { select: { teachers: true, students: true } },
            headmaster: { select: { name: true } },
          },
          orderBy: { name: 'asc' },
        },
      },
    })
    if (!block) return NextResponse.json({ error: 'Block not found' }, { status: 404 })
    return NextResponse.json({ block })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/admin/blocks/[id]
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const parsed = blockSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    }
    const userId = request.headers.get('x-user-id')
    const block = await prisma.block.update({ where: { id }, data: parsed.data })
    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'UPDATE',
        resourceType: 'Block',
        resourceId: block.id,
        description: `Updated block "${block.name}"`,
      },
    })
    return NextResponse.json({ block })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/admin/blocks/[id]
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const userId = request.headers.get('x-user-id')
    const block = await prisma.block.update({ where: { id }, data: { isActive: false } })
    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'DELETE',
        resourceType: 'Block',
        resourceId: block.id,
        description: `Deactivated block "${block.name}"`,
      },
    })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
