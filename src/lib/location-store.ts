'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * VisitorLocation — the shopper's selected city, kept in localStorage so the
 * "near you" feed and the area-wise filter stay consistent across the session.
 * Optional and anonymous (no account needed). Defaults to no selection, which
 * makes the storefront fall back to national trending.
 */
type LocationState = {
  cityId: string | null
  cityName: string | null
  setCity: (cityId: string | null, cityName: string | null) => void
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      cityId: null,
      cityName: null,
      setCity: (cityId, cityName) => set({ cityId, cityName }),
    }),
    { name: 'mp-visitor-city' }
  )
)
