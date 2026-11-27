'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/lib/types'

/**
 * Recently-viewed store (Amazon / AliExpress-style).
 * The product detail page records views; the homepage shows a "Recently
 * viewed" rail. Max 12 items, newest first, persisted to localStorage.
 */
export type RecentItem = {
  productId: string
  slug: string
  name: string
  image: string
  price: number
  shopName: string
  viewedAt: string
}

const MAX_ITEMS = 12

type RecentState = {
  items: RecentItem[]
  track: (product: Product) => void
  clear: () => void
}

export const useRecentlyViewed = create<RecentState>()(
  persist(
    (set) => ({
      items: [],
      track: (product) =>
        set((state) => ({
          items: [
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              image: product.image,
              price: product.price,
              shopName: product.shop?.name ?? '',
              viewedAt: new Date().toISOString(),
            },
            ...state.items.filter((i) => i.productId !== product.id),
          ].slice(0, MAX_ITEMS),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: 'ab-store-recently-viewed' }
  )
)
