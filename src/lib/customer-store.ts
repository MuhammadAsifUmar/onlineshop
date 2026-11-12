/**
 * Customer profile store for Asif's Brothers Store.
 *
 * In demo mode (no Supabase): the customer "signs in" by entering their email + name,
 * which creates a local profile persisted to localStorage. Checkout auto-fills from
 * this profile. Order history is looked up by email.
 *
 * When Supabase Auth is configured (live mode): this same store holds the Supabase
 * user's email + name, but the actual auth is handled by Supabase. The localStorage
 * profile is supplemented by the Supabase session.
 *
 * Either way, the customer UX is the same: sign in once → fast checkout → order history.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type CustomerProfile = {
  name: string
  email: string
  phone: string
  address: string
  city: string
  zip: string
  signedInAt: string | null
}

type CustomerState = {
  profile: CustomerProfile | null
  signIn: (profile: Partial<CustomerProfile> & { email: string }) => void
  updateProfile: (updates: Partial<CustomerProfile>) => void
  signOut: () => void
  isSignedIn: () => boolean
}

const EMPTY: CustomerProfile = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  zip: '',
  signedInAt: null,
}

export const useCustomer = create<CustomerState>()(
  persist(
    (set, get) => ({
      profile: null,
      signIn: (profile) =>
        set((state) => ({
          profile: {
            ...EMPTY,
            ...(state.profile ?? {}),
            ...profile,
            signedInAt: new Date().toISOString(),
          },
        })),
      updateProfile: (updates) =>
        set((state) =>
          state.profile ? { profile: { ...state.profile, ...updates } } : state
        ),
      signOut: () => set({ profile: null }),
      isSignedIn: () => !!get().profile?.email,
    }),
    { name: 'abs-customer' }
  )
)
