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
import { useStats, useSeed, useSettings } from '@/lib/queries'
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
      <CardContent className="p-4 flex items-center gap-3">
        <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground truncate">{label}</div>
          {loading ? (
            <Skeleton className="h-6 w-24 mt-1" />
          ) : (
            <div className="text-xl font-semibold truncate">{value}</div>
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
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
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
    </div>
  )
}
