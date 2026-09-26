import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...')

  // Create admin user
  const adminHash = await bcrypt.hash('Admin@123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@rcmschools.in' },
    update: {},
    create: {
      email: 'admin@rcmschools.in',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
    },
  })
  console.log('✅ Admin user:', admin.email)

  // Create blocks A through K
  const blockNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']
  const blocks: any[] = []
  for (const name of blockNames) {
    const block = await prisma.block.upsert({
      where: { name },
      update: {},
      create: { name, description: `Block ${name} - Vellore District` },
    })
    blocks.push(block)
    console.log(`✅ Block ${name}`)
  }

  // Create sample schools for Block A
  const blockA = blocks[0]
  const schools = [
    { name: 'RCM Higher Secondary School, Vellore', udiseCode: '33240100101' },
    { name: 'RCM Middle School, Katpadi', udiseCode: '33240100102' },
    { name: 'RCM Primary School, Anaicut', udiseCode: '33240100103' },
  ]

  for (const s of schools) {
    await prisma.school.upsert({
      where: { udiseCode: s.udiseCode },
      update: {},
      create: {
        blockId: blockA.id,
        name: s.name,
        udiseCode: s.udiseCode,
        latitude: 12.9165 + Math.random() * 0.1,
        longitude: 79.1325 + Math.random() * 0.1,
        attendanceRadius: 100,
      },
    })
    console.log(`✅ School: ${s.name}`)
  }

  // Default settings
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
  console.log('✅ Settings seeded')

  console.log('\n🎉 Seeding complete!')
  console.log('---')
  console.log('Admin login: admin@rcmschools.in / Admin@123')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
