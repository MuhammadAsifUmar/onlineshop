'use client'

import {
  DollarSign,
  ShoppingCart,
  Package,
  Store,
  Users,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Mail,
  Download,
  Eye,
  Activity,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useStats, useSeed, useSettings, useSubscribers, useVisitStats } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  CartesianGrid,
} from 'recharts'
import { toast } from 'sonner'
import type { AdminSection } from './admin-app'
import { STATUS_COLOR, STATUS_LABEL } from './status-helpers'

function StatCard({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: typeof DollarSign
  label: string
  value: string
  loading?: boolean
}) {
  return (
    <Card>
      <CardContent className="p-3 sm:p-4 flex items-center gap-3">
        <div className="size-9 sm:size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Icon className="size-4 sm:size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] sm:text-xs text-muted-foreground truncate">{label}</div>
          {loading ? (
            <Skeleton className="h-6 w-24 mt-1" />
          ) : (
            <div className="text-base sm:text-lg xl:text-xl font-semibold truncate" title={value}>
              {value}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ChartTooltipStyle() {
  return {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--popover-foreground)',
    fontSize: 12,
  } as React.CSSProperties
}

export function Dashboard({
  onNavigate,
}: {
  onNavigate: (s: AdminSection) => void
}) {
  const { data: stats, isLoading } = useStats()
  const { data: settings } = useSettings()
  const seed = useSeed()
  const currency = settings?.currency || '$'

  const trend = stats?.revenueTrend ?? []
  const revenueByShop = stats?.revenueByShop ?? []
  const ordersByStatus = stats?.ordersByStatus ?? []
  const recentOrders = stats?.recentOrders ?? []
  const topProducts = stats?.topProducts ?? []

  const handleSeed = () => {
    seed.mutate(undefined, {
      onSuccess: () => toast.success('Demo orders loaded'),
      onError: (e) => toast.error('Failed to load demo orders', { description: e.message }),
    })
  }

  return (
    <div className="space-y-6">
      {stats && stats.totalOrders === 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="font-medium truncate">No orders yet</div>
                <div className="text-sm text-muted-foreground truncate">
                  Load demo orders to populate the dashboard charts.
                </div>
              </div>
            </div>
            <Button onClick={handleSeed} disabled={seed.isPending} size="sm" className="shrink-0">
              {seed.isPending ? 'Loading…' : 'Load demo orders'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard
          icon={DollarSign}
          label="Confirmed revenue"
          value={formatCurrency(stats?.totalRevenue ?? 0, currency)}
          loading={isLoading}
        />
        <StatCard
          icon={DollarSign}
          label="Pending payments"
          value={formatCurrency(stats?.pendingPayments ?? 0, currency)}
          loading={isLoading}
        />
        <StatCard
          icon={ShoppingCart}
          label="Orders"
          value={String(stats?.totalOrders ?? 0)}
          loading={isLoading}
        />
        <StatCard
          icon={Package}
          label="Products"
          value={String(stats?.totalProducts ?? 0)}
          loading={isLoading}
        />
        <StatCard
          icon={Store}
          label="Shops"
          value={String(stats?.totalShops ?? 0)}
          loading={isLoading}
        />
        <StatCard
          icon={Users}
          label="Customers"
          value={String(stats?.totalCustomers ?? 0)}
          loading={isLoading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="size-4" /> Revenue Trend
            </CardTitle>
            <CardDescription>Last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : trend.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  No revenue data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(d: string) => {
                        const date = new Date(d)
                        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      }}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      tickFormatter={(v: number) => `${currency}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                    />
                    <Tooltip
                      contentStyle={ChartTooltipStyle()}
                      formatter={(v: number) => [formatCurrency(v, currency), 'Revenue']}
                      labelFormatter={(l: string) => formatShortDate(l)}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      fill="url(#revGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by Shop</CardTitle>
            <CardDescription>Top performing shops</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : revenueByShop.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  No data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueByShop}
                    layout="vertical"
                    margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis
                      type="number"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${currency}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                    />
                    <YAxis
                      type="category"
                      dataKey="shopName"
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      width={90}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={ChartTooltipStyle()}
                      cursor={{ fill: 'var(--muted)' }}
                      formatter={(v: number) => [formatCurrency(v, currency), 'Revenue']}
                    />
                    <Bar dataKey="revenue" radius={[0, 4, 4, 0]} maxBarSize={28}>
                      {revenueByShop.map((s) => (
                        <Cell key={s.shopId} fill={s.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders by status pills */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Orders by Status</CardTitle>
          <CardDescription>Current order pipeline distribution</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2.5">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-9 w-28" />)
            ) : ordersByStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet</p>
            ) : (
              ordersByStatus.map((s) => {
                const cls = STATUS_COLOR[s.status] || 'bg-muted text-muted-foreground border'
                return (
                  <div
                    key={s.status}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm ${cls}`}
                  >
                    <span className="font-medium capitalize">
                      {STATUS_LABEL[s.status] || s.status}
                    </span>
                    <span className="font-semibold tabular-nums">{s.count}</span>
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Payments by status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payments</CardTitle>
          <CardDescription>
            Revenue only counts after you confirm payment received — COD collected, transfer verified, etc.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2.5">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-9 w-32" />)
            ) : (
              (stats?.ordersByPaymentStatus ?? []).map((p) => {
                const cls =
                  p.paymentStatus === 'received'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                    : p.paymentStatus === 'unpaid'
                    ? 'bg-amber-100 text-amber-900 border-amber-200'
                    : 'bg-rose-100 text-rose-900 border-rose-200'
                const label =
                  p.paymentStatus === 'received'
                    ? 'Payment received'
                    : p.paymentStatus === 'unpaid'
                    ? 'Awaiting payment'
                    : 'Refunded'
                return (
                  <div
                    key={p.paymentStatus}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm ${cls}`}
                  >
                    <span className="font-medium">{label}</span>
                    <span className="font-semibold tabular-nums">{p.count}</span>
                  </div>
                )
              })
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {stats?.pendingPaymentsCount ?? 0} order{(stats?.pendingPaymentsCount ?? 0) === 1 ? '' : 's'} totaling{' '}
            {formatCurrency(stats?.pendingPayments ?? 0, currency)} awaiting your confirmation.
          </p>
        </CardContent>
      </Card>

      {/* Recent orders + Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Recent Orders</CardTitle>
              <CardDescription>Latest 6 orders</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('orders')}
              className="shrink-0"
            >
              View all
              <ArrowRight className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : recentOrders.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No orders yet
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.slice(0, 6).map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-medium">{o.orderNumber}</TableCell>
                      <TableCell className="max-w-32 truncate">{o.customerName}</TableCell>
                      <TableCell>{formatCurrency(o.total, currency)}</TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-xs font-medium ${
                            STATUS_COLOR[o.status] || ''
                          }`}
                        >
                          {STATUS_LABEL[o.status] || o.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatShortDate(o.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Products</CardTitle>
            <CardDescription>Best sellers by units sold</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : topProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No sales yet
              </div>
            ) : (
              <ul className="space-y-3">
                {topProducts.slice(0, 6).map((p, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="size-10 rounded-md overflow-hidden border bg-muted shrink-0">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate text-sm">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.count} {p.count === 1 ? 'unit' : 'units'} sold
                      </div>
                    </div>
                    <div className="size-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Visitor analytics */}
      <VisitorsCard />

      {/* Newsletter subscribers */}
      <SubscribersCard />
    </div>
  )
}

/* ---------------- Visitor analytics ---------------- */

function VisitorsCard() {
  const { data: visits, isLoading } = useVisitStats()

  const days = visits?.last7Days ?? []
  const maxVisitors = Math.max(1, ...days.map((d) => d.visitors))

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="size-4" /> Visitor traffic
          </CardTitle>
          <CardDescription>
            Anonymous page-view analytics from your storefront — no personal data stored
          </CardDescription>
        </div>
        {(visits?.liveNow ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-1 text-xs font-medium shrink-0">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            {visits?.liveNow} live now
          </span>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Eye className="size-3.5" /> Total visitors
                </div>
                <div className="text-2xl font-bold tabular-nums">
                  {(visits?.totalVisitors ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Activity className="size-3.5" /> Live now
                </div>
                <div className="text-2xl font-bold tabular-nums text-emerald-600">
                  {visits?.liveNow ?? 0}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="size-3.5" /> Today
                </div>
                <div className="text-2xl font-bold tabular-nums">
                  {(visits?.todayVisitors ?? 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <TrendingUp className="size-3.5" /> Page views
                </div>
                <div className="text-2xl font-bold tabular-nums">
                  {(visits?.totalViews ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Last 7 days mini bar chart */}
            <div className="flex items-end gap-2 h-28" aria-label="Visitors, last 7 days">
              {days.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <span className="text-[10px] font-medium text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                    {d.visitors}
                  </span>
                  <div
                    className="w-full rounded-t bg-primary/70 transition-all group-hover:bg-primary"
                    style={{
                      height: `${Math.max(4, (d.visitors / maxVisitors) * 100)}%`,
                      minHeight: 4,
                    }}
                    title={`${d.date}: ${d.visitors} visitor${d.visitors === 1 ? '' : 's'} · ${d.views} view${d.views === 1 ? '' : 's'}`}
                  />
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {new Date(d.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              The visitor counter also appears publicly on your storefront (stats bar + live pill).
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

/* ---------------- Newsletter subscribers ---------------- */

function SubscribersCard() {
  const { data: subscribers, isLoading } = useSubscribers()
  const active = (subscribers ?? []).filter((s) => s.isActive)

  const exportCsv = () => {
    const rows = [
      ['email', 'name', 'source', 'status', 'subscribed_at'],
      ...(subscribers ?? []).map((s) => [
        s.email,
        s.name ?? '',
        s.source,
        s.isActive ? 'active' : 'unsubscribed',
        new Date(s.createdAt).toISOString(),
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${(subscribers ?? []).length} subscribers`)
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="size-4" /> Newsletter subscribers
          </CardTitle>
          <CardDescription>
            Emails captured from the storefront subscribe section — export for email campaigns
          </CardDescription>
        </div>
        {(subscribers ?? []).length > 0 && (
          <Button variant="outline" size="sm" onClick={exportCsv} className="shrink-0 gap-1.5">
            <Download className="size-3.5" />
            Export CSV
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : active.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No subscribers yet — the storefront newsletter section feeds this list.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {active.slice(0, 8).map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs"
                >
                  <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                  {s.email}
                </span>
              ))}
              {active.length > 8 && (
                <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
                  +{active.length - 8} more
                </span>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {active.length} active subscriber{active.length === 1 ? '' : 's'}
              {(subscribers ?? []).length !== active.length
                ? ` · ${(subscribers ?? []).length - active.length} unsubscribed`
                : ''}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
