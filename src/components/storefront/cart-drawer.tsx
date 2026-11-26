'use client'

import { Minus, Plus, Trash2, ShoppingBag, Truck, ShieldCheck, Layers } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useCart } from '@/lib/cart-store'
import { formatCurrency } from '@/lib/api'
import type { SettingsMap } from '@/lib/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency?: string
  settings?: SettingsMap
  onCheckout?: () => void
}

export function CartDrawer({
  open,
  onOpenChange,
  currency = '$',
  settings,
  onCheckout,
}: Props) {
  const items = useCart((s) => s.items)
  const removeItem = useCart((s) => s.removeItem)
  const updateQty = useCart((s) => s.updateQty)

  const flatRate = parseFloat(settings?.shippingFlatRate ?? '5') || 0
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold ?? '50') || 0
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)
  const itemCount = items.reduce((sum, i) => sum + i.qty, 0)
  const qualifiesFreeShipping = freeThreshold > 0 && subtotal >= freeThreshold
  const shipping = items.length === 0 || qualifiesFreeShipping ? 0 : flatRate
  const total = subtotal + shipping
  const remainingForFree = Math.max(0, freeThreshold - subtotal)

  const handleCheckout = () => {
    onOpenChange(false)
    onCheckout?.()
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 pr-8">
            <ShoppingBag className="size-5 text-primary" />
            Your cart
            {itemCount > 0 && (
              <Badge variant="secondary" className="text-[10px]">
                {itemCount}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Review the items in your shopping cart and proceed to checkout.
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted">
              <ShoppingBag className="size-7 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-base font-medium">Your cart is empty</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse the shops and add something you love.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Continue shopping
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1">
              <ul className="flex flex-col divide-y">
                {items.map((item) => (
                  <li key={item.productId} className="flex gap-3 p-4">
                    <div className="size-20 shrink-0 overflow-hidden rounded-md border bg-muted">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <p className="line-clamp-2 text-sm font-medium leading-snug">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs text-muted-foreground">{item.shopName}</p>
                            {item.price < (item.basePrice ?? item.price) && (
                              <Badge variant="secondary" className="h-4 gap-0.5 bg-emerald-100 text-emerald-700 text-[9px] dark:bg-emerald-950 dark:text-emerald-300">
                                <Layers className="size-2.5" />
                                Bulk price
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name} from cart`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-md border">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-r-none"
                            onClick={() => updateQty(item.productId, item.qty - 1)}
                            aria-label={`Decrease ${item.name} quantity`}
                            disabled={item.qty <= 1}
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium" aria-live="polite">
                            {item.qty}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-l-none"
                            onClick={() => updateQty(item.productId, item.qty + 1)}
                            disabled={item.qty >= item.stock}
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>
                        <span className="text-sm font-semibold">
                          {formatCurrency(item.price * item.qty, currency)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </ScrollArea>

            <div className="border-t bg-card/40">
              <div className="flex flex-col gap-3 p-4">
                {/* Free shipping progress */}
                {freeThreshold > 0 && (
                  <div className="flex items-start gap-2 rounded-md bg-primary/10 p-3 text-xs text-foreground">
                    <Truck className="size-4 shrink-0 translate-y-0.5 text-primary" />
                    {qualifiesFreeShipping ? (
                      <span>Free shipping unlocked!</span>
                    ) : (
                      <span>
                        Add <strong>{formatCurrency(remainingForFree, currency)}</strong> more to
                        unlock free shipping.
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    {shipping === 0 ? (
                      <span className="font-medium text-emerald-600">Free</span>
                    ) : (
                      <span className="font-medium">{formatCurrency(shipping, currency)}</span>
                    )}
                  </div>
                  <Separator className="my-1" />
                  <div className="flex items-center justify-between text-base">
                    <span className="font-semibold">Total</span>
                    <span className="font-bold">{formatCurrency(total, currency)}</span>
                  </div>
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={handleCheckout}
                  className="w-full"
                >
                  Checkout
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <ShieldCheck className="size-3.5" />
                  Secure, encrypted checkout
                </p>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
