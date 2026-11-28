'use client'

import { useState } from 'react'
import { Inbox, Mail, Phone, MessageCircle, MapPin, Store, Clock, Check, X, Loader2, Reply } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useContactRequests, useUpdateContactRequest, useSettings } from '@/lib/queries'

type CR = {
  id: string
  name: string
  email: string
  phone: string
  whatsapp: string | null
  shopName: string | null
  cityName: string | null
  message: string
  intent: string
  status: string
  replyNote: string | null
  createdAt: string
}

const INTENT_LABEL: Record<string, string> = {
  sell: 'Apply to sell',
  support: 'Support',
  partnership: 'Partnership',
  other: 'Other',
}

export function ContactInbox() {
  const { data: items, isLoading } = useContactRequests()
  const update = useUpdateContactRequest()
  const { data: settings } = useSettings()
  const adminWhatsapp = settings?.adminWhatsapp || settings?.whatsappNumber || ''
  const [replyTarget, setReplyTarget] = useState<CR | null>(null)
  const [replyNote, setReplyNote] = useState('')

  const list = (items ?? []) as unknown as CR[]

  const markReplied = (id: string, note: string) => {
    update.mutate(
      { id, status: 'replied', replyNote: note },
      {
        onSuccess: () => toast.success('Marked as replied'),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const buildWhatsAppLink = (cr: CR) => {
    // Reply to the applicant on their WhatsApp with a pre-filled message.
    const target = cr.whatsapp || cr.phone
    if (!target) return null
    const msg = encodeURIComponent(
      `Hi ${cr.name}, this is the platform owner regarding your "${INTENT_LABEL[cr.intent] || 'message'}" about ${cr.shopName || 'your shop'}. `
    )
    return `https://wa.me/${target.replace(/\D/g, '')}?text=${msg}`
  }

  const buildWhatsAppReceive = () => {
    // Or, route to the super admin's own WhatsApp (a deep link to start a chat
    // with the number they configured in Settings).
    if (!adminWhatsapp) return null
    return `https://wa.me/${adminWhatsapp.replace(/\D/g, '')}`
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5 py-0">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><Inbox className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Contact requests</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Messages from prospective sellers + visitors who filled the contact form. Reply via WhatsApp or email, then mark as replied.
            </p>
          </div>
          <Badge className="shrink-0">{list.filter((c) => c.status === 'new').length} new</Badge>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : list.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center"><Inbox className="size-6" /></div>
            <div className="font-medium">No messages yet</div>
            <p className="text-sm text-muted-foreground">Prospective sellers will message you here via the contact form.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((cr) => {
            const replyLink = buildWhatsAppLink(cr)
            return (
              <Card key={cr.id} className={`py-0 ${cr.status === 'new' ? 'border-primary/40' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold shrink-0">
                        {cr.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{cr.name}</span>
                          <Badge variant={cr.status === 'new' ? 'default' : 'secondary'}>
                            {cr.status === 'new' ? <><Clock className="size-3 mr-1" />New</>
                              : cr.status === 'replied' ? <><Check className="size-3 mr-1" />Replied</>
                              : cr.status === 'approved' ? <><Check className="size-3 mr-1" />Approved</>
                              : cr.status}
                          </Badge>
                          <Badge variant="outline">{INTENT_LABEL[cr.intent] || cr.intent}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground truncate flex items-center gap-2">
                          <Mail className="size-3" /> {cr.email} · <Phone className="size-3" /> {cr.phone}
                        </div>
                        {cr.shopName && (
                          <div className="text-sm mt-1 flex items-center gap-1.5"><Store className="size-3.5 text-primary" /> Wants to open: <strong>{cr.shopName}</strong>{cr.cityName && <span className="text-muted-foreground"> · {cr.cityName}</span>}</div>
                        )}
                        <p className="mt-2 text-sm rounded-lg border bg-muted/30 p-3">{cr.message}</p>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {new Date(cr.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col gap-2 sm:w-40 shrink-0">
                      {replyLink && (
                        <Button asChild size="sm" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                          <a href={replyLink} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /> WhatsApp reply</a>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline" className="flex-1">
                        <a href={`mailto:${cr.email}`}><Mail className="size-4" /> Email</a>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="flex-1"
                        onClick={() => { setReplyTarget(cr); setReplyNote(cr.replyNote || '') }}
                      >
                        <Reply className="size-4" /> Note
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Reply note dialog */}
      <Dialog open={!!replyTarget} onOpenChange={(o) => !o && setReplyTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Private reply note</DialogTitle>
            <DialogDescription>
              Keep a record of how you replied to {replyTarget?.name}. Visible only to the platform owner.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={replyNote}
            onChange={(e) => setReplyNote(e.target.value)}
            placeholder="e.g. 'Replied on WhatsApp — wants 10% commission, negotiating…'"
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>Cancel</Button>
            <Button onClick={() => replyTarget && markReplied(replyTarget.id, replyNote)} disabled={update.isPending}>
              {update.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              Save + mark replied
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
