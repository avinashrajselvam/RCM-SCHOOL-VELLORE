import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const blockSchema = z.object({
  name: z.string().min(1).max(10),
  description: z.string().optional(),
})

export async function GET(_request: NextRequest) {
  try {
    const blocks = await prisma.block.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { schools: true } } },
    })
    return NextResponse.json({ blocks })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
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
