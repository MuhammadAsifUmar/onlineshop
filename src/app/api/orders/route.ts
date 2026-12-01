import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'
import { cached } from '@/lib/cache'
import { validate, checkoutSchema } from '@/lib/validation/schemas'
import { apiErrorGuard } from '@/lib/api-error'
import crypto from 'crypto'
import { notify } from '@/lib/notify'

/**
 * POST /api/orders — create an order (storefront checkout)
 *
 * SECURITY: The server is the ONLY source of truth for prices, stock, discounts,
 * and shipping. The client submits ONLY:
 *   - product IDs + quantities (Zod-validated)
 *   - customer info (name, email, phone, address)
 *   - selected payment method
 *   - optional coupon code
 *
 * All prices are loaded from the database, verified, and calculated server-side.
 * Stock is decremented atomically inside a transaction to prevent overselling.
 * Coupon usage is validated + incremented atomically.
 *
 * IDEMPOTENCY: If an idempotency key is provided (header `Idempotency-Key` or
 * body field `idempotencyKey`), duplicate requests with the same key return the
 * original order instead of creating a new one.
 */
export async function POST(req: NextRequest) {
  return apiErrorGuard(async () => {
    // ── Zod validation ── (replaces manual checks)
    const body = validate(checkoutSchema, await req.json())
    const {
      customerName, customerEmail, customerPhone,
      address, city, zip, notes,
      items, paymentMethod, discountCode,
    } = body

    // ── Idempotency check ──
    const idempotencyKey = req.headers.get('Idempotency-Key') || body.idempotencyKey
    if (idempotencyKey) {
      const existing = await db.order.findFirst({
        where: { idempotencyKey },
        select: { id: true, orderNumber: true, trackingToken: true, total: true, status: true, createdAt: true },
      })
      if (existing) {
        return NextResponse.json({
          ...existing,
          createdAt: existing.createdAt instanceof Date ? existing.createdAt.toISOString() : String(existing.createdAt),
          idempotentReplay: true,
        })
      }
    }

    // ── Load ALL products from the database (trusted source) ──
    const productIds = items.map((i: any) => i.productId)
    const dbProducts = await db.product.findMany({
      where: { id: { in: productIds } },
      include: { shop: { select: { id: true, name: true, isActive: true } } },
    })
    const productMap = new Map(dbProducts.map((p) => [p.id, p]))

    // ── Validate each cart item against the database ──
    const trustedItems: any[] = []
    for (const item of items) {
      const product = productMap.get(item.productId)
      if (!product) {
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 400 })
      }
      // Product must be active, not blocked, and shop must be active.
      if (!product.isActive) {
        return NextResponse.json({ error: `Product is no longer available: ${product.name}` }, { status: 400 })
      }
      if (product.blocked) {
        return NextResponse.json({ error: `Product has been removed: ${product.name}` }, { status: 400 })
      }
      if (!product.shop || !product.shop.isActive) {
        return NextResponse.json({ error: `Shop is no longer active: ${product.name}` }, { status: 400 })
      }
      // Check stock.
      const qty = Number(item.qty)
      if (product.stock < qty) {
        return NextResponse.json({
          error: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${qty}`,
        }, { status: 400 })
      }
      // Build the trusted item (price from DB, not from client).
      trustedItems.push({
        productId: product.id,
        name: product.name,
        image: product.image,
        price: product.price,       // ← DB price, NOT client price
        qty,
        shopId: product.shopId,      // ← DB shopId, NOT client shopId
        shopName: product.shop.name,
      })
    }

    // ── Calculate subtotal from trusted prices ──
    const subtotal = trustedItems.reduce((s, i) => s + i.price * i.qty, 0)

    // ── Calculate shipping server-side ──
    const settings = await cached('settings', 10_000, async () => {
      const rows = await db.setting.findMany()
      const m: Record<string, string> = {}
      for (const r of rows) m[r.key] = r.value
      return m
    })
    const flat = Number(settings.shippingFlatRate || '200')
    const freeThreshold = Number(settings.shippingFreeThreshold || '4000')
    const shipping = subtotal >= freeThreshold ? 0 : flat

    // ── Validate + apply coupon server-side ──
    let validatedDiscount = 0
    let discountId: string | null = null
    if (discountCode) {
      const discount = await db.discount.findUnique({
        where: { code: String(discountCode).toUpperCase().trim() },
      })
      if (!discount || !discount.isActive) {
        return NextResponse.json({ error: 'Invalid or expired coupon code' }, { status: 400 })
      }
      // Check date window
      const now = new Date()
      if (discount.startsAt && now < discount.startsAt) {
        return NextResponse.json({ error: 'Coupon is not yet active' }, { status: 400 })
      }
      if (discount.endsAt && now > discount.endsAt) {
        return NextResponse.json({ error: 'Coupon has expired' }, { status: 400 })
      }
      // Check min order
      if (subtotal < discount.minOrder) {
        return NextResponse.json({ error: `Minimum order for this coupon is Rs. ${discount.minOrder}` }, { status: 400 })
      }
      // Check global usage limit
      if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
        return NextResponse.json({ error: 'Coupon usage limit reached' }, { status: 400 })
      }
      // Check per-customer usage limit
      if (discount.perCustomerLimit > 0) {
        const customerOrders = await db.order.count({
          where: {
            customerEmail: String(customerEmail).toLowerCase(),
            discountCode: discount.code,
            status: { not: 'cancelled' },
          },
        })
        if (customerOrders >= discount.perCustomerLimit) {
          return NextResponse.json({ error: `You've already used this coupon ${discount.perCustomerLimit} time(s).` }, { status: 400 })
        }
      }
      // Calculate discount amount
      let amount = 0
      if (discount.type === 'percent') {
        amount = (subtotal * discount.value) / 100
        if (discount.maxDiscount && amount > discount.maxDiscount) {
          amount = discount.maxDiscount
        }
      } else {
        amount = discount.value
      }
      if (amount > subtotal) amount = subtotal
      validatedDiscount = Math.round(amount)
      discountId = discount.id
    }

    // ── Calculate final total server-side ──
    const total = Math.max(0, subtotal + shipping - validatedDiscount)

    // ── Determine primary shop ──
    const shopIds = new Set(trustedItems.map((i) => i.shopId))
    const primaryShopId = shopIds.size === 1 ? trustedItems[0].shopId : null

    // ── Generate order number + tracking token ──
    const orderNumber = `MM-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`
    // Cryptographically random tracking token for secure guest order lookup.
    // The order number is predictable (timestamp-based) so it can't serve as
    // an auth secret. The tracking token is 32 hex chars = 128 bits of entropy.
    const trackingToken = crypto.randomBytes(16).toString('hex')

    // ── Link to logged-in customer if available ──
    const me = await getCurrentUser()
    const userId = me?.id || null

    // ── Aggregate duplicate product IDs ──
    // If the same product appears multiple times in the cart (e.g. added
    // twice with different bulk tiers), merge them before stock decrement.
    const aggregated = new Map<string, number>()
    for (const item of trustedItems) {
      aggregated.set(item.productId, (aggregated.get(item.productId) || 0) + item.qty)
    }

    // ── ATOMIC ORDER CREATION + STOCK DECREMENT + COUPON USAGE ──
    // Uses a Prisma transaction so that if any step fails, the entire operation
    // rolls back — no overselling, no duplicate coupon usage, no orphan orders.
    const order = await db.$transaction(async (tx) => {
      // 1. Create the order (with tracking token)
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          trackingToken,
          customerName,
          customerEmail,
          customerPhone: customerPhone || '',
          address,
          city,
          zip,
          notes: notes || null,
          subtotal,
          shipping,
          total,
          status: 'pending',
          itemsJson: JSON.stringify(trustedItems),
          shopId: primaryShopId,
          discountCode: discountCode || null,
          discountAmount: validatedDiscount,
          paymentStatus: 'unpaid',
          paymentMethod: paymentMethod || null,
          userId,
          idempotencyKey: idempotencyKey || null,
        },
      })

      // 2. CONDITIONAL ATOMIC STOCK DECREMENT — prevents overselling.
      // Instead of read-then-decrement, we use a conditional update:
      //   UPDATE product SET stock = stock - qty WHERE id = ? AND stock >= qty
      // If the affected row count is 0, the stock was insufficient (someone else
      // bought it between our initial check and now). The transaction rolls back.
      for (const [productId, qty] of aggregated) {
        const result = await tx.product.updateMany({
          where: { id: productId, stock: { gte: qty }, isActive: true, blocked: false },
          data: { stock: { decrement: qty } },
        })
        if (result.count === 0) {
          throw new Error(`Insufficient stock for product ${productId} — someone else may have just bought it`)
        }
      }

      // 3. CONDITIONAL ATOMIC COUPON USAGE — prevents coupon race conditions.
      //   UPDATE discount SET usedCount = usedCount + 1
      //   WHERE id = ? AND (usageLimit IS NULL OR usedCount < usageLimit)
      // Also create a CouponUsage record (unique on couponId + customerEmail).
      if (discountId) {
        const couponResult = await tx.discount.updateMany({
          where: {
            id: discountId,
            isActive: true,
            OR: [{ usageLimit: null }, { usedCount: { lt: db.discount.fields.usageLimit } }],
          },
          data: { usedCount: { increment: 1 } },
        })
        if (couponResult.count === 0) {
          throw new Error('Coupon usage limit reached — someone else just used it')
        }
        // Create a CouponUsage record (unique constraint prevents duplicates).
        try {
          await tx.couponUsage.create({
            data: {
              couponId: discountId!,
              orderId: newOrder.id,
              customerEmail: String(customerEmail).toLowerCase(),
            },
          })
        } catch {
          // Unique constraint violation = customer already used this coupon.
          throw new Error('You have already used this coupon')
        }
      }

      return newOrder
    }).catch((e: any) => {
      if (e.message?.includes('Insufficient stock')) {
        return NextResponse.json({ error: e.message }, { status: 409 })
      }
      if (e.message?.includes('Coupon usage limit reached')) {
        return NextResponse.json({ error: e.message }, { status: 409 })
      }
      if (e.message?.includes('already used this coupon')) {
        return NextResponse.json({ error: e.message }, { status: 409 })
      }
      throw e
    })

    // If the transaction returned an error response, return it.
    if (order instanceof NextResponse) return order

    // ── Create notifications ──
    await notify({
      role: 'super_admin',
      type: 'order.new',
      title: 'New order received',
      message: `Order ${orderNumber} — Rs. ${total.toLocaleString()} from ${customerName}`,
      link: '/admin/orders',
    })
    // Notify each shop that has items in this order
    for (const shopId of shopIds) {
      const shop = await db.shop.findUnique({ where: { id: shopId }, select: { ownerId: true, name: true } })
      if (shop?.ownerId) {
        await notify({
          userId: shop.ownerId,
          role: 'shop_admin',
          type: 'order.new',
          title: `New order for ${shop.name}`,
          message: `Order ${orderNumber} includes items from your shop — Rs. ${total.toLocaleString()}`,
          link: '/admin/orders',
        })
      }
    }

    return NextResponse.json({
      ...order,
      trackingToken, // ← include the tracking token in the response (shown once)
      createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
    }, { status: 201 })
  })
}

/**
 * GET /api/orders — list orders (admin/seller only, NEVER anonymous).
 *   super_admin → all orders (with optional status/shopId/search filters).
 *   shop_admin  → only orders that include products from their own shop.
 *   Anonymous   → 401 (never expose admin order data publicly).
 *
 * Pagination: ?limit=50&offset=0 (default: all, capped at 200).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const where: any = {}
    const status = searchParams.get('status')
    if (status && status !== 'all') where.status = status
    const shopId = searchParams.get('shopId')
    if (shopId) where.shopId = shopId
    const search = searchParams.get('search')
    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { customerName: { contains: search } },
        { customerEmail: { contains: search } },
      ]
    }

    // ── AUTH: require authentication — anonymous users get 401 ──
    const me = await getCurrentUser()
    if (!me) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }
    // Customers (role !== super_admin/shop_admin) cannot list all orders.
    if (me.role !== 'super_admin' && me.role !== 'shop_admin') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const limit = Math.min(Number(searchParams.get('limit') || '0'), 200)
    const offset = Math.max(0, Number(searchParams.get('offset') || '0'))

    if (me.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (!shop) return NextResponse.json([])
      // SQLite has no JSON filter, so we fetch orders and filter by itemsJson.
      const all = await db.order.findMany({ orderBy: { createdAt: 'desc' } })
      const mine = all.filter((o) => {
        if (o.shopId === shop.id) return true
        try {
          const items = JSON.parse(o.itemsJson || '[]')
          return Array.isArray(items) && items.some((i: any) => i.shopId === shop.id)
        } catch {
          return false
        }
      })
      // Apply status filter post-fetch for sellers
      const filtered = status && status !== 'all' ? mine.filter(o => o.status === status) : mine
      const paged = filtered.slice(offset, offset + (limit || filtered.length))
      return NextResponse.json(paged.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        paymentConfirmedAt: o.paymentConfirmedAt ? o.paymentConfirmedAt.toISOString() : null,
      })))
    }

    const orders = await db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(limit ? { take: limit } : {}),
      ...(offset ? { skip: offset } : {}),
    })
    return NextResponse.json(
      orders.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        paymentConfirmedAt: o.paymentConfirmedAt ? o.paymentConfirmedAt.toISOString() : null,
      }))
    )
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 })
  }
}
