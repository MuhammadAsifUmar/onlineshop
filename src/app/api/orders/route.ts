import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'
import { cached } from '@/lib/cache'

/**
 * POST /api/orders — create an order (storefront checkout)
 *
 * SECURITY: The server is the ONLY source of truth for prices, stock, discounts,
 * and shipping. The client submits ONLY:
 *   - product IDs + quantities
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
  try {
    const body = await req.json()

    // Extract ONLY trusted-safe fields from the client.
    const {
      customerName, customerEmail, customerPhone,
      address, city, zip, notes,
      items,           // [{ productId, qty }] — NO price, NO shopId, NO name
      paymentMethod,
      discountCode,
    } = body

    // ── Validate required fields ──
    if (!customerName || !customerEmail || !address || !city || !zip) {
      return NextResponse.json({ error: 'Missing customer information' }, { status: 400 })
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
    }
    if (items.length > 100) {
      return NextResponse.json({ error: 'Too many items in cart (max 100)' }, { status: 400 })
    }

    // ── Validate quantities ──
    for (const item of items) {
      const qty = Number(item.qty)
      if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
        return NextResponse.json({ error: `Invalid quantity for product ${item.productId}` }, { status: 400 })
      }
      if (typeof item.productId !== 'string' || item.productId.length > 100) {
        return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 })
      }
    }

    // ── Idempotency check ──
    const idempotencyKey = req.headers.get('Idempotency-Key') || body.idempotencyKey
    if (idempotencyKey) {
      const existing = await db.order.findFirst({
        where: { idempotencyKey },
        select: { id: true, orderNumber: true, total: true, status: true, createdAt: true },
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

    // ── Generate order number ──
    const orderNumber = `MM-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`

    // ── Link to logged-in customer if available ──
    const me = await getCurrentUser()
    const userId = me?.id || null

    // ── ATOMIC ORDER CREATION + STOCK DECREMENT + COUPON USAGE ──
    // Uses a Prisma transaction so that if any step fails, the entire operation
    // rolls back — no overselling, no duplicate coupon usage, no orphan orders.
    const order = await db.$transaction(async (tx) => {
      // 1. Create the order
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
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

      // 2. Decrement stock for each product (verified within the transaction)
      for (const item of trustedItems) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stock: true },
        })
        if (!product || product.stock < item.qty) {
          throw new Error(`Insufficient stock for "${item.name}" — someone else may have just bought it`)
        }
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.qty } },
        })
      }

      // 3. Increment coupon usage (if applicable)
      if (discountId) {
        await tx.discount.update({
          where: { id: discountId },
          data: { usedCount: { increment: 1 } },
        })
      }

      return newOrder
    }).catch((e: any) => {
      // If the transaction failed due to stock, return a clear error.
      if (e.message?.includes('Insufficient stock')) {
        return NextResponse.json({ error: e.message }, { status: 409 })
      }
      throw e
    })

    // If the transaction returned a 409 response (stock conflict), return it.
    if (order instanceof NextResponse) return order

    return NextResponse.json({
      ...order,
      createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
    }, { status: 201 })
  } catch (e: any) {
    // Never expose internal error details to the client.
    console.error('[orders/POST] error:', e.message)
    return NextResponse.json({ error: 'Failed to create order. Please try again.' }, { status: 500 })
  }
}
