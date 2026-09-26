import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const schoolId = searchParams.get('schoolId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '25')
    const where: any = { isActive: true }
    if (schoolId) where.schoolId = schoolId
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { admissionNo: { contains: search, mode: 'insensitive' } }]
    
    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: { school: { select: { name: true, block: { select: { name: true } } } } },
        orderBy: [{ class: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.student.count({ where }),
    ])
    return NextResponse.json({ students, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { dateOfBirth, admissionDate, ...rest } = body
    const student = await prisma.student.create({
      data: {
        ...rest,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        admissionDate: admissionDate ? new Date(admissionDate) : undefined
      }
    })
    return NextResponse.json({ student }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
