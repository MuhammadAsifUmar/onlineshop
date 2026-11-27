'use client'

import { create } from 'zustand'
import type { AuthUser } from '@/lib/types'

/**
 * Client-side marketplace auth state.
 * Hydrated from /api/auth/me on mount (see useAuth in queries.ts).
 * The session cookie is httpOnly so the client never stores the token — it
 * just mirrors the resolved user for UI gating (header, seller CTA, admin).
 */
type AuthState = {
  user: AuthUser | null
  shop: { id: string; name: string; slug: string; color: string; logo: string } | null
  status: 'loading' | 'authenticated' | 'guest'
  setUser: (u: AuthUser | null, shop?: any) => void
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  shop: null,
  status: 'loading',
  setUser: (user, shop) =>
    set({ user, shop: shop ?? null, status: user ? 'authenticated' : 'guest' }),
  logout: async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    set({ user: null, shop: null, status: 'guest' })
  },
}))
