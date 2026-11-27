'use client'

import { useState, useEffect } from 'react'
import { MapPin, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCities } from '@/lib/queries'
import { useLocationStore } from '@/lib/location-store'

/**
 * CitySelector — lets a shopper pick their city. Stored anonymously in
 * localStorage; drives the "near you" feed + the area-wise filter. Defaults
 * to "All Pakistan" (no selection).
 */
export function CitySelector() {
  const { data: cities } = useCities(true)
  const cityId = useLocationStore((s) => s.cityId)
  const cityName = useLocationStore((s) => s.cityName)
  const setCity = useLocationStore((s) => s.setCity)
  const [mounted, setMounted] = useState(false)
  // One-time mount flag so the persisted city (localStorage) only renders on
  // the client — avoids a server/client hydration mismatch for the label.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 px-2" aria-label="Select your city">
          <MapPin className="size-4 text-primary" />
          <span className="hidden max-w-24 truncate lg:inline">
            {mounted && cityName ? cityName : 'All Pakistan'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Deliver to</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => setCity(null, null)}
          className={!cityId ? 'font-semibold' : ''}
        >
          <MapPin className="size-4" /> All Pakistan
          {!cityId && <Check className="ml-auto size-4 text-primary" />}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="max-h-64 overflow-y-auto">
          {(cities ?? []).map((c) => (
            <DropdownMenuItem
              key={c.id}
              onSelect={() => setCity(c.id, c.name)}
              className={cityId === c.id ? 'font-semibold' : ''}
            >
              <MapPin className="size-4" /> {c.name}
              {cityId === c.id && <Check className="ml-auto size-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
