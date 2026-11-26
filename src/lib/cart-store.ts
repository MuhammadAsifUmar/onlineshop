'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { parsePriceBreaks } from '@/lib/api'
import type { CartItem, Product, Shop, PriceBreak } from '@/lib/types'

/**
 * Returns the best bulk-tier unit price for a quantity (Alibaba-style pricing).
 * Tiers are sorted by qty ascending; the best tier whose qty <= quantity wins.
 * Accepts tiers as an array OR a raw JSON string (from server-rendered pages).
 * Falls back to the base price when no tier applies (or tier price is higher).
 */
export function tierPrice(
  basePrice: number,
  breaks: PriceBreak[] | string | undefined,
  qty: number
): number {
  const tiers = parsePriceBreaks(breaks)
  if (tiers.length === 0) return basePrice
  let best = basePrice
  for (const b of tiers) {
    if (qty >= b.qty && b.price < best) best = b.price
  }
  return best
}

type CartState = {
  items: CartItem[]
  isOpen: boolean
  addItem: (product: Product, shop: Shop, qty?: number) => void
  removeItem: (productId: string) => void
  updateQty: (productId: string, qty: number) => void
  clearCart: () => void
  setOpen: (open: boolean) => void
  count: () => number
  subtotal: () => number
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (product, shop, qty = 1) => {
        set((state) => {
          const existing = state.items.find((i) => i.productId === product.id)
          if (existing) {
            const newQty = Math.min(existing.qty + qty, product.stock)
            return {
              items: state.items.map((i) =>
                i.productId === product.id
                  ? {
                      ...i,
                      qty: newQty,
                      // re-evaluate the bulk tier at the new quantity
                      price: tierPrice(i.basePrice, i.priceBreaks, newQty),
                    }
                  : i
              ),
              isOpen: true,
            }
          }
          return {
            items: [
              ...state.items,
              {
                productId: product.id,
                name: product.name,
                image: product.image,
                basePrice: product.price,
                // tier applied immediately if the initial qty already qualifies
                price: tierPrice(product.price, product.priceBreaks, qty),
                qty: Math.min(qty, product.stock),
                shopId: shop.id,
                shopName: shop.name,
                stock: product.stock,
                slug: product.slug,
                priceBreaks: product.priceBreaks,
              },
            ],
            isOpen: true,
          }
        })
      },
      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      updateQty: (productId, qty) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? {
                  ...i,
                  qty: Math.max(1, Math.min(qty, i.stock)),
                  // unit price follows the bulk tier as quantity changes
                  price: tierPrice(i.basePrice, i.priceBreaks, Math.max(1, Math.min(qty, i.stock))),
                }
              : i
          ),
        })),
      clearCart: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
      count: () => get().items.reduce((sum, i) => sum + i.qty, 0),
      subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.qty, 0),
    }),
    {
      name: 'mallmart-cart',
      version: 2,
      // v1 carts had no basePrice/priceBreaks — migrate gracefully
      migrate: (persisted: any) => {
        if (!persisted || !Array.isArray(persisted.items)) return persisted
        return {
          ...persisted,
          items: persisted.items.map((i: any) => ({
            ...i,
            basePrice: i.basePrice ?? i.price,
            priceBreaks: i.priceBreaks ?? [],
          })),
        }
      },
    }
  )
)
