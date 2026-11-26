'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { parsePriceBreaks } from '@/lib/api'
import type { Product } from '@/lib/types'

/**
 * Wishlist store (Amazon / AliExpress-style "saved items").
 * Persisted to localStorage — survives reloads and works without an account.
 */
export type WishlistItem = {
  productId: string
  slug: string
  name: string
  image: string
  price: number
  compareAtPrice: number | null
  stock: number
  shopId: string
  shopName: string
  shopColor?: string
  priceBreaks?: { qty: number; price: number }[]
  addedAt: string
}

type WishlistState = {
  items: WishlistItem[]
  isOpen: boolean
  has: (productId: string) => boolean
  toggle: (product: Product) => 'added' | 'removed'
  removeItem: (productId: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      has: (productId) => get().items.some((i) => i.productId === productId),
      toggle: (product) => {
        const exists = get().items.some((i) => i.productId === product.id)
        if (exists) {
          set((state) => ({ items: state.items.filter((i) => i.productId !== product.id) }))
          return 'removed'
        }
        set((state) => ({
          items: [
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              image: product.image,
              price: product.price,
              compareAtPrice: product.compareAtPrice,
              stock: product.stock,
              shopId: product.shopId,
              shopName: product.shop?.name ?? '',
              shopColor: product.shop?.color,
              // Normalize (handles raw JSON strings from server-rendered pages)
              priceBreaks: parsePriceBreaks((product as any).priceBreaks),
              addedAt: new Date().toISOString(),
            },
            ...state.items,
          ],
        }))
        return 'added'
      },
      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
    }),
    { name: 'ab-store-wishlist' }
  )
)
