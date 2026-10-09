import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const blockSchema = z.object({
  name: z.string().min(1).max(10),
  description: z.string().optional(),
})

import { DEMO_BLOCKS } from '@/lib/demo-data'

export async function GET(_request: NextRequest) {
  try {
    try {
      const blocks = await prisma.block.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { schools: true } } },
      })
      if (blocks && blocks.length > 0) {
        return NextResponse.json({ blocks })
      }
    } catch {
      // Fall through to demo fallback
    }

    return NextResponse.json({ blocks: DEMO_BLOCKS })
  } catch {
    return NextResponse.json({ blocks: DEMO_BLOCKS })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = blockSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const block = await prisma.block.create({ data: parsed.data })
    return NextResponse.json({ block }, { status: 201 })
  } catch (error: any) {
    if (error?.code === 'P2002') return NextResponse.json({ error: 'Block name already exists' }, { status: 409 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
