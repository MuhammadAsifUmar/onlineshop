import { Suspense } from 'react'
import { AppRouter, SmartLoadingFallback } from '@/components/app-router'

export default function Home() {
  return (
    <Suspense fallback={<SmartLoadingFallback />}>
      <AppRouter />
    </Suspense>
  )
}
