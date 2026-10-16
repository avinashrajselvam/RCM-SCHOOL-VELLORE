import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DEMO_SCHOOLS } from '@/lib/demo-data'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const blockId = searchParams.get('blockId') || ''

    const where: any = { isActive: true }
    if (blockId) where.blockId = blockId
    if (search) {
      where.OR = [
        { correspondentName: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ]
    }

    try {
      const schools = await prisma.school.findMany({
        where,
        include: {
          block: { select: { id: true, name: true } },
          headmaster: { select: { id: true, name: true, phone: true } },
          _count: { select: { teachers: true, students: true, schoolDocuments: true } },
        },
        orderBy: [{ correspondentName: 'asc' }, { name: 'asc' }],
      })

      return NextResponse.json({ schools })
    } catch {
      // Fallback to demo data
      let filtered = DEMO_SCHOOLS
      if (blockId) filtered = filtered.filter((s: any) => s.block?.id === blockId)
      if (search) {
        filtered = filtered.filter(
          (s: any) =>
            (s.correspondentName && s.correspondentName.toLowerCase().includes(search.toLowerCase())) ||
            s.name.toLowerCase().includes(search.toLowerCase())
        )
      }
      return NextResponse.json({ schools: filtered })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { schoolId, correspondentName, phone, email } = body

    if (!schoolId) {
      return NextResponse.json({ error: 'School ID is required' }, { status: 400 })
    }

    const updated = await prisma.school.update({
      where: { id: schoolId },
      data: {
        correspondentName: correspondentName || null,
        phone: phone !== undefined ? phone : undefined,
        email: email !== undefined ? email : undefined,
      },
      include: {
        block: { select: { id: true, name: true } },
        headmaster: { select: { id: true, name: true, phone: true } },
      },
    })

    return NextResponse.json({ school: updated })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update correspondent' }, { status: 500 })
  }
}
