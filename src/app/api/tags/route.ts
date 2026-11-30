import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// Default tags — auto-seeded the FIRST time the table is empty so a fresh
// install instantly has the classic trust strip. Admin can then edit/delete
// them and add as many new tags as they want (nothing stays hardcoded).
const DEFAULT_TAGS = [
  {
    key: 'cod',
    label: 'Cash on Delivery',
    text: 'Pay when your parcel arrives',
    icon: 'Banknote',
    color: '#16a34a',
    location: 'trust-strip',
    sortOrder: 1,
  },
  {
    key: 'free-shipping',
    label: 'Free Delivery',
    // {{freeThreshold}} is replaced live with the formatted admin threshold
    text: 'On orders over {{freeThreshold}}',
    icon: 'Truck',
    color: '#16a34a',
    location: 'trust-strip',
    sortOrder: 2,
  },
  {
    key: 'authentic',
    label: '100% Authentic',
    text: 'Sourced from local farmers',
    icon: 'ShieldCheck',
    color: '#16a34a',
    location: 'trust-strip',
    sortOrder: 3,
  },
  {
    key: 'returns',
    label: 'Easy Returns',
    text: '7-day return policy',
    icon: 'RotateCcw',
    color: '#16a34a',
    location: 'trust-strip',
    sortOrder: 4,
  },
  {
    key: null,
    label: 'Secure Packaging',
    text: 'Sealed & tamper-proof',
    icon: 'PackageCheck',
    color: '#16a34a',
    location: 'trust-strip',
    sortOrder: 5,
  },
]

async function ensureDefaults() {
  const count = await db.siteTag.count()
  if (count === 0) {
    // Only runs on a completely empty table, so no duplicate handling needed
    // (skipDuplicates is unsupported on SQLite).
    await db.siteTag.createMany({
      data: DEFAULT_TAGS.map((t) => ({ ...t, isActive: true })),
    })
  }
}

// GET /api/tags?active=true&location=trust-strip
// Public: returns tags sorted by sortOrder. Auto-seeds defaults when empty.
export async function GET(req: NextRequest) {
  await ensureDefaults()
  const { searchParams } = new URL(req.url)
  const activeOnly = searchParams.get('active') === 'true'
  const location = searchParams.get('location')

  const where: Record<string, unknown> = {}
  if (activeOnly) where.isActive = true
  if (location) where.location = location

  const tags = await db.siteTag.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })
  return NextResponse.json(tags)
}

// POST /api/tags — create a new tag (admin)
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const label = String(body.label ?? '').trim()
  if (!label) {
    return NextResponse.json({ error: 'Label is required' }, { status: 400 })
  }

  const key = body.key ? String(body.key).trim().toLowerCase().replace(/\s+/g, '-') : null
  if (key) {
    const existing = await db.siteTag.findUnique({ where: { key } })
    if (existing) {
      return NextResponse.json(
        { error: `The key "${key}" is already used by another tag. Keys must be unique — leave blank for a plain tag.` },
        { status: 409 }
      )
    }
  }

  const tag = await db.siteTag.create({
    data: {
      key,
      label,
      text: String(body.text ?? '').trim(),
      icon: String(body.icon ?? 'BadgeCheck'),
      color: String(body.color ?? '#16a34a'),
      location: String(body.location ?? 'trust-strip'),
      link: body.link ? String(body.link).trim() : null,
      isActive: body.isActive !== false,
      sortOrder: Number(body.sortOrder ?? 0) || 0,
    },
  })
  return NextResponse.json(tag, { status: 201 })
}
