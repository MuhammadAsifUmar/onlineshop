'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { LocaleDirSync } from '@/components/shared/locale-switcher'
import { VisitTracker } from '@/components/shared/visit-tracker'

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  )
  return (
    <QueryClientProvider client={client}>
      <LocaleDirSync />
      {children}
      {/* Anonymous visitor tracking + public "live visitors" pill (storefront only) */}
      <VisitTracker />
    </QueryClientProvider>
  )
}
