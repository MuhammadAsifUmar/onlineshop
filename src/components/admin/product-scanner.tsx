'use client'

import { useEffect, useRef, useState } from 'react'
import { Scan, X, Loader2, Package, AlertTriangle, Camera, CheckCircle2, Truck, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { useScanProduct, useScanUpdateProduct } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'
import type { Product } from '@/lib/types'

/**
 * ProductScanner — a camera + manual-code scanner with quick actions.
 *
 *   - Camera scanning via the BarcodeDetector API (Chrome/Edge on Android).
 *     Falls back to manual code entry on unsupported browsers.
 *   - Looks up the product by id / slug / name via /api/products/scan.
 *   - Quick actions: adjust stock, update price, mark as shipped (for orders),
 *     print the product label / invoice.
 *
 * Used in the admin Products, Inventory, and Orders managers — the parent
 * passes an `onProductScanned` callback so it can react (e.g. open the
 * invoice modal for an order).
 */
export function ProductScanner({
  open, onOpenChange, onProductScanned,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onProductScanned?: (p: Product) => void
}) {
  const scan = useScanProduct()
  const update = useScanUpdateProduct()
  const [code, setCode] = useState('')
  const [product, setProduct] = useState<Product | null>(null)
  // Lazy-initialize camera support check — no effect needed.
  const [cameraSupported] = useState(() =>
    typeof window !== 'undefined' && 'BarcodeDetector' in window
  )
  const [cameraOn, setCameraOn] = useState(false)
  const [stockDelta, setStockDelta] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const detectorRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)

  // Stop camera + detector. Defined before the effects that use it so the
  // lint immutability rule is happy (functions referenced in effects should
  // be stable — here it's a plain closure that only touches refs).
  const stopCamera = () => {
    setCameraOn(false)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    detectorRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  // Stop camera + detector when the dialog closes (cleanup).
  useEffect(() => () => { if (!open) stopCamera() }, [open])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraOn(true)
      // @ts-ignore — BarcodeDetector isn't in TS DOM lib by default
      detectorRef.current = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'] })
      const tick = async () => {
        if (!videoRef.current || !detectorRef.current) return
        try {
          const codes = await detectorRef.current.detect(videoRef.current)
          if (codes && codes.length) {
            const value = codes[0].rawValue
            if (value) {
              setCode(value)
              await lookup(value)
              stopCamera()
              return
            }
          }
        } catch { /* detection no-ops */ }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (e: any) {
      toast.error('Camera access failed', { description: e.message })
    }
  }

  const lookup = async (raw: string) => {
    const v = raw.trim()
    if (!v) return
    scan.mutate(v, {
      onSuccess: (p: any) => {
        setProduct(p)
        setStockDelta('')
        setNewPrice('')
        onProductScanned?.(p)
      },
      onError: (e: any) => {
        setProduct(null)
        toast.error('No product found', { description: e.message })
      },
    })
  }

  const handleManual = (e: React.FormEvent) => {
    e.preventDefault()
    lookup(code)
  }

  const applyStock = (delta: number) => {
    if (!product || !delta) return
    const next = Math.max(0, (product.stock || 0) + delta)
    update.mutate({ code: product.id, stock: next }, {
      onSuccess: (p: any) => { setProduct(p); toast.success(`Stock ${delta > 0 ? '+' : ''}${delta} → ${p.stock}`) },
      onError: (e: any) => toast.error('Failed', { description: e.message }),
    })
  }

  const setStockAbsolute = (val: number) => {
    if (!product) return
    update.mutate({ code: product.id, stock: Math.max(0, val) }, {
      onSuccess: (p: any) => { setProduct(p); toast.success(`Stock set to ${p.stock}`) },
      onError: (e: any) => toast.error('Failed', { description: e.message }),
    })
  }

  const applyPrice = () => {
    if (!product || !newPrice) return
    const p = Number(newPrice)
    if (!p || p < 0) { toast.error('Enter a valid price'); return }
    update.mutate({ code: product.id, price: p }, {
      onSuccess: (np: any) => { setProduct(np); toast.success(`Price updated to ${formatCurrency(np.price, 'Rs. ')}`); setNewPrice('') },
      onError: (e: any) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Scan className="size-5 text-primary" /> Scan product</DialogTitle>
          <DialogDescription>Scan a barcode to instantly view stock, update the price, or count inventory.</DialogDescription>
        </DialogHeader>

        {/* Camera scan */}
        {cameraSupported && !cameraOn && (
          <Button type="button" variant="outline" onClick={startCamera} className="w-full">
            <Camera className="size-4" /> Start camera scan
          </Button>
        )}
        {cameraOn && (
          <div className="space-y-2">
            <div className="relative rounded-lg overflow-hidden border bg-black aspect-video">
              <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-2/3 h-1/3 border-2 border-emerald-400 rounded-lg" />
              </div>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={stopCamera} className="w-full"><X className="size-4" /> Stop camera</Button>
          </div>
        )}

        {/* Manual code entry */}
        <form onSubmit={handleManual} className="space-y-2">
          <Label htmlFor="scan-code">Or enter code / slug / name</Label>
          <div className="flex gap-2">
            <Input id="scan-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Scan or type a code…" className="flex-1" autoFocus={!cameraOn} />
            <Button type="submit" disabled={scan.isPending} className="shrink-0">
              {scan.isPending ? <Loader2 className="size-4 animate-spin" /> : <Scan className="size-4" />}
              Lookup
            </Button>
          </div>
        </form>

        {/* Scanned product + quick actions */}
        {product && (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-start gap-3">
              <div className="size-14 rounded-md overflow-hidden border bg-background shrink-0">
                {product.image && <img src={product.image} alt={product.name} className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{product.name}</div>
                <div className="text-xs text-muted-foreground truncate">{product.shop?.name || '—'} · {product.category || 'No category'}</div>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="secondary" className="tabular-nums">{formatCurrency(product.price, 'Rs. ')}</Badge>
                  <Badge variant={product.stock > 0 ? 'default' : 'destructive'} className="tabular-nums">
                    Stock: {product.stock}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Quick stock buttons */}
            <div>
              <Label className="text-xs">Quick stock adjust</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => applyStock(-1)} disabled={update.isPending}>-1</Button>
                <Button size="sm" variant="outline" onClick={() => applyStock(+1)} disabled={update.isPending}>+1</Button>
                <Button size="sm" variant="outline" onClick={() => applyStock(+5)} disabled={update.isPending}>+5</Button>
                <Button size="sm" variant="outline" onClick={() => applyStock(+10)} disabled={update.isPending}>+10</Button>
                <Button size="sm" variant="outline" onClick={() => applyStock(-5)} disabled={update.isPending}>-5</Button>
              </div>
            </div>

            {/* Set stock to exact value */}
            <form onSubmit={(e) => { e.preventDefault(); setStockAbsolute(Number(stockDelta) || 0) }} className="flex gap-2">
              <Input type="number" min={0} value={stockDelta} onChange={(e) => setStockDelta(e.target.value)} placeholder="Set stock to…" className="flex-1 h-9" />
              <Button type="submit" size="sm" disabled={update.isPending}>Set</Button>
            </form>

            {/* Price update */}
            <form onSubmit={(e) => { e.preventDefault(); applyPrice() }} className="flex gap-2">
              <Input type="number" min={0} step={0.01} value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder={`New price (current ${formatCurrency(product.price, 'Rs. ')})`} className="flex-1 h-9" />
              <Button type="submit" size="sm" disabled={update.isPending}><Tag className="size-3.5" /> Price</Button>
            </form>

            {/* Print label / invoice */}
            <div className="flex gap-2 pt-1 border-t">
              <Button asChild size="sm" variant="outline" className="flex-1">
                <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer"><Package className="size-3.5" /> View on store</a>
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => window.print()}>
                <Truck className="size-3.5" /> Print label
              </Button>
            </div>
          </div>
        )}

        {scan.isError && !product && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">No product found</div>
              <div className="text-xs">Try a different code, slug, or product name.</div>
            </div>
          </div>
        )}

        {/* Hint */}
        {!product && !scan.isError && (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            {cameraSupported ? 'Camera scan ready, or type a code above.' : 'Camera not supported on this browser — type a code above.'}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
