/**
 * Customer profile store for the marketplace.
 *
 * Phone-first customer accounts (no password — lightweight, like Daraz/Shopify).
 * The customer signs in with phone + name; we persist a local profile so they
 * can see their order history (looked up by phone OR email) and check out
 * faster (auto-filled contact + address).
 *
 * Why no password? Customers hate passwords. Phone + name is enough for order
 * history + fast checkout. The order itself is the "proof of purchase" — they
 * can always track an order by order number + phone even without signing in.
 *
 * When Supabase Auth is configured later, this same store holds the Supabase
 * user's phone/email/name, but the actual auth is handled by Supabase.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type CustomerProfile = {
  name: string
  phone: string
  email: string
  address: string
  city: string
  zip: string
  signedInAt: string | null
}

type CustomerState = {
  profile: CustomerProfile | null
  signIn: (profile: Partial<CustomerProfile> & { phone: string }) => void
  updateProfile: (updates: Partial<CustomerProfile>) => void
  signOut: () => void
  isSignedIn: () => boolean
}

const EMPTY: CustomerProfile = {
  name: '',
  phone: '',
  email: '',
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
      isSignedIn: () => !!get().profile?.phone,
    }),
    { name: 'abs-customer' }
  )
)
