import 'dotenv/config'
import { PrismaClient, Gender } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const isSupabase = process.env.DATABASE_URL?.includes('supabase.co') || process.env.DATABASE_URL?.includes('pooler.supabase.com')
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
})
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...')

  // 1. Create Admin User
  const adminHash = await bcrypt.hash('Admin@123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@rcmschools.in' },
    update: { passwordHash: adminHash },
    create: {
      email: 'admin@rcmschools.in',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
    },
  })
  console.log('✅ Admin user:', admin.email)

  // 2. Create Blocks A through K
  const blockNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']
  const blocks: any[] = []
  for (const name of blockNames) {
    const block = await prisma.block.upsert({
      where: { name },
      update: {},
      create: { name, description: `Block ${name} - Vellore District` },
    })
    blocks.push(block)
  }
  console.log('✅ Blocks A through K created')

  // 3. Create Sample Schools for Block A
  const blockA = blocks[0]
  const sampleSchools = [
    { name: 'RCM Higher Secondary School, Vellore', udiseCode: '33240100101' },
    { name: 'RCM Middle School, Katpadi', udiseCode: '33240100102' },
    { name: 'RCM Primary School, Anaicut', udiseCode: '33240100103' },
  ]

  const createdSchools: any[] = []
  for (const s of sampleSchools) {
    const sc = await prisma.school.upsert({
      where: { udiseCode: s.udiseCode },
      update: {},
      create: {
        blockId: blockA.id,
        name: s.name,
        udiseCode: s.udiseCode,
        latitude: 12.9165,
        longitude: 79.1325,
        attendanceRadius: 150,
      },
    })
    createdSchools.push(sc)
    console.log(`✅ School: ${sc.name}`)
  }

  // 4. Create Teacher User & Profile
  const teacherHash = await bcrypt.hash('Teacher@123', 12)
  const teacherUser = await prisma.user.upsert({
    where: { email: 'teacher@rcmschools.in' },
    update: { passwordHash: teacherHash },
    create: {
      email: 'teacher@rcmschools.in',
      passwordHash: teacherHash,
      role: 'TEACHER',
      isActive: true,
    },
  })

  const teacher = await prisma.teacher.upsert({
    where: { userId: teacherUser.id },
    update: {},
    create: {
      userId: teacherUser.id,
      employeeId: 'TCH-2024-001',
      name: 'Mrs. Mary Priya',
      gender: Gender.FEMALE,
      phone: '9876543210',
      designation: 'B.T. Assistant (Mathematics)',
      qualification: 'M.Sc., B.Ed.',
      subjectSpecialization: 'Mathematics',
      experienceYears: 7,
      serviceType: 'Permanent',
    },
  })

  // Assign Teacher to School 1
  await prisma.teacherAssignment.upsert({
    where: { id: `assign-${teacher.id}` },
    update: {},
    create: {
      id: `assign-${teacher.id}`,
      teacherId: teacher.id,
      schoolId: createdSchools[0].id,
      isCurrent: true,
      assignedAt: new Date(),
    },
  })
  console.log('✅ Teacher created: teacher@rcmschools.in / Teacher@123')

  // 5. Create Headmaster User & Profile
  const hmHash = await bcrypt.hash('Headmaster@123', 12)
  const hmUser = await prisma.user.upsert({
    where: { email: 'headmaster@rcmschools.in' },
    update: { passwordHash: hmHash },
    create: {
      email: 'headmaster@rcmschools.in',
      passwordHash: hmHash,
      role: 'HEADMASTER',
      isActive: true,
    },
  })

  await prisma.headmaster.upsert({
    where: { userId: hmUser.id },
    update: {},
    create: {
      userId: hmUser.id,
      schoolId: createdSchools[0].id,
      name: 'Fr. Augustine Raj',
      employeeId: 'HM-2024-001',
      phone: '9876543211',
    },
  })
  console.log('✅ Headmaster created: headmaster@rcmschools.in / Headmaster@123')

  // 6. Create Sample Students with Rich Biodata for School 1
  const sampleStudents = [
    {
      admissionNo: 'ADM-2024-001',
      name: 'Aravind Kumar S',
      dateOfBirth: new Date('2010-05-14'),
      gender: Gender.MALE,
      class: '10',
      section: 'A',
      rollNo: '101',
      academicYear: '2024-2025',
      motherTongue: 'Tamil',
      religion: 'Christian',
      community: 'BC',
      aadharNumber: '4532 9871 1234',
      emis: '33240100101001',
      fatherName: 'Sundarraj M',
      motherName: 'Kavitha S',
      parentPhone: '9443219870',
      parentOccupation: 'Accountant',
      address: '14, Gandhi Nagar, Katpadi',
      pincode: '632007',
    },
    {
      admissionNo: 'ADM-2024-002',
      name: 'Sneha Fernandez',
      dateOfBirth: new Date('2011-08-22'),
      gender: Gender.FEMALE,
      class: '9',
      section: 'B',
      rollNo: '204',
      academicYear: '2024-2025',
      motherTongue: 'Tamil',
      religion: 'Christian',
      community: 'MBC',
      aadharNumber: '5621 8743 9012',
      emis: '33240100101002',
      fatherName: 'Joseph Fernandez',
      motherName: 'Anitha J',
      parentPhone: '9840123456',
      parentOccupation: 'Business',
      address: '22, Anna Salai, Vellore Fort Area',
      pincode: '632001',
    },
    {
      admissionNo: 'ADM-2024-003',
      name: 'Kavya Dharshini R',
      dateOfBirth: new Date('2012-03-10'),
      gender: Gender.FEMALE,
      class: '8',
      section: 'A',
      rollNo: '305',
      academicYear: '2024-2025',
      motherTongue: 'Tamil',
      religion: 'Hindu',
      community: 'BC',
      aadharNumber: '6743 2190 3456',
      emis: '33240100101003',
      fatherName: 'Ramesh Babu K',
      motherName: 'Shanthi R',
      parentPhone: '9789123450',
      parentOccupation: 'Government Employee',
      address: '7B, Officers Line, Vellore',
      pincode: '632001',
    },
    {
      admissionNo: 'ADM-2024-004',
      name: 'Mohamed Riyaz A',
      dateOfBirth: new Date('2010-11-28'),
      gender: Gender.MALE,
      class: '10',
      section: 'B',
      rollNo: '112',
      academicYear: '2024-2025',
      motherTongue: 'Urdu',
      religion: 'Muslim',
      community: 'BCM',
      aadharNumber: '7890 1234 5678',
      emis: '33240100101004',
      fatherName: 'Abdul Khader M',
      motherName: 'Fatima Begum',
      parentPhone: '9677890123',
      parentOccupation: 'Merchant',
      address: '45, Saidapet Big Mosque St, Vellore',
      pincode: '632012',
    },
    {
      admissionNo: 'ADM-2024-005',
      name: 'Daniel Victor J',
      dateOfBirth: new Date('2013-09-15'),
      gender: Gender.MALE,
      class: '7',
      section: 'A',
      rollNo: '401',
      academicYear: '2024-2025',
      motherTongue: 'Tamil',
      religion: 'Christian',
      community: 'SC',
      aadharNumber: '8901 2345 6789',
      emis: '33240100101005',
      fatherName: 'John Britto D',
      motherName: 'Stella Mary',
      parentPhone: '9566781234',
      parentOccupation: 'Electrician',
      address: '12, Church Street, Thorapadi',
      pincode: '632002',
    },
    {
      admissionNo: 'ADM-2024-006',
      name: 'Priyanka Devi M',
      dateOfBirth: new Date('2011-01-30'),
      gender: Gender.FEMALE,
      class: '9',
      section: 'A',
      rollNo: '201',
      academicYear: '2024-2025',
      motherTongue: 'Telugu',
      religion: 'Hindu',
      community: 'SC',
      aadharNumber: '9012 3456 7890',
      emis: '33240100101006',
      fatherName: 'Munusamy T',
      motherName: 'Latha M',
      parentPhone: '9444567890',
      parentOccupation: 'Driver',
      address: '5A, Rangapuram, Vellore',
      pincode: '632009',
    },
  ]

  for (const st of sampleStudents) {
    await prisma.student.upsert({
      where: { admissionNo: st.admissionNo },
      update: {},
      create: {
        ...st,
        schoolId: createdSchools[0].id,
      },
    })
  }
  console.log(`✅ Seeded ${sampleStudents.length} students with full biodata`)

  // 7. Default settings
  const settings = [
    { key: 'app_name', value: 'RCM Schools Vellore', label: 'Application Name', group: 'general' },
    { key: 'attendance_radius', value: '100', label: 'Default Attendance Radius (m)', group: 'attendance' },
    { key: 'doc_expiry_warning_days', value: '30', label: 'Document Expiry Warning (days)', group: 'documents' },
    { key: 'academic_year', value: '2024-2025', label: 'Current Academic Year', group: 'general' },
  ]

  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }

  console.log('\n🎉 Seeding complete!')
  console.log('---')
  console.log('Admin:      admin@rcmschools.in      / Admin@123')
  console.log('Teacher:    teacher@rcmschools.in    / Teacher@123')
  console.log('Headmaster: headmaster@rcmschools.in / Headmaster@123')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
