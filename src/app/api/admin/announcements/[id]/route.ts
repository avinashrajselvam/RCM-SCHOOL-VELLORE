import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/jwt'

function checkAdminAuth(request: NextRequest) {
  const token =
    request.cookies.get('auth-token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) return null
  const payload = verifyToken(token)
  if (!payload || payload.role !== 'ADMIN') return null
  return payload
}

// PATCH update announcement (toggle active, pinned, or edit contents)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = checkAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()

    const updateData: any = {}
    if (typeof body.isActive === 'boolean') updateData.isActive = body.isActive
    if (typeof body.isPinned === 'boolean') updateData.isPinned = body.isPinned
    if (body.title !== undefined) updateData.title = body.title.trim()
    if (body.content !== undefined) updateData.content = body.content.trim()
    if (body.priority !== undefined) updateData.priority = body.priority
    if (body.category !== undefined) updateData.category = body.category
    if (body.targetRole !== undefined) updateData.targetRole = body.targetRole
    if (body.targetSchoolId !== undefined) updateData.targetSchoolId = body.targetSchoolId || null
    if (body.attachmentUrl !== undefined) updateData.attachmentUrl = body.attachmentUrl || null
    if (body.attachmentType !== undefined) updateData.attachmentType = body.attachmentType || null
    if (body.attachmentName !== undefined) updateData.attachmentName = body.attachmentName || null

    const updated = await prisma.announcement.update({
      where: { id },
      data: updateData,
      include: {
        school: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ message: 'Announcement updated', announcement: updated })
  } catch (error: any) {
    console.error('Update announcement error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update announcement' },
      { status: 500 }
    )
  }
}

// DELETE announcement
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = checkAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const existing = await prisma.announcement.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Announcement not found' }, { status: 404 })
    }

    await prisma.announcement.delete({
      where: { id },
    })

    // Log the audit event
    await prisma.auditLog.create({
      data: {
        userId: admin.userId,
        action: 'DELETE',
        resourceType: 'Announcement',
        resourceId: id,
        description: `Deleted announcement: "${existing.title}"`,
      },
    }).catch(() => {})

    return NextResponse.json({ message: 'Announcement deleted successfully' })
  } catch (error: any) {
    console.error('Delete announcement error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete announcement' },
      { status: 500 }
    )
  }
}
