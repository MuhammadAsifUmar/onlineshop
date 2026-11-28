// Shared TypeScript types for the multi-shop ecommerce platform
// These mirror the Prisma models and are used by both frontend & API.

export type Shop = {
  id: string
  name: string
  slug: string
  description: string
  logo: string
  banner: string
  color: string
  tagline: string | null
  isActive: boolean
  featured: boolean
  ownerId: string | null
  cityId: string | null
  // Approval workflow
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  // Per-shop communication channel (set by super admin)
  contactWhatsapp: string | null
  contactEmail: string | null
  contactPhone: string | null
  contactInstructions: string | null
  // Commission + verification + trust
  commissionPercent: number
  verificationLevel: 'none' | 'basic' | 'verified' | 'premium'
  trustScore: number
  createdAt: string
  productCount?: number
}

// Bulk tier pricing (Alibaba/wholesale style): buy qty+ → unit price
export type PriceBreak = { qty: number; price: number }

export type Product = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  compareAtPrice: number | null
  image: string
  images: string[]
  videoUrl: string | null
  stock: number
  category: string | null
  tags: string[]
  priceBreaks: PriceBreak[]
  rating: number
  reviewsCount: number
  isActive: boolean
  featured: boolean
  pinned: boolean
  blocked: boolean
  shopId: string
  brandId: string | null
  freeShipping: boolean
  cityId: string | null
  createdAt: string
  shop?: Shop
  brand?: Brand
  city?: City
  // SEO
  seoTitle: string | null
  seoDescription: string | null
}

// Flash deal / lightning deal (Daraz-style) with a live countdown window.
// dealPrice = product.price * (1 - discountPercent/100), computed on the client.
export type FlashSale = {
  id: string
  title: string
  productId: string
  discountPercent: number
  startsAt: string
  endsAt: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  product?: Product
}

export type Category = {
  id: string
  name: string
  slug: string
  icon: string | null
  shopId: string | null
}

export type HeroSlide = {
  id: string
  title: string
  subtitle: string
  image: string
  ctaText: string
  ctaLink: string
  order: number
  isActive: boolean
  bgColor: string
}

export type Setting = {
  id: string
  key: string
  value: string
}

export type PaymentGateway = {
  id: string
  key: string
  displayName: string
  description: string
  instructions: string
  icon: string | null
  credentials: Record<string, string> // parsed from JSON
  isActive: boolean
  isTestMode: boolean
  sortOrder: number
  createdAt: string
}

// Credentials shape varies per gateway — kept generic for admin flexibility.
export type PaymentCredentials = Record<string, string>

export type SocialLink = {
  id: string
  platform: string
  displayName: string
  url: string
  icon: string | null
  isActive: boolean
  sortOrder: number
  createdAt: string
}

export type CustomPage = {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string
  icon: string | null
  showInNav: boolean
  showInFooter: boolean
  footerSection: 'company' | 'customer' | 'about'
  sortOrder: number
  seoTitle: string | null
  seoDescription: string | null
  status: 'draft' | 'published'
  createdAt: string
}

export type ShippingCourier = {
  id: string
  name: string
  slug: string
  code: string | null
  trackingUrl: string
  rateFlat: number
  rateFreeThreshold: number
  estimatedDays: string
  isActive: boolean
  sortOrder: number
  createdAt: string
}

export type Discount = {
  id: string
  code: string
  description: string
  type: 'percent' | 'flat'
  value: number
  minOrder: number
  maxDiscount: number | null
  usageLimit: number | null
  usedCount: number
  perCustomerLimit: number
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
  appliesTo: 'all' | 'shop' | 'category' | 'product'
  shopId: string | null
  category: string | null
  createdAt: string
}

export type Review = {
  id: string
  productId: string
  productName: string
  customerName: string
  customerEmail: string
  rating: number
  title: string
  body: string
  imageUrl: string | null
  images: string[]
  status: 'pending' | 'approved' | 'rejected'
  adminReply: string | null
  verified: boolean
  createdAt: string
}

export type Article = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string | null
  category: string | null
  author: string
  tags: string[]
  status: 'draft' | 'published'
  publishedAt: string
  seoTitle: string | null
  seoDescription: string | null
  createdAt: string
}

export type SettingsMap = Record<string, string>

// Admin-managed tag / badge — rendered on the storefront (trust strip,
// announcement bar, footer, product-card labels). Nothing hardcoded.
export type SiteTag = {
  id: string
  key: string | null
  label: string
  text: string
  icon: string
  color: string
  location: 'trust-strip' | 'announcement' | 'footer'
  link: string | null
  isActive: boolean
  sortOrder: number
  createdAt: string
}

// Anonymous visitor analytics (aggregate numbers only — no personal data)
export type VisitStats = {
  totalVisitors: number
  totalViews: number
  todayVisitors: number
  liveNow: number
  last7Days: { date: string; visitors: number; views: number }[]
}

export type OrderItem = {
  productId: string
  name: string
  image: string
  price: number
  qty: number
  shopId: string
  shopName: string
}

export type Order = {
  id: string
  orderNumber: string
  customerName: string
  customerEmail: string
  customerPhone: string
  address: string
  city: string
  zip: string
  notes: string | null
  subtotal: number
  shipping: number
  total: number
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  itemsJson: string
  items?: OrderItem[]
  shopId: string | null
  // Discount applied at checkout
  discountCode: string | null
  discountAmount: number
  // Payment confirmation workflow
  paymentStatus: 'unpaid' | 'received' | 'refunded'
  paymentMethod: string | null
  paymentNotes: string | null
  paymentConfirmedAt: string | null
  paymentConfirmedBy: string | null
  // Delivery time tracking
  shippedAt: string | null
  deliveredAt: string | null
  deliveryDays: number | null
  courierSlug: string | null
  trackingNumber: string | null
  // Buyer account link
  userId: string | null
  createdAt: string
}

export type CartItem = {
  productId: string
  name: string
  image: string
  price: number // effective unit price (best bulk tier applied for current qty)
  basePrice: number // original unit price (for showing "bulk price saved")
  qty: number
  shopId: string
  shopName: string
  stock: number
  slug?: string
  priceBreaks?: PriceBreak[]
}

export type DashboardStats = {
  totalRevenue: number
  pendingPayments: number
  pendingPaymentsCount: number
  totalOrders: number
  totalProducts: number
  totalShops: number
  totalCustomers: number
  revenueByShop: { shopId: string; shopName: string; revenue: number; color: string }[]
  ordersByStatus: { status: string; count: number }[]
  ordersByPaymentStatus: { paymentStatus: string; count: number }[]
  recentOrders: Order[]
  revenueTrend: { date: string; revenue: number }[]
  topProducts: { name: string; count: number; image: string }[]
}

// API response wrappers
export type ApiResponse<T> = { data: T } | { error: string }

/* ------------------------------ Marketplace types ------------------------------ */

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

export type Brand = {
  id: string
  name: string
  slug: string
  logo: string | null
  isActive: boolean
  sortOrder: number
  createdAt: string
  productCount?: number
}

export type City = {
  id: string
  name: string
  slug: string
  isActive: boolean
  sortOrder: number
  areas?: Area[]
  shopCount?: number
}

export type Area = {
  id: string
  name: string
  slug: string
  cityId: string
  isActive: boolean
  sortOrder: number
  createdAt: string
}

// Admin/Seller user list item (returned by /api/users)
export type AdminUser = {
  id: string
  email: string
  name: string
  phone: string | null
  role: 'super_admin' | 'shop_admin' | 'customer'
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  shop?: { id: string; name: string; slug: string } | null
}

// Storefront filter state — serialised into the /api/products query string.
export type ProductFilters = {
  shopId?: string
  shop?: string
  category?: string
  search?: string
  featured?: boolean
  active?: 'all' | 'true' | 'false'
  freeShipping?: boolean
  cityId?: string
  areaId?: string
  priceMin?: number
  priceMax?: number
  brandId?: string
  ratingMin?: number
  discount?: boolean
  inStock?: boolean
  tags?: string
  sort?: string
  limit?: number
}
