import { Suspense } from 'react'
import { AppRouter } from '@/components/app-router'

export default function Home() {
  return (
    <Suspense fallback={null}>
      <AppRouter />
    </Suspense>
  )
}
