import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function normalizeConnectionString(rawUrl: string): string {
  // Fix unencoded '@' in password: postgresql://user:pass@word@host:port/db
  try {
    const match = rawUrl.match(/^(postgres(?:ql)?:\/\/)([^:]+):(.*)@([^@\/]+(?::\d+)?(?:\/.*)?)$/)
    if (match) {
      const [, protocol, user, pass, hostAndRest] = match
      return `${protocol}${encodeURIComponent(decodeURIComponent(user))}:${encodeURIComponent(decodeURIComponent(pass))}@${hostAndRest}`
    }
  } catch {
    // fallback to original
  }
  return rawUrl
}

function createPrismaClient() {
  const rawUrl = process.env.DATABASE_URL
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not defined.')
  }

  const connectionString = normalizeConnectionString(rawUrl)
  const isSupabase = connectionString.includes('supabase.co') || connectionString.includes('pooler.supabase.com')

  const pool = new Pool({
    connectionString,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    max: process.env.NODE_ENV === 'production' ? 10 : 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  })

  const adapter = new PrismaPg(pool)
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

globalForPrisma.prisma = prisma

