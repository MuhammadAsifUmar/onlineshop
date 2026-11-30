import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Disable query logging — it's the #1 dev-mode perf killer (every query logs
// to stdout, which in Turbopack dev mode adds 50-100ms per request). Turn it
// back on only when explicitly debugging with DEBUG_PRISMA=true.
const log: any = process.env.DEBUG_PRISMA === 'true' ? ['query'] : []

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log,
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db