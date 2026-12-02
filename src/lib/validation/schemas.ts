import { z } from 'zod'

/**
 * Centralized Zod validation schemas for all API request bodies.
 * Every mutation endpoint should validate its input against one of these
 * schemas before processing. This prevents:
 *   - injection attacks (invalid types, oversized strings)
 *   - missing required fields
 *   - out-of-range values (negative prices, quantities > 999, etc.)
 *   - unexpected extra fields (which the server should ignore)
 */

// ── Auth ──
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(200),
  password: z.string().min(6).max(100),
  phone: z.string().max(20).optional(),
  shopName: z.string().trim().min(2).max(200),
  shopDescription: z.string().trim().min(10).max(2000),
  shopColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  shopTagline: z.string().max(200).optional(),
  cityId: z.string().max(100).optional(),
})

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(100),
})

// ── Checkout (the most critical schema — server is source of truth) ──
export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(200),
  customerEmail: z.string().email().max(200),
  customerPhone: z.string().max(20).optional(),
  address: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(100),
  zip: z.string().trim().max(20),
  notes: z.string().max(1000).optional(),
  // Accept null for backwards compatibility with older clients, while the
  // current checkout client omits unset optional values.
  paymentMethod: z.string().max(50).nullable().optional(),
  discountCode: z.string().max(50).nullable().optional(),
  idempotencyKey: z.string().max(100).optional(),
  // Only productId + qty — no price, no shopId, no name (server loads these)
  items: z.array(
    z.object({
      productId: z.string().min(1).max(100),
      qty: z.number().int().min(1).max(999),
    })
  ).min(1).max(100),
})

// ── Product create/edit ──
export const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5).max(5000),
  price: z.number().min(0).max(10_000_000),
  compareAtPrice: z.number().min(0).max(10_000_000).nullable().optional(),
  image: z.string().max(500).optional(),
  videoUrl: z.string().max(500).nullable().optional(),
  images: z.array(z.string().max(500)).max(8).optional(),
  stock: z.number().int().min(0).max(999_999).optional(),
  category: z.string().max(100).nullable().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  shopId: z.string().max(100).optional(),
  brandId: z.string().max(100).nullable().optional(),
  cityId: z.string().max(100).nullable().optional(),
  freeShipping: z.boolean().optional(),
  isActive: z.boolean().optional(),
  featured: z.boolean().optional(),
  pinned: z.boolean().optional(),
  blocked: z.boolean().optional(),
  seoTitle: z.string().max(200).nullable().optional(),
  seoDescription: z.string().max(500).nullable().optional(),
  priceBreaks: z.array(z.object({
    qty: z.number().int().min(2),
    price: z.number().min(0),
  })).max(10).optional(),
})

// ── Shop create/edit ──
export const shopSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().min(5).max(2000),
  logo: z.string().max(500).optional(),
  banner: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  tagline: z.string().max(200).nullable().optional(),
  isActive: z.boolean().optional(),
  featured: z.boolean().optional(),
  cityId: z.string().max(100).nullable().optional(),
})

// ── Order status update ──
export const orderUpdateSchema = z.object({
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['unpaid', 'received', 'refunded']).optional(),
  paymentMethod: z.string().max(50).nullable().optional(),
  paymentNotes: z.string().max(1000).nullable().optional(),
  trackingNumber: z.string().max(100).nullable().optional(),
  courierSlug: z.string().max(50).nullable().optional(),
  customerName: z.string().max(200).optional(),
  customerEmail: z.string().email().max(200).optional(),
  customerPhone: z.string().max(20).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  zip: z.string().max(20).optional(),
  notes: z.string().max(1000).nullable().optional(),
})

// ── Review create ──
export const reviewSchema = z.object({
  productId: z.string().min(1).max(100),
  productName: z.string().max(200).optional(),
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().email().max(200).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(5000).optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  images: z.array(z.string().max(500)).max(5).optional(),
})

// ── Contact form ──
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(200),
  phone: z.string().min(1).max(20),
  whatsapp: z.string().max(20).optional(),
  shopName: z.string().max(200).optional(),
  cityId: z.string().max(100).optional(),
  message: z.string().trim().min(5).max(5000),
  intent: z.string().max(20).optional(),
})

// ── Discount/coupon ──
export const discountSchema = z.object({
  code: z.string().trim().min(2).max(50),
  description: z.string().max(500).optional(),
  type: z.enum(['percent', 'flat']).optional(),
  value: z.number().min(0).max(100).optional(),
  minOrder: z.number().min(0).optional(),
  maxDiscount: z.number().nullable().optional(),
  usageLimit: z.number().int().nullable().optional(),
  perCustomerLimit: z.number().int().min(0).optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional(),
  appliesTo: z.enum(['all', 'shop', 'category', 'product']).optional(),
  shopId: z.string().max(100).nullable().optional(),
  category: z.string().max(100).nullable().optional(),
})

// ── Settings ──
export const settingsSchema = z.record(z.string(), z.string().max(5000))

// ── Helper: validate + return parsed data or throw ──
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const firstError = result.error.issues[0]
    throw new ValidationError(
      firstError?.path?.length
        ? `${firstError.path.join('.')}: ${firstError.message}`
        : firstError?.message || 'Validation failed'
    )
  }
  return result.data
}

export class ValidationError extends Error {
  status = 400
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}
