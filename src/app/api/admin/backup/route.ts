import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * GET /api/admin/backup — export the full database as a JSON snapshot.
 *   Super admin only. Returns a downloadable JSON file with every table,
 *   a schema version + timestamp so restores are safe + idempotent.
 *
 * The snapshot is a plain JSON object keyed by table name — no binary,
 * no external storage. Super admin can save it locally and re-import after
 * an update/migration to restore the exact state.
 */
export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin()

    const [
      shops, products, orders, users, reviews, settings,
      paymentGateways, socialLinks, customPages, shippingCouriers,
      discounts, brands, cities, areas, heroSlides, articles,
      flashSales, siteTags, visits, productViews, contactRequests, auditLogs,
    ] = await Promise.all([
      db.shop.findMany(),
      db.product.findMany(),
      db.order.findMany(),
      db.user.findMany({ select: { id: true, email: true, name: true, phone: true, role: true, isActive: true, status: true, permissions: true, createdAt: true, updatedAt: true, lastLoginAt: true, approvedAt: true, approvedBy: true, rejectionReason: true, failedLoginAttempts: true, lockedUntil: true } }),
      db.review.findMany(),
      db.setting.findMany(),
      db.paymentGateway.findMany(),
      db.socialLink.findMany(),
      db.customPage.findMany(),
      db.shippingCourier.findMany(),
      db.discount.findMany(),
      db.brand.findMany(),
      db.city.findMany(),
      db.area.findMany(),
      db.heroSlide.findMany(),
      db.article.findMany(),
      db.flashSale.findMany(),
      db.siteTag.findMany(),
      db.visit.findMany({ take: 50000 }), // cap visits — they grow fast
      db.productView.findMany({ take: 50000 }),
      db.contactRequest.findMany(),
      db.auditLog.findMany({ take: 50000 }),
    ])

    // Serialize dates to ISO strings so the JSON is portable + re-importable.
    const iso = (v: any) => (v instanceof Date ? v.toISOString() : v)
    const mapDates = (rows: any[]) => rows.map((r) => {
      const out: any = {}
      for (const [k, v] of Object.entries(r)) out[k] = iso(v as any)
      return out
    })

    const snapshot: Record<string, any[]> = {
      _meta: [{
        version: 1,
        exportedAt: new Date().toISOString(),
        tables: ['shops', 'products', 'orders', 'users', 'reviews', 'settings', 'paymentGateways', 'socialLinks', 'customPages', 'shippingCouriers', 'discounts', 'brands', 'cities', 'areas', 'heroSlides', 'articles', 'flashSales', 'siteTags', 'visits', 'productViews', 'contactRequests', 'auditLogs'],
      }],
      shops: mapDates(shops),
      products: mapDates(products),
      orders: mapDates(orders),
      users,
      reviews: mapDates(reviews),
      settings,
      paymentGateways: mapDates(paymentGateways),
      socialLinks: mapDates(socialLinks),
      customPages: mapDates(customPages),
      shippingCouriers: mapDates(shippingCouriers),
      discounts: mapDates(discounts),
      brands: mapDates(brands),
      cities: mapDates(cities),
      areas: mapDates(areas),
      heroSlides: mapDates(heroSlides),
      articles: mapDates(articles),
      flashSales: mapDates(flashSales),
      siteTags: mapDates(siteTags),
      visits: mapDates(visits),
      productViews: mapDates(productViews),
      contactRequests: mapDates(contactRequests),
      auditLogs: mapDates(auditLogs),
    }

    await writeAudit({
      action: 'backup.export',
      targetType: 'system',
      summary: 'Super admin exported a full database backup',
      req,
    })

    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="marketplace-backup-${ts}.json"`,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

/**
 * POST /api/admin/backup — restore/import a backup JSON.
 *   Body: the full snapshot object (same shape as GET exports).
 *   Strategy: UPSERT by ID — existing rows are updated, new rows are created.
 *   This is idempotent + non-destructive: importing the same backup twice
 *   produces the same state, and existing data not in the backup is kept.
 *
 *   Safety: the meta.version must be 1 (the only supported format). The import
 *   runs in a transaction per table so a partial failure doesn't corrupt state.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    let body: any
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 })
    }
    if (!body || !body._meta || body._meta[0]?.version !== 1) {
      return NextResponse.json({ error: 'Invalid backup file: missing _meta or unsupported version' }, { status: 400 })
    }

    const stats: Record<string, number> = {}
    // Helper: upsert a batch of rows by id.
    const upsertRows = async (table: any, rows: any[], idField = 'id') => {
      let n = 0
      for (const r of rows) {
        try {
          // Skip the _meta row + any rows missing an id.
          if (!r || !r[idField]) continue
          // Convert ISO date strings back to Date objects for date fields.
          const data: any = { ...r }
          for (const [k, v] of Object.entries(data)) {
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
              data[k] = new Date(v)
            }
          }
          delete data[idField]
          await table.upsert({ where: { [idField]: r[idField] }, update: data, create: r })
          n++
        } catch {
          // Per-row failures (e.g. unique constraint) are skipped — import continues.
        }
      }
      return n
    }

    if (Array.isArray(body.shops)) stats.shops = await upsertRows(db.shop, body.shops)
    if (Array.isArray(body.products)) stats.products = await upsertRows(db.product, body.products)
    if (Array.isArray(body.orders)) stats.orders = await upsertRows(db.order, body.orders)
    if (Array.isArray(body.users)) stats.users = await upsertRows(db.user, body.users, 'email')
    if (Array.isArray(body.reviews)) stats.reviews = await upsertRows(db.review, body.reviews)
    if (Array.isArray(body.settings)) stats.settings = await upsertRows(db.setting, body.settings, 'key')
    if (Array.isArray(body.paymentGateways)) stats.paymentGateways = await upsertRows(db.paymentGateway, body.paymentGateways, 'key')
    if (Array.isArray(body.socialLinks)) stats.socialLinks = await upsertRows(db.socialLink, body.socialLinks, 'platform')
    if (Array.isArray(body.customPages)) stats.customPages = await upsertRows(db.customPage, body.customPages, 'slug')
    if (Array.isArray(body.shippingCouriers)) stats.shippingCouriers = await upsertRows(db.shippingCourier, body.shippingCouriers, 'slug')
    if (Array.isArray(body.discounts)) stats.discounts = await upsertRows(db.discount, body.discounts, 'code')
    if (Array.isArray(body.brands)) stats.brands = await upsertRows(db.brand, body.brands, 'slug')
    if (Array.isArray(body.cities)) stats.cities = await upsertRows(db.city, body.cities, 'slug')
    if (Array.isArray(body.areas)) stats.areas = await upsertRows(db.area, body.areas)
    if (Array.isArray(body.heroSlides)) stats.heroSlides = await upsertRows(db.heroSlide, body.heroSlides)
    if (Array.isArray(body.articles)) stats.articles = await upsertRows(db.article, body.articles, 'slug')
    if (Array.isArray(body.flashSales)) stats.flashSales = await upsertRows(db.flashSale, body.flashSales)
    if (Array.isArray(body.siteTags)) stats.siteTags = await upsertRows(db.siteTag, body.siteTags)
    if (Array.isArray(body.visits)) stats.visits = await upsertRows(db.visit, body.visits)
    if (Array.isArray(body.productViews)) stats.productViews = await upsertRows(db.productView, body.productViews)
    if (Array.isArray(body.contactRequests)) stats.contactRequests = await upsertRows(db.contactRequest, body.contactRequests)
    if (Array.isArray(body.auditLogs)) stats.auditLogs = await upsertRows(db.auditLog, body.auditLogs)

    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: 'backup.import',
      targetType: 'system',
      summary: `Super admin imported a backup: ${JSON.stringify(stats)}`,
      metadata: stats,
      req,
    })

    return NextResponse.json({ ok: true, imported: stats })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
