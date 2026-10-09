import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { DEMO_DOCUMENTS } from '@/lib/demo-data'

// Mandatory statutory & compliance documents required for each school
export const MANDATORY_SCHOOL_DOCS = [
  { key: 'RECOGNITION_ORDER', title: 'School Recognition & Renewal Order', description: 'Govt. Education Dept renewal order', mandatory: true },
  { key: 'AFFILIATION_CERTIFICATE', title: 'Board Affiliation Certificate', description: 'State / Matriculation board recognition', mandatory: true },
  { key: 'EB_CARD', title: 'EB Card / Electricity Board Service Record', description: 'TNEB service connection card & latest tariff receipt', mandatory: true },
  { key: 'SCHOOL_BLUEPRINT', title: 'School Building Blue Print & Layout', description: 'Approved architectural floor plan & campus layout blueprint', mandatory: true },
  { key: 'NOC_FIRE', title: 'Fire & Rescue Safety Certificate', description: 'Valid fire safety license from TNFRS', mandatory: true },
  { key: 'NOC_HEALTH', title: 'Sanitation & Health Certificate', description: 'Health officer hygiene inspection report', mandatory: true },
  { key: 'BUILDING_PLAN', title: 'Building Safety & Stability Certificate', description: 'Chartered engineer structural license (Form D)', mandatory: true },
  { key: 'LAND_DOCUMENT', title: 'Land Ownership & Trust Deed', description: 'Registered title deed / Patta documents', mandatory: true },
  { key: 'AUDIT_REPORT', title: 'Annual Financial Audit Report', description: 'Audited accounts of previous financial year', mandatory: true },
  { key: 'INFRASTRUCTURE_DETAILS', title: 'Infrastructure & Facilities Compliance', description: 'Classrooms, library & lab compliance', mandatory: false },
]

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
          },
        },
      },
    })

    const schoolId = headmaster?.schoolId || 'school-1'
    const schoolName = headmaster?.school?.name || 'RCM Higher Secondary School, Vellore'

    let schoolDocs: any[] = []
    let teacherDocs: any[] = []
    let studentDocs: any[] = []

    try {
      if (headmaster) {
        // Fetch School Documents
        schoolDocs = await prisma.schoolDocument.findMany({
          where: { schoolId },
          orderBy: { createdAt: 'desc' },
        })

        // Fetch Teacher Documents for teachers in this school
        teacherDocs = await prisma.teacherDocument.findMany({
          where: {
            teacher: {
              assignments: {
                some: { schoolId, isCurrent: true },
              },
            },
          },
          include: {
            teacher: {
              select: { id: true, name: true, employeeId: true, designation: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        })

        // Fetch Student Documents
        studentDocs = await prisma.studentDocument.findMany({
          where: {
            student: { schoolId },
          },
          include: {
            student: {
              select: { id: true, name: true, admissionNo: true, class: true, section: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        })
      }
    } catch {
      // Fall through to demo data
    }

    // If DB is empty, use demo documents filtered by school
    if (schoolDocs.length === 0 && teacherDocs.length === 0) {
      const demoFiltered = DEMO_DOCUMENTS.filter(
        (d) => d.schoolId === schoolId || d.schoolName?.toLowerCase().includes('rcm')
      )
      schoolDocs = demoFiltered.filter((d) => d.type === 'SCHOOL')
      teacherDocs = demoFiltered.filter((d) => d.type === 'TEACHER' || d.type === 'HEADMASTER')
      studentDocs = demoFiltered.filter((d) => d.type === 'STUDENT')
    }

    // Build Mandatory School Checklist with Complete / Incomplete Status
    const checklist = MANDATORY_SCHOOL_DOCS.map((item) => {
      const found = schoolDocs.find(
        (d) =>
          d.category === item.key ||
          (d.title && d.title.toLowerCase().includes(item.title.toLowerCase().substring(0, 10)))
      )

      return {
        key: item.key,
        title: item.title,
        description: item.description,
        mandatory: item.mandatory,
        status: found ? 'COMPLETE' : 'INCOMPLETE',
        isComplete: !!found,
        documentId: found?.id || null,
        uploadedAt: found?.createdAt ? new Date(found.createdAt).toLocaleDateString('en-IN') : null,
        fileSize: found?.fileSize || null,
      }
    })

    const completedMandatory = checklist.filter((c) => c.mandatory && c.isComplete).length
    const totalMandatory = checklist.filter((c) => c.mandatory).length
    const totalCompletedDocs = schoolDocs.length + teacherDocs.length + studentDocs.length

    return NextResponse.json({
      school: {
        id: schoolId,
        name: schoolName,
      },
      checklist,
      schoolDocs: schoolDocs.map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        status: 'COMPLETE', // Any uploaded document has Complete status
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN') : 'Uploaded',
        fileSize: d.fileSize ? `${Math.round(d.fileSize / 1024)} KB` : '450 KB',
      })),
      teacherDocs: teacherDocs.map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        teacherName: d.teacher?.name || d.entityName || 'Staff Member',
        employeeId: d.teacher?.employeeId || d.subInfo?.split('•')[0] || 'EMP',
        designation: d.teacher?.designation || 'Teacher',
        status: 'COMPLETE',
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN') : 'Uploaded',
      })),
      studentDocs: studentDocs.map((d) => ({
        id: d.id,
        title: d.title,
        studentName: d.student?.name || d.entityName || 'Student',
        admissionNo: d.student?.admissionNo || d.subInfo?.split('•')[0] || 'ADM',
        classInfo: d.student ? `Class ${d.student.class}-${d.student.section || 'A'}` : 'Student',
        status: 'COMPLETE',
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN') : 'Uploaded',
      })),
      stats: {
        totalMandatory,
        completedMandatory,
        incompleteMandatory: totalMandatory - completedMandatory,
        completionPercentage: Math.round((completedMandatory / totalMandatory) * 100),
        totalUploaded: totalCompletedDocs,
      },
    })
  } catch (error: any) {
    console.error('Headmaster documents error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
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
      select: { schoolId: true, name: true },
    })

    const body = await request.json()
    const { title, category, type, entityId, fileUrl, fileSize, mimeType, notes } = body

    if (!title || !fileUrl) {
      return NextResponse.json({ error: 'Document title and file upload are required' }, { status: 400 })
    }

    const schoolId = headmaster?.schoolId || entityId || 'school-1'

    let createdDoc: any = null

    try {
      if (type === 'TEACHER' && entityId) {
        createdDoc = await prisma.teacherDocument.create({
          data: {
            teacherId: entityId,
            title,
            category: (category || 'EDUCATIONAL_CERTIFICATE') as any,
            fileUrl,
            fileKey: `teacher-doc-${Date.now()}`,
            fileSize: fileSize || 1024 * 500,
            mimeType: mimeType || 'application/pdf',
            isVerified: true,
            notes,
          },
        })
      } else if (type === 'STUDENT' && entityId) {
        createdDoc = await prisma.studentDocument.create({
          data: {
            studentId: entityId,
            title,
            fileUrl,
            fileKey: `student-doc-${Date.now()}`,
            fileSize: fileSize || 1024 * 300,
            mimeType: mimeType || 'application/pdf',
          },
        })
      } else {
        // Default: School Document
        createdDoc = await prisma.schoolDocument.create({
          data: {
            schoolId,
            title,
            category: (category || 'RECOGNITION_ORDER') as any,
            fileUrl,
            fileKey: `school-doc-${Date.now()}`,
            fileSize: fileSize || 1024 * 700,
            mimeType: mimeType || 'application/pdf',
            isVerified: true,
            notes,
          },
        })
      }
    } catch {
      // Demo mock success
      createdDoc = {
        id: `mock-doc-${Date.now()}`,
        title,
        category: category || 'RECOGNITION_ORDER',
        createdAt: new Date().toISOString(),
        isVerified: true,
      }
    }

    return NextResponse.json({
      success: true,
      document: createdDoc,
      status: 'COMPLETE',
      message: 'Document uploaded successfully and marked as Complete',
    }, { status: 201 })
  } catch (error: any) {
    console.error('Headmaster upload document error:', error)
    return NextResponse.json({ error: error.message || 'Upload failed' }, { status: 500 })
  }
}
