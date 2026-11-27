'use client'

import Link from 'next/link'
import { Heart, ShoppingBag, Trash2, X, Package } from 'lucide-react'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useWishlist } from '@/lib/wishlist-store'
import { useCart } from '@/lib/cart-store'
import { formatCurrency } from '@/lib/api'
import type { Product, Shop } from '@/lib/types'

/**
 * Wishlist drawer (Amazon "saved items" / AliExpress wishlist).
 * Opens from the header heart button. Persisted locally — no account needed.
 * Items can be moved straight into the cart (bulk tier pricing applies).
 */
export function WishlistDrawer({ currency = 'Rs. ' }: { currency?: string }) {
  const items = useWishlist((s) => s.items)
  const open = useWishlist((s) => s.isOpen)
  const setOpen = useWishlist((s) => s.setOpen)
  const removeItem = useWishlist((s) => s.removeItem)
  const clear = useWishlist((s) => s.clear)
  const addItem = useCart((s) => s.addItem)

  const handleAddToCart = (item: typeof items[number]) => {
    if (item.stock <= 0) {
      toast.error('Out of stock', { description: item.name })
      return
    }
    // Rebuild the minimal product/shop shapes the cart store expects.
    const product = {
      id: item.productId,
      slug: item.slug,
      name: item.name,
      image: item.image,
      price: item.price,
      compareAtPrice: item.compareAtPrice,
      stock: item.stock,
      shopId: item.shopId,
      priceBreaks: item.priceBreaks ?? [],
    } as unknown as Product
    const shop = { id: item.shopId, name: item.shopName, color: item.shopColor } as unknown as Shop
    addItem(product, shop, 1)
    toast.success('Added to cart', { description: item.name })
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 pr-8">
            <Heart className="size-5 fill-rose-500 text-rose-500" />
            Wishlist
            {items.length > 0 && (
              <Badge variant="secondary" className="text-[10px]">
                {items.length}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Products you saved for later.
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted">
              <Heart className="size-7 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-medium">Your wishlist is empty</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Tap the heart on any product to save it for later.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Browse products
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1">
              <ul className="flex flex-col divide-y">
                {items.map((item) => (
                  <li key={item.productId} className="flex gap-3 p-4">
                    <Link
                      href={`/product/${item.slug}`}
                      className="size-20 shrink-0 overflow-hidden rounded-md border bg-muted"
                      onClick={() => setOpen(false)}
                      aria-label={`View ${item.name}`}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                          <Package className="size-4" />
                        </div>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <Link
                            href={`/product/${item.slug}`}
                            className="line-clamp-2 text-sm font-medium leading-snug hover:underline"
                            onClick={() => setOpen(false)}
                          >
                            {item.name}
                          </Link>
                          {item.shopName && (
                            <p className="text-xs text-muted-foreground">{item.shopName}</p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name} from wishlist`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      <div className="mt-auto flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {formatCurrency(item.price, currency)}
                          {item.stock <= 0 && (
                            <Badge variant="secondary" className="ml-1.5 bg-zinc-900/80 text-white text-[9px]">
                              Sold out
                            </Badge>
                          )}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleAddToCart(item)}
                          disabled={item.stock <= 0}
                          className="gap-1.5"
                        >
                          <ShoppingBag className="size-3.5" />
                          Add to cart
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </ScrollArea>

            <div className="border-t bg-card/40 p-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground"
                onClick={() => {
                  clear()
                  toast.success('Wishlist cleared')
                }}
              >
                <X className="size-4" />
                Clear wishlist
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
