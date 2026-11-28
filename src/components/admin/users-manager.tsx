'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Users, Crown, ShieldCheck, Store, Lock, Unlock, Sliders } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useUsers, useSaveUser, useDeleteUser, useUpdatePermissions, useUpdateShopCommission, useApproveSeller } from '@/lib/queries'
import { CAPABILITY_GROUPS, ALL_CAPABILITIES, DEFAULT_SELLER_CAPABILITIES } from '@/lib/auth/permissions'
import type { AdminUser } from '@/lib/types'

type FormState = {
  id?: string
  name: string
  email: string
  password: string
  phone: string
  role: 'super_admin' | 'shop_admin' | 'customer'
  isActive: boolean
}

const EMPTY: FormState = { name: '', email: '', password: '', phone: '', role: 'shop_admin', isActive: true }

const roleBadge = (role: string) => {
  if (role === 'super_admin')
    return <Badge className="bg-amber-100 text-amber-900 border-amber-200"><Crown className="size-3 mr-1" />Super admin</Badge>
  if (role === 'shop_admin')
    return <Badge className="bg-primary/15 text-primary border-primary/30"><Store className="size-3 mr-1" />Seller</Badge>
  return <Badge variant="secondary"><Users className="size-3 mr-1" />Customer</Badge>
}

export function UsersManager() {
  const { data: users, isLoading } = useUsers()
  const save = useSaveUser()
  const del = useDeleteUser()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const [accessTarget, setAccessTarget] = useState<AdminUser | null>(null)

  const updatePermissions = useUpdatePermissions()
  const updateCommission = useUpdateShopCommission()
  const approveSeller = useApproveSeller()

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setOpen(true)
  }
  const openEdit = (u: AdminUser) => {
    setEditing(u)
    setForm({ id: u.id, name: u.name, email: u.email, password: '', phone: u.phone || '', role: u.role, isActive: u.isActive })
    setOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required')
      return
    }
    if (!editing && form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    const payload: any = { ...form }
    if (editing && !payload.password) delete payload.password // don't change password if blank
    save.mutate(payload, {
      onSuccess: () => {
        toast.success(editing ? 'User updated' : 'User created')
        setOpen(false)
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`User "${deleteTarget.name}" deleted`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5 py-0">
        <div className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><Users className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Marketplace accounts</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Super admins see everything. Sellers (shop_admin) are scoped to their own shop. Customers are buyer accounts.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0"><Plus className="size-4" /> New user</Button>
        </div>
      </Card>

      <Card className="py-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : !users || users.length === 0 ? (
          <div className="p-10 flex flex-col items-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center"><Users className="size-6" /></div>
            <div className="font-medium">No users yet</div>
            <p className="text-sm text-muted-foreground">New sellers register at /sell and appear here automatically.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">Shop</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Last login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold shrink-0">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{u.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{roleBadge(u.role)}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {u.shop ? (
                      <Badge variant="secondary"><Store className="size-3 mr-1" />{u.shop.name}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const s = (u as any).status || 'approved'
                      if (s === 'pending') return <Badge className="bg-amber-100 text-amber-900 border-amber-200">Pending</Badge>
                      if (s === 'rejected') return <Badge className="bg-rose-100 text-rose-900 border-rose-200">Rejected</Badge>
                      if (s === 'suspended') return <Badge className="bg-zinc-200 text-zinc-800 border-zinc-300">Suspended</Badge>
                      return <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Approved</Badge>
                    })()}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-xs">
                    {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {u.role === 'shop_admin' && (u as any).status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-600 hover:bg-emerald-50"
                          onClick={() => approveSeller.mutate(
                            { userId: u.id, action: 'approve' },
                            { onSuccess: () => toast.success(`Approved ${u.name}`), onError: (e: any) => toast.error(e.message) }
                          )}
                          disabled={approveSeller.isPending}
                        >
                          Approve
                        </Button>
                      )}
                      {u.role === 'shop_admin' && (
                        <Button variant="ghost" size="icon" onClick={() => setAccessTarget(u)} aria-label={`Manage access for ${u.name}`} title="Manage access, permissions, commission">
                          <Sliders className="size-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)} aria-label={`Edit ${u.name}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(u)} aria-label={`Delete ${u.name}`} className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit user' : 'New user'}</DialogTitle>
            <DialogDescription>{editing ? 'Update account details, role or reset the password.' : 'Create a platform staff or seller account.'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-name">Name</Label>
                <Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-email">Email</Label>
                <Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-phone">Phone</Label>
                <Input id="u-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03XX-XXXXXXX" />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="super_admin"><Crown className="size-3.5 mr-1 inline" /> Super admin</SelectItem>
                    <SelectItem value="shop_admin"><Store className="size-3.5 mr-1 inline" /> Seller</SelectItem>
                    <SelectItem value="customer"><Users className="size-3.5 mr-1 inline" /> Customer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-password">{editing ? 'New password (leave blank to keep)' : 'Password'}</Label>
              <Input id="u-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? '••••••' : 'At least 6 characters'} />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4 rounded border" />
              <span className="text-sm">Account active (can sign in)</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email}). If they own a shop, the shop is unlinked but kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              {del.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Access management dialog — permissions matrix + commission + suspend */}
      <AccessManagerDialog
        user={accessTarget}
        onClose={() => setAccessTarget(null)}
        updatePermissions={updatePermissions}
        updateCommission={updateCommission}
      />
    </div>
  )
}

/**
 * AccessManagerDialog — the granular RBAC editor + shop commission + suspend.
 * Opens when the super admin clicks the "Manage access" slider icon on a seller.
 */
function AccessManagerDialog({
  user, onClose, updatePermissions, updateCommission,
}: {
  user: AdminUser | null
  onClose: () => void
  updatePermissions: ReturnType<typeof useUpdatePermissions>
  updateCommission: ReturnType<typeof useUpdateShopCommission>
}) {
  // Initialize perms from the user prop. The dialog is remounted each time it
  // opens (because `user` toggles from null → a value), so this initial value
  // is fresh — no effect needed (avoids setState-in-effect).
  const [perms, setPerms] = useState<string[]>(() => (user as any)?.permissions ?? [])
  const [commission, setCommission] = useState<number>(0)

  if (!user) return null
  const shopId = user.shop?.id
  const isSuspended = (user as any).status === 'suspended'

  const toggle = (cap: string, on: boolean) => {
    setPerms((p) => (on ? Array.from(new Set([...p, cap])) : p.filter((x) => x !== cap)))
  }

  const savePermissions = () => {
    updatePermissions.mutate(
      { userId: user.id, permissions: perms },
      {
        onSuccess: () => toast.success('Permissions updated'),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const resetPermissions = () => {
    setPerms(DEFAULT_SELLER_CAPABILITIES as unknown as string[])
    updatePermissions.mutate(
      { userId: user.id, reset: true },
      {
        onSuccess: () => toast.success('Reset to default seller permissions'),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const saveCommission = () => {
    if (!shopId) return
    updateCommission.mutate(
      { shopId, commissionPercent: commission },
      {
        onSuccess: () => toast.success(`Commission set to ${commission}%`),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const toggleSuspend = () => {
    if (!shopId) return
    updateCommission.mutate(
      { shopId, status: isSuspended ? 'approved' : 'suspended' },
      {
        onSuccess: () => toast.success(isSuspended ? 'Seller reactivated' : 'Seller suspended'),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage access — {user.name}</DialogTitle>
          <DialogDescription>
            Grant granular capabilities (what this seller can do), set their marketplace commission %, and suspend / reactivate their shop.
          </DialogDescription>
        </DialogHeader>

        {/* Shop commission + suspend */}
        {shopId && (
          <div className="space-y-3 rounded-xl border p-4 bg-muted/30">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">Shop: {user.shop?.name}</div>
                <div className="text-xs text-muted-foreground">Marketplace commission + suspension</div>
              </div>
              <Button
                size="sm"
                variant={isSuspended ? 'default' : 'outline'}
                onClick={toggleSuspend}
                disabled={updateCommission.isPending}
                className={isSuspended ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'text-rose-600 border-rose-300 hover:bg-rose-50'}
              >
                {isSuspended ? <><Unlock className="size-4" /> Reactivate</> : <><Lock className="size-4" /> Suspend</>}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs">Commission %</Label>
              <Input
                type="number" min={0} max={100} step={0.5}
                value={commission}
                onChange={(e) => setCommission(Number(e.target.value) || 0)}
                className="w-24"
              />
              <Button size="sm" onClick={saveCommission} disabled={updateCommission.isPending}>Save commission</Button>
            </div>
          </div>
        )}

        {/* Permissions matrix */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-medium text-sm">Capabilities ({perms.length} granted)</div>
            <Button size="sm" variant="ghost" onClick={resetPermissions} disabled={updatePermissions.isPending}>Reset to defaults</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 max-h-72 overflow-y-auto pr-1">
            {CAPABILITY_GROUPS.map((group) => (
              <div key={group.group} className="rounded-lg border p-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{group.group}</div>
                <div className="space-y-2">
                  {group.capabilities.map((cap) => {
                    const on = perms.includes(cap.key)
                    return (
                      <label key={cap.key} className="flex items-start gap-2 cursor-pointer">
                        <Switch checked={on} onCheckedChange={(v) => toggle(cap.key, v)} />
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{cap.label}</div>
                          <div className="text-xs text-muted-foreground">{cap.description}</div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={savePermissions} disabled={updatePermissions.isPending}>
            {updatePermissions.isPending ? 'Saving…' : 'Save permissions'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
