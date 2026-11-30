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

// GET all announcements for Admin with stats
export async function GET(request: NextRequest) {
  const admin = checkAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 })
  }

  try {
    const announcements = await prisma.announcement.findMany({
      include: {
        school: {
          select: { id: true, name: true },
        },
      },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
    })

    const total = announcements.length
    const activeCount = announcements.filter((a) => a.isActive).length
    const urgentCount = announcements.filter((a) => a.priority === 'URGENT' && a.isActive).length

    return NextResponse.json({
      announcements,
      stats: {
        total,
        activeCount,
        urgentCount,
      },
    })
  } catch (error: any) {
    console.error('Admin announcements fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch announcements' },
      { status: 500 }
    )
  }
}

// POST create new announcement
export async function POST(request: NextRequest) {
  const admin = checkAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      title,
      content,
      priority = 'NORMAL',
      category = 'General',
      targetRole = 'ALL',
      targetSchoolId = null,
      authorName = 'Diocese Administration',
      attachmentUrl = null,
      attachmentType = null,
      attachmentName = null,
      isPinned = false,
      expiresAt = null,
    } = body

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Announcement message content is required' }, { status: 400 })
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        priority: priority as any,
        category: category.trim(),
        targetRole: targetRole as any,
        targetSchoolId: targetSchoolId || null,
        authorName: authorName.trim() || 'Diocese Administration',
        attachmentUrl: attachmentUrl || null,
        attachmentType: attachmentType || null,
        attachmentName: attachmentName || null,
        isPinned: Boolean(isPinned),
        isActive: true,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
      include: {
        school: {
          select: { id: true, name: true },
        },
      },
    })

    // Log the audit event
    await prisma.auditLog.create({
      data: {
        userId: admin.userId,
        action: 'CREATE',
        resourceType: 'Announcement',
        resourceId: announcement.id,
        description: `Created announcement: "${announcement.title}" (${announcement.targetRole}, ${announcement.priority})`,
      },
    }).catch(() => {}) // non-blocking

    return NextResponse.json(
      { message: 'Announcement published successfully', announcement },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Admin announcement creation error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to publish announcement' },
      { status: 500 }
    )
  }
}
