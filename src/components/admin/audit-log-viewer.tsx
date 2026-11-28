'use client'

import { useState } from 'react'
import { History, Filter, Crown, ShieldCheck, Store, User, Settings, ArrowDownToLine } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useAuditLog } from '@/lib/queries'

const ACTION_ICON: Record<string, any> = {
  'super_admin.bootstrap': Crown,
  'seller.register': Store,
  'seller.approve': ShieldCheck,
  'seller.reject': ShieldCheck,
  'shop.suspend': ShieldCheck,
  'shop.commission.update': Settings,
  'shop.contact.update': Settings,
  'permission.update': ShieldCheck,
  'auth.login_success': User,
  'auth.login_failed': User,
  'contact_request.new': Store,
}

export function AuditLogViewer() {
  const [q, setQ] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const { data, isLoading } = useAuditLog(200)

  const items = (data ?? []) as any[]
  const filtered = items.filter((it) => {
    if (actionFilter !== 'all' && it.action !== actionFilter) return false
    if (q.trim()) {
      const hay = `${it.summary} ${it.actorEmail} ${it.action}`.toLowerCase()
      if (!hay.includes(q.trim().toLowerCase())) return false
    }
    return true
  })

  const uniqueActions = Array.from(new Set(items.map((i) => i.action))).sort()

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5 py-0">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><History className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Audit log</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Every privileged action is recorded — who did what, when, and to whom. The full security trail.
            </p>
          </div>
          <Badge className="shrink-0">{filtered.length} entries</Badge>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input placeholder="Search summary, email, action…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-full sm:w-56"><SelectValue placeholder="All actions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {uniqueActions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 text-center text-sm text-muted-foreground">No audit entries match your filter.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((it) => {
            const Icon = ACTION_ICON[it.action] || History
            const roleColor =
              it.actorRole === 'super_admin' ? 'bg-amber-100 text-amber-900 border-amber-200'
              : it.actorRole === 'shop_admin' ? 'bg-primary/15 text-primary border-primary/30'
              : 'bg-muted text-muted-foreground'
            return (
              <Card key={it.id} className="py-0">
                <CardContent className="p-3 flex items-start gap-3">
                  <div className="size-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0"><Icon className="size-4" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={roleColor}>{it.actorRole || 'guest'}</Badge>
                      <span className="text-sm font-medium truncate">{it.actorEmail || 'system'}</span>
                      <Badge variant="secondary" className="font-mono text-xs">{it.action}</Badge>
                    </div>
                    <div className="text-sm mt-0.5">{it.summary}</div>
                    {it.target && <div className="text-xs text-muted-foreground mt-0.5 font-mono">target: {it.target}</div>}
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0 text-right">
                    {new Date(it.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    <br />
                    {new Date(it.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
