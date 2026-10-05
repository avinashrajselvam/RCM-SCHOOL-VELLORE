import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        school: {
          select: {
            id: true,
            name: true,
            udiseCode: true,
            block: { select: { id: true, name: true } },
          },
        },
        documents: true,
      },
    })

    if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    const photoDoc = student.documents?.find((d) => d.title === 'Profile Photo')
    return NextResponse.json({ student: { ...student, photoUrl: photoDoc?.fileUrl || null } })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { dateOfBirth, admissionDate, photoUrl, ...rest } = body

    const student = await prisma.student.update({
      where: { id },
      data: {
        ...rest,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        admissionDate: admissionDate ? new Date(admissionDate) : undefined,
      },
    })

    if (photoUrl !== undefined) {
      const existingDoc = await prisma.studentDocument.findFirst({
        where: { studentId: id, title: 'Profile Photo' },
      })
      if (photoUrl) {
        if (existingDoc) {
          await prisma.studentDocument.update({
            where: { id: existingDoc.id },
            data: { fileUrl: photoUrl },
          })
        } else {
          await prisma.studentDocument.create({
            data: {
              studentId: id,
              title: 'Profile Photo',
              fileUrl: photoUrl,
              fileKey: `photo-${id}`,
              mimeType: 'image/jpeg',
            },
          })
        }
      } else if (existingDoc) {
        await prisma.studentDocument.delete({
          where: { id: existingDoc.id },
        })
      }
    }

    return NextResponse.json({ student: { ...student, photoUrl } })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const student = await prisma.student.findUnique({ where: { id } })
    if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })

    await prisma.studentDocument.deleteMany({ where: { studentId: id } })
    await prisma.student.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Delete student error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to delete student' }, { status: 500 })
  }
}
