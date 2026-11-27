import { redirect } from 'next/navigation'
import { StorefrontApp } from '@/components/storefront/storefront-app'
import { StorefrontLoadingFallback } from '@/components/shared/loading-fallbacks'
import { Suspense } from 'react'

/**
 * STOREFRONT AREA — home route (`/`).
 *
 * The storefront is grouped under `src/app/(storefront)/` and holds every
 * customer-facing page: home, product pages, category pages, blog, custom
 * pages, and the customer account area.
 *
 * Legacy query params are still honored:
 *   ?view=admin  → redirected to the dedicated /admin area
 *   ?shop=slug   → deep-link straight into a shop
 *   ?search=…    → storefront with a pre-filled search
 */
export default async function StorefrontHome({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const view = typeof params.view === 'string' ? params.view : undefined
  const shop = typeof params.shop === 'string' ? params.shop : undefined
  const search = typeof params.search === 'string' ? params.search : undefined

  // Backward compatibility: old links & Supabase magic links point at /?view=admin
  if (view === 'admin') redirect('/admin')

  return (
    <Suspense fallback={<StorefrontLoadingFallback />}>
      <StorefrontApp initialShop={shop} initialSearch={search} />
    </Suspense>
  )
}
