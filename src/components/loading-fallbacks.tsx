'use client'

/**
 * Loading fallbacks shown while AppRouter resolves useSearchParams (Suspense).
 * Without this, the page flashes white — this gives users immediate feedback.
 * Both use the brand color + keep the layout stable to avoid layout shift.
 */

export function StorefrontLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Announcement bar placeholder */}
      <div className="h-9 bg-primary/10 animate-pulse" />

      {/* Header skeleton */}
      <header className="sticky top-0 z-40 w-full border-b bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <div className="size-9 rounded-md bg-muted animate-pulse" />
          <div className="h-5 w-32 rounded bg-muted animate-pulse" />
          <div className="ml-auto flex items-center gap-2">
            <div className="size-9 rounded-full bg-muted animate-pulse" />
            <div className="size-9 rounded-full bg-muted animate-pulse" />
            <div className="size-9 rounded-full bg-muted animate-pulse" />
          </div>
        </div>
      </header>

      {/* Hero skeleton */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="h-72 sm:h-96 rounded-xl bg-muted animate-pulse" />
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-muted animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 rounded-lg bg-muted animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </div>
      </main>

      {/* Footer skeleton */}
      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-24 rounded bg-muted animate-pulse" />
                <div className="h-3 w-32 rounded bg-muted animate-pulse" />
                <div className="h-3 w-28 rounded bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}

export function AdminLoadingFallback() {
  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar skeleton */}
      <aside className="hidden md:flex w-60 h-screen sticky top-0 bg-sidebar border-r flex-col p-3">
        <div className="h-16 flex items-center gap-2.5 px-2 border-b mb-3">
          <div className="size-9 rounded-lg bg-muted animate-pulse" />
          <div className="space-y-1.5">
            <div className="h-4 w-24 rounded bg-muted animate-pulse" />
            <div className="h-3 w-16 rounded bg-muted animate-pulse" />
          </div>
        </div>
        <div className="space-y-1">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 rounded-md bg-muted animate-pulse" style={{ animationDelay: `${i * 60}ms` }} />
          ))}
        </div>
      </aside>

      {/* Main column skeleton */}
      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b flex items-center gap-3 px-4 md:px-6">
          <div className="space-y-1.5">
            <div className="h-5 w-40 rounded bg-muted animate-pulse" />
            <div className="h-3 w-56 rounded bg-muted animate-pulse" />
          </div>
          <div className="ml-auto size-9 rounded-full bg-muted animate-pulse" />
        </header>
        <main className="flex-1 p-4 md:p-6 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" style={{ animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
          <div className="h-72 rounded-lg bg-muted animate-pulse" />
          <div className="h-72 rounded-lg bg-muted animate-pulse" />
        </main>
      </div>
    </div>
  )
}
