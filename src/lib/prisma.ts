import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function normalizeConnectionString(rawUrl: string): string {
  try {
    let url = rawUrl.trim()

    // 1. Fix unencoded '@' in password if present
    const match = url.match(/^(postgres(?:ql)?:\/\/)([^:]+):(.*)@([^@\/]+(?::\d+)?(?:\/.*)?)$/)
    if (match) {
      const [, protocol, user, pass, hostAndRest] = match
      url = `${protocol}${encodeURIComponent(decodeURIComponent(user))}:${encodeURIComponent(decodeURIComponent(pass))}@${hostAndRest}`
    }

    // 2. Convert direct Supabase host (db.[ref].supabase.co - IPv6 only) to Supabase Pooler (aws-0-ap-south-1.pooler.supabase.com:6543 - IPv4 enabled)
    // Vercel serverless environments cannot route to IPv6 direct hosts without the connection pooler.
    const directMatch = url.match(/^(postgres(?:ql)?:\/\/)([^:]+):([^@]+)@db\.([a-z0-9]+)\.supabase\.co(?::\d+)?(\/[^?]*)?(?:\?(.*))?$/i)
    if (directMatch) {
      const [, protocol, user, pass, projectRef, path = '/postgres'] = directMatch
      const poolerUser = user.includes('.') ? user : `${user}.${projectRef}`
      url = `${protocol}${poolerUser}:${pass}@aws-0-ap-south-1.pooler.supabase.com:6543${path}`
    }

    // 3. Remove sslmode query param to avoid libpq certificate verification overrides
    url = url.replace(/([?&])sslmode=[^&]+(&|$)/, '$1').replace(/\?$/, '')

    return url
  } catch {
    return rawUrl
  }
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

