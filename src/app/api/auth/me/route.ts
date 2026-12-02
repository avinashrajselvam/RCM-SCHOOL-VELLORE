import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        twoFactorEnabled: true,
        lastLoginAt: true,
        headmaster: {
          select: {
            id: true,
            name: true,
            schoolId: true,
            school: { select: { id: true, name: true, latitude: true, longitude: true, attendanceRadius: true } },
          },
        },
        teacher: {
          select: {
            id: true,
            name: true,
            employeeId: true,
            ifhrmsId: true,
            designation: true,
            qualification: true,
            subjectSpecialization: true,
            experienceYears: true,
            phone: true,
            altPhone: true,
            photoUrl: true,
            gender: true,
            fatherName: true,
            motherName: true,
            religion: true,
            caste: true,
            community: true,
            maritalStatus: true,
            dateOfBirth: true,
            dateOfJoining: true,
            dateOfRetirement: true,
            presentAddress: true,
            permanentAddress: true,
            pincode: true,
            aadhaarNumber: true,
            panNumber: true,
            bankAccountNo: true,
            bankName: true,
            ifscCode: true,
            assignments: {
              where: { isCurrent: true },
              select: {
                school: {
                  select: {
                    id: true,
                    name: true,
                    udiseCode: true,
                    address: true,
                    phone: true,
                    email: true,
                    latitude: true,
                    longitude: true,
                    attendanceRadius: true,
                    block: { select: { id: true, name: true } },
                    teachers: {
                      where: { isCurrent: true },
                      select: {
                        teacher: {
                          select: {
                            id: true,
                            name: true,
                            employeeId: true,
                            designation: true,
                            photoUrl: true,
                          },
                        },
                      },
                    },
                    headmaster: {
                      select: {
                        id: true,
                        name: true,
                        phone: true,
                        employeeId: true,
                      },
                    },
                  },
                },
              },
            },
            documents: {
              select: {
                id: true,
                title: true,
                category: true,
                fileUrl: true,
                fileSize: true,
                isVerified: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    })

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'User not found or inactive' }, { status: 401 })
    }

    return NextResponse.json(
      { user },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    )
  } catch (error) {
    console.error('Auth me error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
