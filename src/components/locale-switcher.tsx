'use client'

import { useEffect } from 'react'
import { Languages, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLocale, LOCALES, getDir, type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Sets <html lang> + <html dir> to match the active locale, so RTL (Urdu/Pashto)
 * is applied globally. Mounted once in the layout (via Providers) so it runs app-wide.
 */
export function LocaleDirSync() {
  const locale = useLocale((s) => s.locale)
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.lang = locale
    document.documentElement.dir = getDir(locale)
  }, [locale])
  return null
}

/**
 * Language dropdown switcher — used in storefront header + admin topbar.
 */
export function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale((s) => s.locale)
  const setLocale = useLocale((s) => s.setLocale)
  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? 'icon' : 'sm'}
          aria-label="Change language"
          className={cn('gap-1.5', compact && 'size-9')}
        >
          <Languages className="size-4" />
          {!compact && <span className="text-xs">{current.nativeLabel}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
          Language · زبان · ژبه
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LOCALES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onSelect={() => setLocale(l.code as Locale)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <span className="text-sm">{l.nativeLabel}</span>
              <span className="text-xs text-muted-foreground">{l.label}</span>
            </span>
            {l.code === locale && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
