'use client'

import { useState } from 'react'
import { UserCheck, Check, X, MessageCircle, Phone, Mail, MapPin, Clock, Loader2, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useUsers, useApproveSeller } from '@/lib/queries'
import { useSettings } from '@/lib/queries'

type Pending = {
  id: string
  name: string
  email: string
  phone: string | null
  createdAt: string
  shop?: { id: string; name: string; slug: string; cityId?: string | null; status: string; description: string } | null
}

export function ApprovalsManager() {
  const { data: users, isLoading } = useUsers()
  const approve = useApproveSeller()
  const { data: settings } = useSettings()
  const [rejectTarget, setRejectTarget] = useState<Pending | null>(null)
  const [reason, setReason] = useState('')

  const pending = (users ?? []).filter((u: any) => u.role === 'shop_admin' && u.status === 'pending') as Pending[]

  const handleApprove = (u: Pending) => {
    approve.mutate(
      { userId: u.id, action: 'approve' },
      {
        onSuccess: () => toast.success(`Approved ${u.name} — their shop is now live`),
        onError: (e: any) => toast.error('Failed to approve', { description: e.message }),
      }
    )
  }

  const handleReject = () => {
    if (!rejectTarget) return
    approve.mutate(
      { userId: rejectTarget.id, action: 'reject', reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Rejected ${rejectTarget.name}`)
          setRejectTarget(null)
          setReason('')
        },
        onError: (e: any) => toast.error('Failed to reject', { description: e.message }),
      }
    )
  }

  const adminWhatsapp = settings?.adminWhatsapp || settings?.whatsappNumber || ''

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5 py-0">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><UserCheck className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Seller approval queue</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              New sellers register at <code className="bg-muted px-1 rounded">/sell</code> and land here as <strong>pending</strong>. Review their details, then approve (their shop goes live) or reject (with a reason).
            </p>
          </div>
          <Badge className="shrink-0">{pending.length} pending</Badge>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : pending.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
            <div className="size-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center"><Check className="size-6" /></div>
            <div className="font-medium">All caught up</div>
            <p className="text-sm text-muted-foreground">No pending seller applications right now.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {pending.map((u) => (
            <Card key={u.id} className="py-0">
              <CardContent className="p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {/* Applicant info */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="size-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold shrink-0">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{u.name}</span>
                        <Badge variant="secondary"><Clock className="size-3 mr-1" />Pending</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground truncate">{u.email} · {u.phone || 'no phone'}</div>
                      {u.shop && (
                        <div className="mt-2 rounded-lg border bg-muted/30 p-3 text-sm">
                          <div className="flex items-center gap-2 font-medium">
                            <Building2 className="size-4 text-primary" /> {u.shop.name}
                          </div>
                          <p className="text-muted-foreground mt-1 line-clamp-2">{u.shop.description}</p>
                        </div>
                      )}
                      <div className="mt-2 text-xs text-muted-foreground">
                        Applied {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex sm:flex-col gap-2 sm:w-40 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => handleApprove(u)}
                      disabled={approve.isPending}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Check className="size-4" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRejectTarget(u)}
                      disabled={approve.isPending}
                      className="flex-1 text-rose-600 border-rose-300 hover:bg-rose-50"
                    >
                      <X className="size-4" /> Reject
                    </Button>
                    {u.phone && (
                      <Button asChild size="sm" variant="ghost" className="flex-1">
                        <a href={`https://wa.me/${u.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="size-4" /> Chat
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reject dialog */}
      <Dialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject seller application?</DialogTitle>
            <DialogDescription>
              {rejectTarget?.name} won't be able to log in. They'll see this reason and your contact details to discuss.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional: reason for rejection (e.g. 'We need more details about your sourcing — please email us.')"
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button onClick={handleReject} disabled={approve.isPending} className="bg-rose-600 hover:bg-rose-700 text-white">
              {approve.isPending ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
              Reject application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
