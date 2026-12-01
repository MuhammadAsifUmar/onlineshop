import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * GET /api/health — health check + readiness probe.
 * Returns 200 if the app is healthy (DB reachable), 503 otherwise.
 * Used by Vercel/orchestration for health checks + monitoring.
 */
export async function GET() {
  try {
    // Quick DB ping — if this fails, the app is not ready.
    await db.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'marketplace-api',
      version: '1.0.0',
      database: 'connected',
    })
  } catch (e: any) {
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'marketplace-api',
      error: 'Database connection failed',
    }, { status: 503 })
  }
}
