import 'server-only'
import { db } from '@/lib/db'
import type { NextRequest } from 'next/server'

/**
 * Server-only privileged helpers: audit-log writer + login lockout.
 * Kept separate from permissions.ts (which is shared with client code) so we
 * can safely import 'server-only' + the Prisma client here without leaking
 * them into client bundles.
 */

/* ------------------------------ Audit logging ------------------------------ */

export async function writeAudit(entry: {
  actorId?: string | null
  actorEmail?: string
  actorRole?: string
  action: string
  targetType?: string
  target?: string
  summary?: string
  metadata?: Record<string, unknown>
  req?: NextRequest | null
}): Promise<void> {
  try {
    const ip = entry.req
      ? (entry.req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
         entry.req.headers.get('x-real-ip') ||
         undefined)
      : undefined
    await db.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail ?? '',
        actorRole: entry.actorRole ?? '',
        action: entry.action,
        targetType: entry.targetType ?? '',
        target: entry.target ?? '',
        summary: entry.summary ?? '',
        metadata: JSON.stringify(entry.metadata ?? {}),
        ip,
      },
    })
  } catch {
    // Audit logging must never break the request it's auditing.
  }
}

/* ------------------------------ Login lockout ------------------------------ */

const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MINUTES = 15

export function isLocked(user: { lockedUntil: Date | null }): boolean {
  if (!user.lockedUntil) return false
  return new Date(user.lockedUntil).getTime() > Date.now()
}

export function lockoutRemainingMs(user: { lockedUntil: Date | null }): number {
  if (!user.lockedUntil) return 0
  return Math.max(0, new Date(user.lockedUntil).getTime() - Date.now())
}

/** Record a failed login attempt; locks the account if threshold reached. */
export async function recordFailedLogin(userId: string): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId } })
  if (!user) return
  const attempts = user.failedLoginAttempts + 1
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    await db.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: attempts, lockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000) },
    })
  } else {
    await db.user.update({ where: { id: userId }, data: { failedLoginAttempts: attempts } })
  }
}

/** Clear failed-login counters on a successful login. */
export async function recordSuccessfulLogin(userId: string): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  })
}
