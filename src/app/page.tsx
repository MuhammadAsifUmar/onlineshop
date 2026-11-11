import { Suspense } from 'react'
import { AppRouter } from '@/components/app-router'
import { StorefrontLoadingFallback, AdminLoadingFallback } from '@/components/loading-fallbacks'

// In Next.js 16, page.tsx is a server component and `searchParams` is a Promise
// we can await on the server. This lets us render the CORRECT skeleton during SSR
// (no white flash) instead of waiting for client hydration.
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const view = typeof params.view === 'string' ? params.view : undefined
  const isAdmin = view === 'admin'

  return (
    <Suspense fallback={isAdmin ? <AdminLoadingFallback /> : <StorefrontLoadingFallback />}>
      <AppRouter />
    </Suspense>
  )
}
