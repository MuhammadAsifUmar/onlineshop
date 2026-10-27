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
