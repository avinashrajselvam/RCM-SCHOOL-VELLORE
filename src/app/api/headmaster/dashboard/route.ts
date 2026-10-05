import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token)
    if (!payload || payload.role !== 'HEADMASTER') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const headmaster = await prisma.headmaster.findUnique({
      where: { userId: payload.userId },
      include: {
        school: {
          include: {
            block: true,
            _count: { select: { students: true, teachers: true, schoolDocuments: true } },
          },
        },
        user: { select: { email: true } },
      },
    })

    if (!headmaster || !headmaster.school) {
      return NextResponse.json({ error: 'Headmaster record or school assignment not found' }, { status: 404 })
    }

    const schoolId = headmaster.schoolId
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Fetch all teachers currently assigned to this school
    const assignments = await prisma.teacherAssignment.findMany({
      where: { schoolId, isCurrent: true },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            employeeId: true,
            designation: true,
            qualification: true,
            phone: true,
            altPhone: true,
            gender: true,
            photoUrl: true,
            fatherName: true,
            motherName: true,
            dateOfBirth: true,
            dateOfJoining: true,
            dateOfRetirement: true,
            permanentAddress: true,
            presentAddress: true,
            pincode: true,
            aadhaarNumber: true,
            panNumber: true,
            bankAccountNo: true,
            bankName: true,
            ifscCode: true,
            subjectSpecialization: true,
            experienceYears: true,
            serviceType: true,
            salaryGrade: true,
            isActive: true,
            user: { select: { email: true } },
            documents: {
              select: {
                id: true,
                title: true,
                category: true,
                fileUrl: true,
                isVerified: true,
                createdAt: true,
              },
            },
            _count: { select: { documents: true } },
          },
        },
      },
      orderBy: { teacher: { name: 'asc' } },
    })

    // Fetch today's attendances for this school
    const attendances = await prisma.attendance.findMany({
      where: {
        schoolId,
        date: { gte: today, lt: tomorrow },
      },
      include: {
        teacher: { select: { id: true, name: true } },
      },
    })

    const attendanceMap = new Map(attendances.map((a) => [a.teacherId, a]))

    const staffList = assignments.map((a) => {
      const record = attendanceMap.get(a.teacher.id)
      return {
        teacherId: a.teacher.id,
        name: a.teacher.name,
        employeeId: a.teacher.employeeId,
        designation: a.teacher.designation || 'Teacher',
        qualification: a.teacher.qualification || 'B.Ed',
        phone: a.teacher.phone,
        altPhone: a.teacher.altPhone || null,
        email: a.teacher.user?.email || null,
        gender: a.teacher.gender || 'MALE',
        photoUrl: a.teacher.photoUrl || null,
        fatherName: a.teacher.fatherName || null,
        motherName: a.teacher.motherName || null,
        dateOfBirth: a.teacher.dateOfBirth ? a.teacher.dateOfBirth.toISOString() : null,
        dateOfJoining: a.teacher.dateOfJoining ? a.teacher.dateOfJoining.toISOString() : null,
        dateOfRetirement: a.teacher.dateOfRetirement ? a.teacher.dateOfRetirement.toISOString() : null,
        permanentAddress: a.teacher.permanentAddress || null,
        presentAddress: a.teacher.presentAddress || null,
        pincode: a.teacher.pincode || null,
        aadhaarNumber: a.teacher.aadhaarNumber || null,
        panNumber: a.teacher.panNumber || null,
        bankAccountNo: a.teacher.bankAccountNo || null,
        bankName: a.teacher.bankName || null,
        ifscCode: a.teacher.ifscCode || null,
        isActive: a.teacher.isActive,
        subject: a.teacher.subjectSpecialization || 'General',
        experienceYears: a.teacher.experienceYears ?? null,
        serviceType: a.teacher.serviceType || 'Permanent',
        salaryGrade: a.teacher.salaryGrade || null,
        documentCount: a.teacher._count.documents,
        documents: (a.teacher.documents || []).map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          fileUrl: d.fileUrl,
          isVerified: d.isVerified,
          createdAt: d.createdAt.toISOString().split('T')[0],
        })),
        attendanceId: record?.id || null,
        status: record ? record.status : 'NOT_MARKED',
        checkInTime: record?.checkInTime
          ? new Date(record.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : null,
        checkOutTime: record?.checkOutTime
          ? new Date(record.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : null,
        distance: record?.distance ?? null,
        isWithinRadius: record?.isWithinRadius ?? null,
        notes: record?.notes ?? null,
      }
    })

    const stats = {
      totalTeachers: staffList.length,
      presentToday: staffList.filter((s) => s.status === 'PRESENT').length,
      absentToday: staffList.filter((s) => s.status === 'ABSENT').length,
      lateToday: staffList.filter((s) => s.status === 'LATE').length,
      leaveToday: staffList.filter((s) => s.status === 'LEAVE').length,
      notMarkedToday: staffList.filter((s) => s.status === 'NOT_MARKED').length,
      totalStudents: headmaster.school._count.students,
      totalDocuments: headmaster.school._count.schoolDocuments,
    }

    return NextResponse.json({
      headmaster: {
        id: headmaster.id,
        name: headmaster.name,
        employeeId: headmaster.employeeId,
        email: headmaster.user.email,
        phone: headmaster.phone,
      },
      school: {
        id: headmaster.school.id,
        name: headmaster.school.name,
        udiseCode: headmaster.school.udiseCode,
        address: headmaster.school.address,
        pincode: headmaster.school.pincode,
        phone: headmaster.school.phone,
        email: headmaster.school.email,
        attendanceRadius: headmaster.school.attendanceRadius,
        latitude: headmaster.school.latitude,
        longitude: headmaster.school.longitude,
        blockName: headmaster.school.block.name,
      },
      stats,
      staffList,
      date: today.toISOString().split('T')[0],
    })
  } catch (error: any) {
    console.error('Headmaster dashboard error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
