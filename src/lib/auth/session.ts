/**
 * Self-contained marketplace auth — works with OR without Supabase.
 *
 * Strategy: a Prisma `User` table is the source of truth for roles + shop
 * ownership. Sessions are a single httpOnly cookie (`mp_uid`) holding the
 * signed user id (HMAC). Passwords are hashed with Node's scrypt.
 *
 *   super_admin → sees every shop, product, order, setting (the platform owner).
 *   shop_admin  → owns exactly one shop; scoped to that shop's data.
 *   customer    → a buyer (optional account; checkout works without one too).
 *
 * When Supabase Auth is later configured, the same Prisma Users can be linked
 * to Supabase identities and `getCurrentUser` will still resolve from this
 * table — only the credential endpoints become no-ops.
 */

import 'server-only'
import { cookies } from 'next/headers'
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'crypto'
import { db } from '@/lib/db'

const COOKIE_NAME = 'mp_uid'
// HMAC secret to sign the session cookie. Falls back to a sandbox default so
// the marketplace is usable before env vars are set — in production set a real
// secret in .env (MP_SESSION_SECRET).
const SECRET =
  process.env.MP_SESSION_SECRET ||
  'mp-marketplace-session-secret-change-in-production-9f3a7c1e'

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 30, // 30 days
  secure: process.env.NODE_ENV === 'production',
}

/* ------------------------------ Password hashing ------------------------------ */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const hashBuf = Buffer.from(hash, 'hex')
  const testBuf = scryptSync(password, salt, 64)
  if (hashBuf.length !== testBuf.length) return false
  return timingSafeEqual(hashBuf, testBuf)
}

/* ------------------------------ Cookie signing -------------------------------- */

function sign(value: string): string {
  const sig = createHmac('sha256', SECRET).update(value).digest('hex')
  return `${value}.${sig}`
}

function verify(signed: string): string | null {
  const idx = signed.lastIndexOf('.')
  if (idx < 1) return null
  const value = signed.slice(0, idx)
  const sig = signed.slice(idx + 1)
  const expected = createHmac('sha256', SECRET).update(value).digest('hex')
  try {
    const a = Buffer.from(sig, 'hex')
    const b = Buffer.from(expected, 'hex')
    if (a.length !== b.length) return null
    return timingSafeEqual(a, b) ? value : null
  } catch {
    return null
  }
}

/* ------------------------------ Session helpers ------------------------------- */

/** The signed-in user (or null). Read-safe; never throws. */
export async function getCurrentUser() {
  const store = await cookies()
  const raw = store.get(COOKIE_NAME)?.value
  if (!raw) return null
  const id = verify(raw)
  if (!id) return null
  const user = await db.user.findUnique({ where: { id } })
  if (!user || !user.isActive) return null
  return user
}

/** Return the user's owned shop if they are a shop_admin (or null). */
export async function getCurrentShop(user?: { id: string; role: string } | null) {
  const u = user ?? (await getCurrentUser())
  if (!u || u.role !== 'shop_admin') return null
  return db.shop.findFirst({ where: { ownerId: u.id } })
}

/** Require any signed-in user; throws a 401-shaped error otherwise. */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) throw new AuthError('Authentication required', 401)
  return user
}

/** Require the platform owner. */
export async function requireSuperAdmin() {
  const user = await requireUser()
  if (user.role !== 'super_admin') throw new AuthError('Super admin access required', 403)
  return user
}

/**
 * Require a signed-in user whose seller account is APPROVED.
 *   super_admin   → always allowed (no approval workflow).
 *   shop_admin    → must have status 'approved'. pending/rejected/suspended → 403.
 *   customer      → not an admin user → 403.
 * Returns the user.
 */
export async function requireApprovedUser() {
  const user = await requireUser()
  if (user.role === 'super_admin') return user
  if (user.role !== 'shop_admin') throw new AuthError('Seller or admin access required', 403)
  if (user.status !== 'approved') {
    const label =
      user.status === 'pending' ? 'Your seller account is pending approval'
      : user.status === 'rejected' ? 'Your seller application was rejected'
      : user.status === 'suspended' ? 'Your seller account has been suspended'
      : 'Your seller account is not active'
    throw new AuthError(label, 403)
  }
  return user
}

/** Require a shop owner (seller). Returns { user, shop }. */
export async function requireShopAdmin() {
  const user = await requireApprovedUser()
  if (user.role !== 'shop_admin' && user.role !== 'super_admin') {
    throw new AuthError('Shop admin access required', 403)
  }
  const shop =
    user.role === 'shop_admin'
      ? await db.shop.findFirst({ where: { ownerId: user.id } })
      : null
  return { user, shop }
}

/** Super admin OR the owner of `shopId`. Used to guard shop-scoped writes. */
export async function requireShopAccess(shopId: string) {
  const user = await requireApprovedUser()
  if (user.role === 'super_admin') return { user, authorized: true }
  if (user.role === 'shop_admin') {
    const shop = await db.shop.findFirst({ where: { ownerId: user.id, id: shopId } })
    if (shop) return { user, authorized: true }
  }
  throw new AuthError('You do not have access to this shop', 403)
}

/**
 * Require a specific capability. Super admins always pass. Sellers must have
 * the capability in their `permissions` JSON field. Customers fail with 403.
 */
export async function requireCapability(cap: string) {
  const user = await requireApprovedUser()
  if (user.role === 'super_admin') return user
  if (user.role !== 'shop_admin') throw new AuthError('Access denied', 403)
  let perms: string[] = []
  try { perms = JSON.parse(user.permissions || '[]') } catch { perms = [] }
  if (!perms.includes(cap)) throw new AuthError(`Missing capability: ${cap}`, 403)
  return user
}

/**
 * Require either a signed-in customer (any logged-in user) OR the owner of
 * a specific order (matched by customerEmail or customerPhone). Used for
 * secure order lookup — prevents IDOR attacks.
 */
export async function requireCustomerOrOwner(orderEmail?: string, orderPhone?: string) {
  const user = await getCurrentUser()
  if (user?.role === 'super_admin') return { user, authorized: true as const }
  if (user) {
    // Check if this user's email/phone matches the order's customer info.
    if (orderEmail && user.email === orderEmail) return { user, authorized: true as const }
    if (user.phone && orderPhone && user.phone.replace(/\D/g, '') === orderPhone.replace(/\D/g, '')) {
      return { user, authorized: true as const }
    }
  }
  throw new AuthError('You do not have access to this order', 403)
}

/**
 * Production guard: in production, never allow demo mode (unauthenticated
 * access to admin endpoints). Any mutation endpoint that currently allows
 * anonymous access in demo mode must call this first.
 */
export function assertNotDemoMode() {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE === 'true') {
    throw new AuthError('Authentication required', 401)
  }
}

/* ------------------------------ Cookie set/clear ------------------------------ */

/** Set the signed session cookie on a Response (client-side login). */
export function setSessionCookie(res: Response, userId: string): void {
  const signed = sign(userId)
  res.headers.append(
    'Set-Cookie',
    `${COOKIE_NAME}=${signed}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_OPTS.maxAge}${
      COOKIE_OPTS.secure ? '; Secure' : ''
    }`
  )
}

/** Clear the session cookie. */
export function clearSessionCookie(res: Response): void {
  res.headers.append(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  )
}

/* ------------------------------ Error type ------------------------------------ */

export class AuthError extends Error {
  status: number
  constructor(message: string, status = 401) {
    super(message)
    this.status = status
    this.name = 'AuthError'
  }
}

/* ------------------------------ Public shape ---------------------------------- */

export type AuthUser = {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'shop_admin' | 'customer'
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  shopId: string | null
  phone: string | null
  isActive: boolean
  permissions: string[]
  lastLoginAt: string | null
  createdAt: string
}

export function toAuthUser(u: any, shopId: string | null = null): AuthUser {
  let permissions: string[] = []
  try {
    const parsed = JSON.parse(u.permissions || '[]')
    if (Array.isArray(parsed)) permissions = parsed
  } catch {
    permissions = []
  }
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status || 'approved',
    shopId,
    phone: u.phone ?? null,
    isActive: u.isActive,
    permissions,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
  }
}
