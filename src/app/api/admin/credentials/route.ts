import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { z } from 'zod'
import { DEMO_TEACHERS, DEMO_HEADMASTERS } from '@/lib/demo-data'

const createCredentialSchema = z.object({
  role: z.enum(['TEACHER', 'HEADMASTER', 'ADMIN']),
  email: z.string().min(3),
  password: z.string().min(6),
  name: z.string().min(1),
  phone: z.string().optional(),
  schoolId: z.string().optional(),
  designation: z.string().optional(),
  qualification: z.string().optional(),
})

const updateCredentialSchema = z.object({
  userId: z.string().min(1),
  newPassword: z.string().min(6).optional().or(z.literal('')),
  email: z.string().min(3).optional(),
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  schoolId: z.string().optional(),
  isActive: z.boolean().optional(),
})

// GET /api/admin/credentials
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const roleFilter = searchParams.get('role')
    const blockId = searchParams.get('blockId') || ''
    const schoolId = searchParams.get('schoolId') || ''
    const search = searchParams.get('search') || ''

    try {
      const where: any = {}
      if (roleFilter) {
        where.role = roleFilter
      } else {
        where.role = { in: ['TEACHER', 'HEADMASTER', 'ADMIN'] }
      }

      const andConditions: any[] = []

      if (schoolId) {
        andConditions.push({
          OR: [
            { teacher: { assignments: { some: { isCurrent: true, schoolId } } } },
            { headmaster: { schoolId } },
          ],
        })
      } else if (blockId) {
        andConditions.push({
          OR: [
            { teacher: { assignments: { some: { isCurrent: true, school: { blockId } } } } },
            { headmaster: { school: { blockId } } },
          ],
        })
      }

      if (search) {
        const q = search.trim()
        andConditions.push({
          OR: [
            { email: { contains: q, mode: 'insensitive' } },
            { teacher: { name: { contains: q, mode: 'insensitive' } } },
            { headmaster: { name: { contains: q, mode: 'insensitive' } } },
            { teacher: { phone: { contains: q, mode: 'insensitive' } } },
            { headmaster: { phone: { contains: q, mode: 'insensitive' } } },
            { teacher: { employeeId: { contains: q, mode: 'insensitive' } } },
            { headmaster: { employeeId: { contains: q, mode: 'insensitive' } } },
          ],
        })
      }

      if (andConditions.length > 0) {
        where.AND = andConditions
      }

      const users = await prisma.user.findMany({
        where,
        include: {
          teacher: {
            include: {
              assignments: {
                where: { isCurrent: true },
                include: {
                  school: {
                    select: { id: true, name: true, block: { select: { id: true, name: true } } },
                  },
                },
              },
            },
          },
          headmaster: {
            include: {
              school: {
                select: { id: true, name: true, block: { select: { id: true, name: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      const credentials = users.map((u) => {
        const isTeacher = u.role === 'TEACHER'
        const isHeadmaster = u.role === 'HEADMASTER'
        const name = isTeacher
          ? u.teacher?.name
          : isHeadmaster
          ? u.headmaster?.name
          : 'Administrator'
        const phone = isTeacher
          ? u.teacher?.phone
          : isHeadmaster
          ? u.headmaster?.phone
          : '—'
        const school = isTeacher
          ? u.teacher?.assignments[0]?.school
          : isHeadmaster
          ? u.headmaster?.school
          : null

        return {
          userId: u.id,
          email: u.email,
          role: u.role,
          name: name || (u.email.split('@')[0]),
          phone: phone || '—',
          schoolName: school?.name || (u.role === 'ADMIN' ? 'District Head Office' : 'Unassigned'),
          blockName: school?.block?.name || (u.role === 'ADMIN' ? 'Central' : '—'),
          blockId: school?.block?.id || '',
          schoolId: school?.id || '',
          photoUrl: isTeacher ? u.teacher?.photoUrl || null : null,
          issuedPassword: u.role !== 'ADMIN' ? u.issuedPassword || null : null,
          isActive: u.isActive,
          lastLoginAt: u.lastLoginAt,
          createdAt: u.createdAt,
        }
      })

      return NextResponse.json({ credentials })
    } catch (dbError: any) {
      console.error('Credentials GET DB error, using fallback:', dbError)
      // Fallback for Demo Mode if DB offline
      const demoList = [
        ...DEMO_HEADMASTERS.map((h, idx) => ({
          userId: 'user-hm-' + idx,
          email: h.user.email,
          role: 'HEADMASTER' as const,
          name: h.name,
          phone: h.phone,
          schoolName: h.school.name,
          blockName: h.school.block.name,
          schoolId: 'school-' + (idx + 1),
          isActive: h.isActive,
          lastLoginAt: h.user.lastLoginAt,
          createdAt: new Date().toISOString(),
        })),
        ...DEMO_TEACHERS.map((t, idx) => ({
          userId: 'user-teach-' + idx,
          email: `teacher.${t.name.toLowerCase().replace(/[^a-z]/g, '')}@rcmschools.in`,
          role: 'TEACHER' as const,
          name: t.name,
          phone: t.phone,
          schoolName: t.assignments[0]?.school.name || 'Unassigned',
          blockName: t.assignments[0]?.school.block.name || 'A',
          schoolId: 'school-1',
          isActive: t.isActive,
          lastLoginAt: idx === 0 ? new Date().toISOString() : null,
          createdAt: new Date().toISOString(),
        })),
      ]

      let filtered = demoList
      if (roleFilter) filtered = filtered.filter((c) => c.role === roleFilter)
      if (search) {
        const q = search.toLowerCase()
        filtered = filtered.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      }

      return NextResponse.json({ credentials: filtered })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/credentials
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = createCredentialSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { role, email, password, name, phone, schoolId, designation, qualification } = parsed.data
    const normalizedEmail = email.trim().toLowerCase()

    // 1. Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })
    if (existingUser) {
      return NextResponse.json(
        { error: `An account with User ID / Email "${normalizedEmail}" already exists. Please choose a different User ID or use Reset Password.` },
        { status: 409 }
      )
    }

    const passwordHash = await hashPassword(password)
    const adminUserId = request.headers.get('x-user-id')

    // 2. Perform transactional creation in Supabase
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          issuedPassword: role !== 'ADMIN' ? password : null,
          role,
        },
      })

      if (role === 'HEADMASTER') {
        if (!schoolId) {
          throw new Error('Please select an assigned school for the Headmaster.')
        }

        // Check if school already has an existing headmaster record
        const existingHm = await tx.headmaster.findUnique({
          where: { schoolId },
        })

        if (existingHm) {
          // Reassign or update existing headmaster record to the new user
          await tx.headmaster.update({
            where: { schoolId },
            data: {
              userId: user.id,
              name,
              phone: phone || existingHm.phone,
              qualification: qualification || existingHm.qualification,
            },
          })
        } else {
          await tx.headmaster.create({
            data: {
              userId: user.id,
              name,
              phone: phone || null,
              schoolId,
              qualification: qualification || null,
            },
          })
        }
      } else if (role === 'TEACHER') {
        // Generate unique employee ID
        const empCode = 'EMP' + Date.now().toString().slice(-6)
        const teacher = await tx.teacher.create({
          data: {
            userId: user.id,
            name,
            phone: phone || '0000000000',
            employeeId: empCode,
            gender: 'MALE',
            designation: designation || 'Teacher',
            qualification: qualification || 'B.Ed',
          },
        })

        if (schoolId) {
          await tx.teacherAssignment.create({
            data: {
              teacherId: teacher.id,
              schoolId,
              isCurrent: true,
            },
          })
        }
      }

      return user
    })

    if (adminUserId) {
      await prisma.auditLog.create({
        data: {
          userId: adminUserId,
          action: 'CREATE',
          resourceType: 'UserCredentials',
          resourceId: result.id,
          description: `Admin created ${role} credentials for ${normalizedEmail} (${name})`,
        },
      }).catch(() => {})
    }

    return NextResponse.json({ success: true, user: result }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating user credentials:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A credential with this email, phone, or school assignment already exists.' },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: error.message || 'Failed to create credentials' }, { status: 500 })
  }
}

// PATCH /api/admin/credentials
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = updateCredentialSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const { userId, newPassword, email, name, phone, schoolId, isActive } = parsed.data

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { teacher: true, headmaster: true },
    })

    if (!existingUser) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    const userData: any = {}
    if (newPassword && newPassword.trim().length >= 6) {
      userData.passwordHash = await hashPassword(newPassword)
      if (existingUser.role !== 'ADMIN') {
        userData.issuedPassword = newPassword
      }
    }
    if (typeof isActive === 'boolean') {
      userData.isActive = isActive
    }
    if (email && email.trim()) {
      const normalizedEmail = email.trim().toLowerCase()
      if (normalizedEmail !== existingUser.email) {
        const dup = await prisma.user.findUnique({ where: { email: normalizedEmail } })
        if (dup) {
          return NextResponse.json(
            { error: `Email "${normalizedEmail}" is already used by another account.` },
            { status: 409 }
          )
        }
        userData.email = normalizedEmail
      }
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: userData,
        })
      }

      if (existingUser.role === 'TEACHER' && existingUser.teacher) {
        const teacherUpdate: any = {}
        if (name !== undefined) teacherUpdate.name = name.trim()
        if (phone !== undefined) teacherUpdate.phone = phone.trim() || '0000000000'
        if (typeof isActive === 'boolean') teacherUpdate.isActive = isActive

        if (Object.keys(teacherUpdate).length > 0) {
          await tx.teacher.update({
            where: { id: existingUser.teacher.id },
            data: teacherUpdate,
          })
        }

        if (schoolId !== undefined) {
          await tx.teacherAssignment.updateMany({
            where: { teacherId: existingUser.teacher.id, isCurrent: true },
            data: { isCurrent: false, relievedAt: new Date() },
          })
          if (schoolId) {
            await tx.teacherAssignment.create({
              data: {
                teacherId: existingUser.teacher.id,
                schoolId,
                isCurrent: true,
              },
            })
          }
        }
      } else if (existingUser.role === 'HEADMASTER' && existingUser.headmaster) {
        const hmUpdate: any = {}
        if (name !== undefined) hmUpdate.name = name.trim()
        if (phone !== undefined) hmUpdate.phone = phone.trim() || null
        if (typeof isActive === 'boolean') hmUpdate.isActive = isActive
        if (schoolId) hmUpdate.schoolId = schoolId

        if (Object.keys(hmUpdate).length > 0) {
          await tx.headmaster.update({
            where: { id: existingUser.headmaster.id },
            data: hmUpdate,
          })
        }
      }
    })

    return NextResponse.json({ success: true, message: 'Credentials updated successfully' })
  } catch (error: any) {
    console.error('Error updating credentials:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Another account already uses that email or school headmaster assignment.' },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: error.message || 'Failed to update credentials' }, { status: 500 })
  }
}

// DELETE /api/admin/credentials?userId=...
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true },
    })

    if (!existingUser) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    if (existingUser.role === 'ADMIN') {
      return NextResponse.json(
        { error: 'Super Admin accounts cannot be deleted.' },
        { status: 400 }
      )
    }

    await prisma.user.delete({
      where: { id: userId },
    })

    const adminUserId = request.headers.get('x-user-id')
    if (adminUserId) {
      await prisma.auditLog.create({
        data: {
          userId: adminUserId,
          action: 'DELETE',
          resourceType: 'UserCredentials',
          resourceId: userId,
          description: `Admin deleted ${existingUser.role} login credential (${existingUser.email})`,
        },
      }).catch(() => {})
    }

    return NextResponse.json({ success: true, message: 'Credential deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting credential:', error)
    return NextResponse.json({ error: error.message || 'Failed to delete credential' }, { status: 500 })
  }
}

