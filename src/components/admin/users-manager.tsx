'use client'

import { useEffect, useState } from 'react'
import { Users, Shield, Mail, Crown, Loader2, Sparkles, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { isSupabaseConfiguredSafe } from '@/lib/auth/supabase-helpers'

type AdminUser = {
  id: string
  email: string
  createdAt: string
  lastSignIn: string | null
  role: string
}

export function UsersManager() {
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)

  useEffect(() => {
    const cfg = isSupabaseConfiguredSafe()
    setConfigured(cfg)
    if (!cfg) {
      setLoading(false)
      return
    }
    // When configured, fetch admin users via the admin-setup route pattern.
    // For now, we use the browser client to read the current session + any listUsers isn't
    // available to the browser (that's a service-role call). So we show the signed-in user
    // and offer to seed the first admin via the admin-setup endpoint.
    import('@/lib/auth/supabase-browser').then(({ createBrowserClient }) => {
      const supabase = createBrowserClient()
      if (!supabase) { setLoading(false); return }
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          setUsers([{
            id: data.user.id,
            email: data.user.email ?? '',
            createdAt: data.user.created_at ?? '',
            lastSignIn: data.user.last_sign_in_at ?? null,
            role: (data.user.user_metadata?.role as string) ?? 'admin',
          }])
        }
        setLoading(false)
      })
    })
  }, [])

  const handleSeedAdmin = async () => {
    setSeeding(true)
    try {
      const res = await fetch('/api/admin-setup', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to seed admin')
        setSeeding(false)
        return
      }
      toast.success(data.message || 'Admin user created')
      setSeeding(false)
    } catch (err: any) {
      toast.error('Failed', { description: err.message })
      setSeeding(false)
    }
  }

  if (configured === null || loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    )
  }

  // Demo mode (no Supabase configured)
  if (!configured) {
    return (
      <div className="space-y-4">
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="size-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-amber-900">Demo mode — user management is offline</div>
              <p className="text-sm text-amber-800 mt-0.5">
                Admin users are stored in Supabase Auth. Once you add your Supabase credentials to{' '}
                <code className="bg-amber-100 px-1 rounded">.env</code>, this section will show all
                admin users, let you invite new ones, and remove access. For now, the admin panel
                is open (no login required).
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 bg-white"
                onClick={() => window.location.reload()}
              >
                Re-check after adding credentials
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4" /> What you'll manage here
            </CardTitle>
            <CardDescription>Once Supabase Auth is connected:</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Crown className="size-4 text-primary mt-0.5 shrink-0" />
                <span><strong className="text-foreground">Owner role</strong> — full access to every admin section (you, automatically).</span>
              </li>
              <li className="flex items-start gap-2">
                <Shield className="size-4 text-primary mt-0.5 shrink-0" />
                <span><strong className="text-foreground">Editor role</strong> — can manage products, orders, reviews, but not settings or users.</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="size-4 text-primary mt-0.5 shrink-0" />
                <span><strong className="text-foreground">Invite admins</strong> — by email. They get a magic-link invite to set a password.</span>
              </li>
              <li className="flex items-start gap-2">
                <Users className="size-4 text-primary mt-0.5 shrink-0" />
                <span><strong className="text-foreground">Remove access</strong> — instantly revoke any admin's access.</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Live mode (Supabase configured)
  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Admin users</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Users who can sign in to this admin panel. To add a new admin, set their email in{' '}
              <code className="bg-muted px-1 rounded">ADMIN_SEED_EMAIL</code> in .env, then click "Seed admin".
            </p>
          </div>
          <Button onClick={handleSeedAdmin} disabled={seeding} className="shrink-0 ml-auto">
            {seeding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Seed admin
          </Button>
        </CardContent>
      </Card>

      {users.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Users className="size-6" />
            </div>
            <div>
              <div className="font-medium">No admin user signed in yet</div>
              <p className="text-sm text-muted-foreground">
                Click "Seed admin" above to create your first admin user (matching ADMIN_SEED_EMAIL).
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} className="py-0">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-semibold shrink-0">
                  {u.email.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{u.email}</span>
                    <Badge className="bg-primary/15 text-primary border-primary/30">
                      <Crown className="size-3 mr-1" />
                      {u.role || 'admin'}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">
                    Joined {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                    {u.lastSignIn && ` · Last sign-in ${new Date(u.lastSignIn).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
