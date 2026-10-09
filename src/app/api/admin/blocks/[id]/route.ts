import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DEMO_BLOCKS, DEMO_SCHOOLS } from '@/lib/demo-data'
import { z } from 'zod'

const blockSchema = z.object({
  name: z.string().min(1).max(10).optional(),
  description: z.string().optional(),
})

// GET /api/admin/blocks/[id]
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const decodedId = decodeURIComponent(id || '').trim()

    let block: any = null

    try {
      block = await prisma.block.findFirst({
        where: {
          OR: [
            { id: decodedId },
            { name: { equals: decodedId, mode: 'insensitive' } },
            { name: { equals: decodedId.replace(/^block-/i, ''), mode: 'insensitive' } },
          ],
        },
        include: {
          schools: {
            include: {
              _count: { select: { teachers: true, students: true, schoolDocuments: true } },
              headmaster: { select: { id: true, name: true, phone: true, employeeId: true } },
            },
            orderBy: { name: 'asc' },
          },
        },
      })
    } catch {
      // Fall through to demo fallback
    }

    // Fallback for Demo Mode / Mock Blocks
    if (!block) {
      const cleanTarget = decodedId.toLowerCase().replace(/^block-/, '')
      const demoBlock = DEMO_BLOCKS.find(
        (b) =>
          b.id.toLowerCase() === decodedId.toLowerCase() ||
          b.name.toLowerCase() === decodedId.toLowerCase() ||
          b.name.toLowerCase() === cleanTarget ||
          b.id.toLowerCase() === `block-${cleanTarget}`
      )

      if (demoBlock) {
        const demoSchools = DEMO_SCHOOLS.filter(
          (s) =>
            s.block?.id === demoBlock.id ||
            s.block?.name?.toLowerCase() === demoBlock.name.toLowerCase()
        ).map((s) => ({
          id: s.id,
          name: s.name,
          udiseCode: s.udiseCode || null,
          headmaster: s.headmaster || null,
          _count: s._count || { teachers: 0, students: 0, schoolDocuments: 0 },
        }))

        block = {
          id: demoBlock.id,
          name: demoBlock.name,
          description: demoBlock.description,
          isActive: demoBlock.isActive,
          schools: demoSchools,
        }
      }
    }

    if (!block) return NextResponse.json({ error: 'Block not found' }, { status: 404 })
    return NextResponse.json({ block })
  } catch (error: any) {
    console.error('Error fetching block:', error)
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
    const block = await prisma.block.findUnique({
      where: { id },
      include: { schools: true },
    })
    if (!block) return NextResponse.json({ error: 'Block not found' }, { status: 404 })

    const schoolIds = block.schools.map((s) => s.id)

    await prisma.$transaction([
      prisma.attendance.deleteMany({ where: { schoolId: { in: schoolIds } } }),
      prisma.teacherAssignment.deleteMany({ where: { schoolId: { in: schoolIds } } }),
      prisma.studentDocument.deleteMany({ where: { student: { schoolId: { in: schoolIds } } } }),
      prisma.student.deleteMany({ where: { schoolId: { in: schoolIds } } }),
      prisma.schoolDocument.deleteMany({ where: { schoolId: { in: schoolIds } } }),
      prisma.headmaster.deleteMany({ where: { schoolId: { in: schoolIds } } }),
      prisma.school.deleteMany({ where: { blockId: id } }),
      prisma.block.delete({ where: { id } }),
    ])

    await prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action: 'DELETE',
        resourceType: 'Block',
        resourceId: id,
        description: `Deleted block "${block.name}" and all associated schools`,
      },
    })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Delete block error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to delete block' }, { status: 500 })
  }
}
