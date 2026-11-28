// Lightweight API fetch helper used by TanStack Query hooks.
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const body = await res.json()
      msg = body.error || msg
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  // Some DELETE endpoints return no content
  const text = await res.text()
  if (!text) return {} as T
  return JSON.parse(text) as T
}

export const formatCurrency = (n: number, symbol = '$') => {
  // PKR uses "Rs. " prefix with a space; default formatting handles the rest.
  const num = n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  return `${symbol}${num}`
}

export const formatShortDate = (iso: string) => {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Convert a Prisma product (with tags/priceBreaks as JSON strings) to the public Product type.
export function normalizeProduct(p: {
  id: string
  name: string
  slug: string
  description: string
  price: number
  compareAtPrice: number | null
  image: string
  stock: number
  category: string | null
  tags: string
  priceBreaks?: string
  rating: number
  reviewsCount: number
  isActive: boolean
  featured: boolean
  shopId: string
  videoUrl?: string | null
  images?: string
  pinned?: boolean
  blocked?: boolean
  brandId?: string | null
  freeShipping?: boolean
  cityId?: string | null
  createdAt: Date
  shop?: any
  brand?: any
  city?: any
}) {
  let tags: string[] = []
  try {
    tags = JSON.parse(p.tags || '[]')
  } catch {
    tags = []
  }
  let priceBreaks: { qty: number; price: number }[] = []
  try {
    priceBreaks = parsePriceBreaks((p as any).priceBreaks)
  } catch {
    priceBreaks = []
  }
  let images: string[] = []
  try {
    images = JSON.parse((p as any).images || '[]')
  } catch {
    images = []
  }
  return {
    ...p,
    tags,
    images,
    priceBreaks,
    videoUrl: p.videoUrl ?? null,
    pinned: p.pinned ?? false,
    blocked: p.blocked ?? false,
    brandId: p.brandId ?? null,
    freeShipping: p.freeShipping ?? false,
    cityId: p.cityId ?? null,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    shop: p.shop
      ? { ...p.shop, createdAt: p.shop.createdAt instanceof Date ? p.shop.createdAt.toISOString() : String(p.shop.createdAt) }
      : undefined,
    brand: p.brand
      ? { ...p.brand, createdAt: p.brand.createdAt instanceof Date ? p.brand.createdAt.toISOString() : String(p.brand.createdAt) }
      : undefined,
    city: p.city ? { ...p.city } : undefined,
  }
}

// Parse priceBreaks from either a JSON string (raw Prisma) or an array.
// Returns a clean, sorted PriceBreak[] — safe to call anywhere.
export function parsePriceBreaks(value: unknown): { qty: number; price: number }[] {
  let list: any = value
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list || '[]')
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []
  return list
    .filter((b: any) => b && Number(b.qty) > 1 && Number(b.price) > 0)
    .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
    .sort((a: any, b: any) => a.qty - b.qty)
}

export function normalizeShop(s: any) {
  return {
    ...s,
    status: s.status || 'approved',
    contactWhatsapp: s.contactWhatsapp ?? null,
    contactEmail: s.contactEmail ?? null,
    contactPhone: s.contactPhone ?? null,
    contactInstructions: s.contactInstructions ?? null,
    commissionPercent: s.commissionPercent ?? 0,
    verificationLevel: s.verificationLevel || 'none',
    trustScore: s.trustScore ?? 0,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
  }
}
