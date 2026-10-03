import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DEMO_SCHOOLS } from '@/lib/demo-data'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const blockId = searchParams.get('blockId')
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const where: any = { isActive: true }
    if (blockId) where.blockId = blockId
    if (search) where.name = { contains: search, mode: 'insensitive' }
    
    try {
      const [schools, total] = await Promise.all([
        prisma.school.findMany({
          where,
          include: { 
            block: { select: { id: true, name: true } }, 
            headmaster: { select: { id: true, name: true, phone: true } }, 
            _count: { select: { teachers: true, students: true, schoolDocuments: true } } 
          },
          orderBy: [{ block: { name: 'asc' } }, { name: 'asc' }],
          skip: (page - 1) * limit,
          take: limit
        }),
        prisma.school.count({ where }),
      ])
      return NextResponse.json({ schools, total, page, totalPages: Math.ceil(total / limit) })
    } catch {
      // Fallback for demo mode
      let filtered = DEMO_SCHOOLS
      if (search) {
        filtered = filtered.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || (s.udiseCode && s.udiseCode.includes(search)))
      }
      return NextResponse.json({
        schools: filtered,
        total: filtered.length,
        page: 1,
        totalPages: 1
      })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const school = await prisma.school.create({ 
      data: body,
      include: {
        block: true,
        _count: { select: { teachers: true, students: true, schoolDocuments: true } }
      }
    })
    return NextResponse.json({ school }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
