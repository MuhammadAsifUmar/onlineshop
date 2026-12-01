'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import type { Shop, Product, HeroSlide, SettingsMap, Order, DashboardStats, Category, PaymentGateway, SocialLink, CustomPage, ShippingCourier, Discount, Review, Article, FlashSale, SiteTag, VisitStats, AuthUser, Brand, City, Area, AdminUser } from '@/lib/types'

export const qk = {
  auth: ['auth', 'me'] as const,
  shops: ['shops'] as const,
  shop: (slug: string) => ['shop', slug] as const,
  products: (params?: Record<string, any>) => ['products', params] as const,
  product: (slug: string) => ['product', slug] as const,
  categories: ['categories'] as const,
  hero: ['hero'] as const,
  settings: ['settings'] as const,
  tags: ['site-tags'] as const,
  activeTags: (location?: string) => ['site-tags', 'active', location] as const,
  visitStats: ['visit-stats'] as const,
  flashSales: ['flash-sales'] as const,
  allFlashSales: ['flash-sales', 'all'] as const,
  orders: (params?: Record<string, any>) => ['orders', params] as const,
  stats: ['stats'] as const,
  gateways: ['gateways'] as const,
  activeGateways: ['gateways', 'active'] as const,
  social: ['social-links'] as const,
  activeSocial: ['social-links', 'active'] as const,
  pages: ['custom-pages'] as const,
  publishedPages: ['custom-pages', 'published'] as const,
  couriers: ['couriers'] as const,
  activeCouriers: ['couriers', 'active'] as const,
  discounts: ['discounts'] as const,
  activeDiscounts: ['discounts', 'active'] as const,
  reviews: (params?: Record<string, any>) => ['reviews', params] as const,
  articles: ['articles'] as const,
  publishedArticles: ['articles', 'published'] as const,
  brands: ['brands'] as const,
  activeBrands: ['brands', 'active'] as const,
  cities: ['cities'] as const,
  activeCities: ['cities', 'active'] as const,
  users: ['users'] as const,
  contactRequests: ['contact-requests'] as const,
  auditLog: ['audit-log'] as const,
  recommendations: (kind: string, params?: Record<string, any>) => ['recommendations', kind, params] as const,
}

/* ------------------------------ AUTH (marketplace) ---------------------------- */

/** Resolve the signed-in marketplace user on mount; syncs the auth store. */
export function useAuth() {
  const setUser = useAuthStore((s) => s.setUser)
  return useQuery<{ user: AuthUser | null; shop: any; needsBootstrap?: boolean }>({
    queryKey: qk.auth,
    queryFn: async () => {
      const data = await apiFetch<{ user: AuthUser | null; shop: any; needsBootstrap?: boolean }>('/api/auth/me')
      setUser(data.user, data.shop)
      return data
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useRegister() {
  const qc = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: (data: {
      name: string
      email: string
      password: string
      phone?: string
      shopName: string
      shopDescription: string
      shopColor?: string
      shopTagline?: string
      cityId?: string
    }) => apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: (data: any) => {
      setUser(data.user, data.shop)
      qc.invalidateQueries({ queryKey: qk.auth })
      qc.invalidateQueries({ queryKey: qk.shops })
    },
  })
}

export function useLogin() {
  const qc = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: (data: any) => {
      setUser(data.user, data.shop ?? null)
      qc.invalidateQueries({ queryKey: qk.auth })
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  const logout = useAuthStore((s) => s.logout)
  return useMutation({
    mutationFn: () => apiFetch('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      logout()
      qc.invalidateQueries({ queryKey: qk.auth })
    },
  })
}

/* ------------------------------ BRANDS --------------------------------------- */

export function useBrands(activeOnly = false) {
  return useQuery<Brand[]>({
    queryKey: activeOnly ? qk.activeBrands : qk.brands,
    queryFn: () => apiFetch(`/api/brands${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSaveBrand() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Brand> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/brands/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/brands', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.brands })
      qc.invalidateQueries({ queryKey: qk.activeBrands })
    },
  })
}

export function useDeleteBrand() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/brands/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.brands })
      qc.invalidateQueries({ queryKey: qk.activeBrands })
    },
  })
}

/* ------------------------------ CITIES & AREAS ------------------------------- */

export function useCities(activeOnly = false) {
  return useQuery<City[]>({
    queryKey: activeOnly ? qk.activeCities : qk.cities,
    queryFn: () => apiFetch(`/api/cities${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSaveCity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<City> & { id?: string; areaNames?: string[] }) =>
      data.id
        ? apiFetch(`/api/cities/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/cities', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.cities })
      qc.invalidateQueries({ queryKey: qk.activeCities })
    },
  })
}

export function useDeleteCity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/cities/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.cities })
      qc.invalidateQueries({ queryKey: qk.activeCities })
    },
  })
}

export function useSaveArea() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Area> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/cities/areas/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/cities/areas', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.cities })
      qc.invalidateQueries({ queryKey: qk.activeCities })
    },
  })
}

export function useDeleteArea() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/cities/areas/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.cities })
      qc.invalidateQueries({ queryKey: qk.activeCities })
    },
  })
}

/* ------------------------------ USERS (admin/seller mgmt) --------------------- */

export function useUsers() {
  return useQuery<AdminUser[]>({
    queryKey: qk.users,
    queryFn: () => apiFetch('/api/users'),
  })
}

export function useSaveUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<AdminUser> & { id?: string; password?: string }) =>
      data.id
        ? apiFetch(`/api/users/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/users', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users }),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users }),
  })
}

/* ------------------------------ ADMIN APPROVALS + PERMISSIONS ---------------- */

export function useApproveSeller() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, action, reason }: { userId: string; action: 'approve' | 'reject'; reason?: string }) =>
      apiFetch('/api/admin/approve-seller', {
        method: 'POST',
        body: JSON.stringify({ userId, action, reason }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.users })
      qc.invalidateQueries({ queryKey: qk.shops })
      qc.invalidateQueries({ queryKey: qk.contactRequests })
    },
  })
}

export function useUpdatePermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, permissions, reset }: { userId: string; permissions?: string[]; reset?: boolean }) => {
      const qs = new URLSearchParams({ userId })
      return apiFetch(`/api/admin/permissions?${qs.toString()}`, {
        method: 'PUT',
        body: JSON.stringify(reset ? { reset: true } : { permissions }),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.users }),
  })
}

/* ------------------------------ CONTACT REQUESTS ------------------------------ */

export function useContactRequests(status?: string) {
  return useQuery<any[]>({
    queryKey: qk.contactRequests,
    queryFn: () => {
      const qs = status ? `?status=${encodeURIComponent(status)}` : ''
      return apiFetch(`/api/admin/contact-requests${qs}`)
    },
  })
}

export function useUpdateContactRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, replyNote }: { id: string; status?: string; replyNote?: string }) =>
      apiFetch(`/api/admin/contact-requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, replyNote }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.contactRequests }),
  })
}

export function useSendContact() {
  return useMutation({
    mutationFn: (data: {
      name: string; email: string; phone: string; whatsapp?: string;
      shopName?: string; cityId?: string; message: string; intent?: string;
    }) => apiFetch('/api/contact', { method: 'POST', body: JSON.stringify(data) }),
  })
}

/* ------------------------------ SHOP CONTACT + COMMISSION --------------------- */

export function useShopContact(shopId?: string, slug?: string) {
  return useQuery<any>({
    queryKey: ['shop-contact', shopId, slug],
    queryFn: () => {
      const qs = new URLSearchParams()
      if (shopId) qs.set('shopId', shopId)
      if (slug) qs.set('slug', slug)
      return apiFetch(`/api/shop-contact?${qs.toString()}`)
    },
    enabled: !!(shopId || slug),
  })
}

export function useUpdateShopContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ shopId, ...data }: { shopId: string } & Record<string, any>) => {
      const qs = new URLSearchParams({ shopId })
      return apiFetch(`/api/admin/shop-contact?${qs.toString()}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shop-contact'] }),
  })
}

export function useUpdateShopCommission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ shopId, commissionPercent, status }: { shopId: string; commissionPercent?: number; status?: 'approved' | 'suspended' }) => {
      const qs = new URLSearchParams({ shopId })
      return apiFetch(`/api/admin/shop-commission?${qs.toString()}`, {
        method: 'PUT',
        body: JSON.stringify({ commissionPercent, status }),
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.shops })
      qc.invalidateQueries({ queryKey: qk.users })
    },
  })
}

/* ------------------------------ AUDIT LOG ------------------------------------- */

export function useAuditLog(limit = 100, action?: string) {
  return useQuery<any[]>({
    queryKey: qk.auditLog,
    queryFn: () => {
      const qs = new URLSearchParams()
      if (limit) qs.set('limit', String(limit))
      if (action) qs.set('action', action)
      return apiFetch(`/api/admin/audit-log?${qs.toString()}`)
    },
  })
}

/* ------------------------------ ANALYTICS ------------------------------------- */

export function useAnalytics(days = 30) {
  return useQuery<any>({
    queryKey: ['admin-analytics', days],
    queryFn: () => apiFetch(`/api/admin/analytics?days=${days}`),
    staleTime: 60 * 1000,
  })
}

export function useVerifyShop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ shopId, level }: { shopId: string; level: string }) => {
      const qs = new URLSearchParams({ shopId })
      return apiFetch(`/api/admin/verify-shop?${qs.toString()}`, { method: 'PUT', body: JSON.stringify({ level }) })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.shops })
      qc.invalidateQueries({ queryKey: ['admin-analytics'] })
    },
  })
}

/* ------------------------------ PLATFORM SETTINGS ---------------------------- */

export function usePlatformSettings() {
  return useQuery<Record<string, string>>({
    queryKey: ['platform-settings'],
    queryFn: () => apiFetch('/api/admin/platform'),
    staleTime: 30 * 1000,
  })
}

export function useSavePlatformSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (settings: Record<string, string>) =>
      apiFetch('/api/admin/platform', { method: 'PUT', body: JSON.stringify(settings) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-settings'] }),
  })
}

/* ------------------------------ BACKUP / RESTORE ---------------------------- */

export function useExportBackup() {
  return useMutation({
    mutationFn: async () => {
      // Trigger the download in the browser directly (returns a file blob).
      const res = await fetch('/api/admin/backup')
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || 'Export failed')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      a.href = url
      a.download = `marketplace-backup-${ts}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      return { ok: true }
    },
  })
}

export function useImportBackup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text()
      const json = JSON.parse(text) // throws on invalid JSON
      const res = await fetch('/api/admin/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      return data
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

/* ------------------------------ PRODUCT SCANNER ----------------------------- */

export function useScanProduct() {
  return useMutation({
    mutationFn: (code: string) => apiFetch(`/api/products/scan?code=${encodeURIComponent(code)}`),
  })
}

export function useScanUpdateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ code, ...patch }: { code: string; stock?: number; price?: number; compareAtPrice?: number }) => {
      const qs = new URLSearchParams({ code })
      return apiFetch(`/api/products/scan?${qs.toString()}`, { method: 'PATCH', body: JSON.stringify(patch) })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

/* ------------------------------ NOTIFICATIONS ------------------------------- */

export function useNotifications(unreadOnly = false) {
  return useQuery<{ notifications: any[]; unreadCount: number }>({
    queryKey: ['notifications', unreadOnly],
    queryFn: () => apiFetch(`/api/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000, // poll every 30s for new notifications
  })
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { id?: string; all?: boolean }) =>
      apiFetch('/api/notifications', { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

/* ------------------------------ RECOMMENDATIONS ------------------------------ */

export function useRecommendations(
  kind: 'trending' | 'foryou' | 'nearyou' | 'related',
  params?: Record<string, any>
) {
  return useQuery<Product[]>({
    queryKey: qk.recommendations(kind, params),
    queryFn: () => {
      const qs = new URLSearchParams()
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
        })
      }
      const q = qs.toString()
      return apiFetch(`/api/recommendations/${kind}${q ? `?${q}` : ''}`)
    },
    staleTime: 60 * 1000,
  })
}

/* ------------------------------ PRODUCT VIEW TRACKING ------------------------- */

/** Fire-and-forget: record that the visitor viewed a product detail page. */
export function trackProductView(productId: string, cityId?: string) {
  if (typeof window === 'undefined') return
  // Reuse the same anonymous session id as the VisitTracker so the two feeds
  // (page views + product views) describe one visitor journey.
  let sessionId = ''
  try {
    const k = 'ab-visitor-session'
    sessionId = localStorage.getItem(k) || ''
    if (!sessionId) {
      sessionId =
        'randomUUID' in crypto ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(k, sessionId)
    }
  } catch {
    sessionId = `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
  const qs = new URLSearchParams({ productId, sessionId })
  if (cityId) qs.set('cityId', cityId)
  // Best-effort POST; never blocks the UI.
  fetch(`/api/products/view?${qs.toString()}`, { method: 'POST' }).catch(() => {})
}

// ---------- SHOPS ----------
// `useShops()` → common marketplace (ALL approved shops) — used by the storefront.
// `useShops(true)` → admin context (a shop_admin sees ONLY their own shop).
export function useShops(admin = false) {
  return useQuery<Shop[]>({
    queryKey: admin ? [...qk.shops, 'admin'] : qk.shops,
    queryFn: () => apiFetch(admin ? '/api/shops?admin=true' : '/api/shops'),
  })
}

export function useShop(slug: string) {
  return useQuery<Shop>({
    queryKey: qk.shop(slug),
    queryFn: () => apiFetch(`/api/shops/${slug}`),
    enabled: !!slug,
  })
}

export function useSaveShop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Shop> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/shops/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/shops', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.shops })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

export function useDeleteShop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/shops/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.shops })
      qc.invalidateQueries({ queryKey: qk.products() })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

// ---------- PRODUCTS ----------
export function useProducts(params?: Record<string, any>) {
  return useQuery<Product[]>({
    queryKey: qk.products(params),
    queryFn: () => {
      const qs = new URLSearchParams()
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
        })
      }
      const q = qs.toString()
      return apiFetch(`/api/products${q ? `?${q}` : ''}`)
    },
  })
}

export function useProduct(slug: string) {
  return useQuery<Product>({
    queryKey: qk.product(slug),
    queryFn: () => apiFetch(`/api/products/${slug}`),
    enabled: !!slug,
  })
}

export function useSaveProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Product> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/products/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/products', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

// ---------- CATEGORIES ----------
export function useCategories(shopId?: string) {
  return useQuery<Category[]>({
    queryKey: shopId ? ['categories', shopId] : qk.categories,
    queryFn: () =>
      apiFetch(`/api/categories${shopId ? `?shopId=${shopId}` : ''}`),
  })
}

// ---------- HERO ----------
export function useHeroSlides(all = false) {
  return useQuery<HeroSlide[]>({
    queryKey: all ? ['hero', 'all'] : qk.hero,
    queryFn: () => apiFetch(`/api/hero${all ? '?all=true' : ''}`),
  })
}

export function useSaveHeroSlide() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<HeroSlide> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/hero/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/hero', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.hero }),
  })
}

export function useDeleteHeroSlide() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/hero/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.hero }),
  })
}

// ---------- SETTINGS ----------
export function useSettings() {
  return useQuery<SettingsMap>({
    queryKey: qk.settings,
    queryFn: () => apiFetch('/api/settings'),
  })
}

export function useSaveSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (settings: SettingsMap) =>
      apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify(settings) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.settings }),
  })
}

// ---------- ORDERS ----------
export function useOrders(params?: Record<string, any>) {
  return useQuery<Order[]>({
    queryKey: qk.orders(params),
    queryFn: () => {
      const qs = new URLSearchParams()
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
        })
      }
      const q = qs.toString()
      return apiFetch(`/api/orders${q ? `?${q}` : ''}`)
    },
  })
}

export function useCreateOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) =>
      apiFetch('/api/orders', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

// Payment confirmation — admin manually confirms they received the money
// (COD collected by rider, Easypaisa transfer verified, bank deposit confirmed, etc.)
// Only confirmed payments count toward dashboard revenue.
export function useConfirmPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, paymentStatus, paymentMethod, paymentNotes, paymentConfirmedBy }: {
      id: string
      paymentStatus: 'unpaid' | 'received' | 'refunded'
      paymentMethod?: string | null
      paymentNotes?: string | null
      paymentConfirmedBy?: string
    }) =>
      apiFetch(`/api/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ paymentStatus, paymentMethod, paymentNotes, paymentConfirmedBy }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

export function useDeleteOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/orders/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: qk.stats })
    },
  })
}

// ---------- PAYMENT GATEWAYS ----------
export function usePaymentGateways(activeOnly = false) {
  return useQuery<PaymentGateway[]>({
    queryKey: activeOnly ? qk.activeGateways : qk.gateways,
    queryFn: () => apiFetch(`/api/payment-gateways${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSavePaymentGateway() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<PaymentGateway> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/payment-gateways/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/payment-gateways', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gateways })
      qc.invalidateQueries({ queryKey: qk.activeGateways })
    },
  })
}

export function useDeletePaymentGateway() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/payment-gateways/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.gateways })
      qc.invalidateQueries({ queryKey: qk.activeGateways })
    },
  })
}

// ---------- SOCIAL LINKS ----------
export function useSocialLinks(activeOnly = false) {
  return useQuery<SocialLink[]>({
    queryKey: activeOnly ? qk.activeSocial : qk.social,
    queryFn: () => apiFetch(`/api/social-links${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSaveSocialLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<SocialLink> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/social-links/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/social-links', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.social })
      qc.invalidateQueries({ queryKey: qk.activeSocial })
    },
  })
}

export function useDeleteSocialLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/social-links/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.social })
      qc.invalidateQueries({ queryKey: qk.activeSocial })
    },
  })
}

// ---------- CUSTOM PAGES ----------
export function useCustomPages(publishedOnly = false) {
  return useQuery<CustomPage[]>({
    queryKey: publishedOnly ? qk.publishedPages : qk.pages,
    queryFn: () => apiFetch(`/api/custom-pages${publishedOnly ? '?published=true' : ''}`),
  })
}

export function useSaveCustomPage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<CustomPage> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/custom-pages/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/custom-pages', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pages })
      qc.invalidateQueries({ queryKey: qk.publishedPages })
    },
  })
}

export function useDeleteCustomPage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/custom-pages/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.pages })
      qc.invalidateQueries({ queryKey: qk.publishedPages })
    },
  })
}

// ---------- COURIERS ----------
export function useCouriers(activeOnly = false) {
  return useQuery<ShippingCourier[]>({
    queryKey: activeOnly ? qk.activeCouriers : qk.couriers,
    queryFn: () => apiFetch(`/api/couriers${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSaveCourier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<ShippingCourier> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/couriers/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/couriers', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.couriers })
      qc.invalidateQueries({ queryKey: qk.activeCouriers })
    },
  })
}

export function useDeleteCourier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/couriers/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.couriers })
      qc.invalidateQueries({ queryKey: qk.activeCouriers })
    },
  })
}

// ---------- DISCOUNTS ----------
export function useDiscounts(activeOnly = false) {
  return useQuery<Discount[]>({
    queryKey: activeOnly ? qk.activeDiscounts : qk.discounts,
    queryFn: () => apiFetch(`/api/discounts${activeOnly ? '?active=true' : ''}`),
  })
}

export function useSaveDiscount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Discount> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/discounts/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/discounts', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.discounts })
      qc.invalidateQueries({ queryKey: qk.activeDiscounts })
    },
  })
}

export function useDeleteDiscount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/discounts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.discounts })
      qc.invalidateQueries({ queryKey: qk.activeDiscounts })
    },
  })
}

// ---------- REVIEWS ----------
export function useReviews(params?: Record<string, any>) {
  return useQuery<Review[]>({
    queryKey: qk.reviews(params),
    queryFn: () => {
      const qs = new URLSearchParams()
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
        })
      }
      const q = qs.toString()
      return apiFetch(`/api/reviews${q ? `?${q}` : ''}`)
    },
  })
}

export function useSaveReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Review> & { id?: string }) =>
      apiFetch(`/api/reviews/${data.id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  })
}

// Customer-facing: submit a new review (POST). Goes to pending status.
export function useCreateReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) =>
      apiFetch('/api/reviews', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  })
}

export function useDeleteReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/reviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  })
}

// ---------- ARTICLES (blog) ----------
export function useArticles(publishedOnly = false) {
  return useQuery<Article[]>({
    queryKey: publishedOnly ? qk.publishedArticles : qk.articles,
    queryFn: () => apiFetch(`/api/articles${publishedOnly ? '?published=true' : ''}`),
  })
}

export function useSaveArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Article> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/articles/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/articles', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.articles })
      qc.invalidateQueries({ queryKey: qk.publishedArticles })
    },
  })
}

export function useDeleteArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/articles/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.articles })
      qc.invalidateQueries({ queryKey: qk.publishedArticles })
    },
  })
}

// ---------- FLASH DEALS (Daraz/Amazon-style lightning deals) ----------
export function useFlashSales(all = false) {
  return useQuery<FlashSale[]>({
    queryKey: all ? qk.allFlashSales : qk.flashSales,
    queryFn: () => apiFetch(`/api/flash-sales${all ? '?all=true' : ''}`),
  })
}

export function useSaveFlashSale() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<FlashSale> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/flash-sales/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/flash-sales', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.flashSales })
      qc.invalidateQueries({ queryKey: qk.allFlashSales })
    },
  })
}

export function useDeleteFlashSale() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/flash-sales/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.flashSales })
      qc.invalidateQueries({ queryKey: qk.allFlashSales })
    },
  })
}

// ---------- SITE TAGS & BADGES (admin-managed storefront labels) ----------
export function useSiteTags(activeOnly = false, location?: string) {
  return useQuery<SiteTag[]>({
    queryKey: activeOnly ? qk.activeTags(location) : qk.tags,
    queryFn: () => {
      const qs = new URLSearchParams()
      if (activeOnly) qs.set('active', 'true')
      if (location) qs.set('location', location)
      const q = qs.toString()
      return apiFetch(`/api/tags${q ? `?${q}` : ''}`)
    },
    // Tags rarely change and are shown site-wide — cache longer
    staleTime: 5 * 60 * 1000,
  })
}

export function useSaveSiteTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<SiteTag> & { id?: string }) =>
      data.id
        ? apiFetch(`/api/tags/${data.id}`, { method: 'PUT', body: JSON.stringify(data) })
        : apiFetch('/api/tags', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tags })
      qc.invalidateQueries({ queryKey: ['site-tags'] })
    },
  })
}

export function useDeleteSiteTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/tags/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tags })
      qc.invalidateQueries({ queryKey: ['site-tags'] })
    },
  })
}

// ---------- VISITOR ANALYTICS ----------
export function useVisitStats() {
  return useQuery<VisitStats>({
    queryKey: qk.visitStats,
    queryFn: () => apiFetch('/api/visits'),
    staleTime: 60 * 1000,
    refetchInterval: 90 * 1000, // keep the "live now" pill fresh
  })
}

// ---------- DASHBOARD STATS ----------
export function useStats() {
  return useQuery<DashboardStats>({
    queryKey: qk.stats,
    queryFn: () => apiFetch('/api/stats'),
  })
}

// ---------- SEED ----------
export function useSeed() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch('/api/seed', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries()
    },
  })
}

// ---------- NEWSLETTER SUBSCRIBERS ----------
export type Subscriber = {
  id: string
  email: string
  name: string | null
  source: string
  isActive: boolean
  createdAt: string
}

export function useSubscribers() {
  return useQuery<Subscriber[]>({
    queryKey: ['subscribers'],
    queryFn: () => apiFetch('/api/newsletter'),
  })
}
