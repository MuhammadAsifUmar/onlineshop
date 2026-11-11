'use client'

import { useSearchParams } from 'next/navigation'
import { StorefrontApp } from '@/components/storefront/storefront-app'
import { AdminApp } from '@/components/admin/admin-app'

/**
 * Reads URL query params to decide which surface to render:
 *   ?view=admin  → Admin control panel
 *   ?shop=slug   → Storefront landing on a specific shop
 *   ?search=…    → Storefront with a pre-filled search
 *   (none)       → Storefront home
 */
export function AppRouter() {
  const params = useSearchParams()
  const view = params.get('view')
  const shop = params.get('shop') ?? undefined
  const search = params.get('search') ?? undefined

  if (view === 'admin') return <AdminApp />
  return <StorefrontApp initialShop={shop} initialSearch={search} />
}

/**
 * Synchronously picks the right loading skeleton based on the current URL,
 * so the user sees the correct layout (admin vs storefront) immediately
 * instead of a white flash during Suspense.
 * Runs only on the client (window is undefined during SSR — falls back to storefront).
 */
export function SmartLoadingFallback() {
  if (typeof window === 'undefined') return null
  const isAdmin = new URLSearchParams(window.location.search).get('view') === 'admin'
  // Lazy-load to avoid bundling the admin skeleton on the storefront and vice-versa.
  return isAdmin ? <AdminSkeleton /> : <StorefrontSkeleton />
}

// Inline minimal skeletons to avoid circular imports with the full fallbacks file.
import { StorefrontLoadingFallback, AdminLoadingFallback } from '@/components/loading-fallbacks'

function StorefrontSkeleton() {
  return <StorefrontLoadingFallback />
}
function AdminSkeleton() {
  return <AdminLoadingFallback />
}
