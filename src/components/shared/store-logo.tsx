'use client'

import { Store } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSettings } from '@/lib/queries'

/**
 * StoreLogo — renders the admin-uploaded logo (Settings → Store identity),
 * falling back to the default Store icon when none is set.
 *
 * Used in: storefront header + footer, admin sidebar + login, printed invoices.
 * `size` accepts any Tailwind size classes; the image is object-contain'ed.
 */
export function StoreLogo({
  className,
  iconClassName = 'size-5',
  alt,
}: {
  /** Classes for the logo box (e.g. "size-9 rounded-md") */
  className?: string
  /** Classes for the fallback icon */
  iconClassName?: string
  alt?: string
}) {
  const { data: settings } = useSettings()
  const logo = settings?.storeLogo

  if (logo) {
    return (
      <span
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-md border bg-background shrink-0',
          className
        )}
      >
        <img
          src={logo}
          alt={alt ?? 'Store logo'}
          className="h-full w-full object-contain p-0.5"
        />
      </span>
    )
  }

  return (
    <span
      className={cn(
        'flex items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm shrink-0',
        className
      )}
    >
      <Store className={iconClassName} />
    </span>
  )
}
