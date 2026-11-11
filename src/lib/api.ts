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

// Convert a Prisma product (with tags as JSON string) to the public Product type.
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
  rating: number
  reviewsCount: number
  isActive: boolean
  featured: boolean
  shopId: string
  createdAt: Date
  shop?: any
}) {
  let tags: string[] = []
  try {
    tags = JSON.parse(p.tags || '[]')
  } catch {
    tags = []
  }
  return {
    ...p,
    tags,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    shop: p.shop
      ? { ...p.shop, createdAt: p.shop.createdAt instanceof Date ? p.shop.createdAt.toISOString() : String(p.shop.createdAt) }
      : undefined,
  }
}

export function normalizeShop(s: any) {
  return {
    ...s,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
  }
}
