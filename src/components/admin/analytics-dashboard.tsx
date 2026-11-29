'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Globe, MapPin, Users, TrendingUp, Package, Store, Truck, Clock,
  BarChart3, Sparkles, BadgeCheck, Search, Smartphone, Monitor, Tablet, Bot, ArrowUpRight,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useAnalytics } from '@/lib/queries'

const SOURCE_COLORS: Record<string, string> = {
  direct: '#16a34a', search: '#0891b2', social: '#db2777', referral: '#ea580c', internal: '#7c3aed',
}
const DEVICE_ICON: Record<string, any> = { mobile: Smartphone, desktop: Monitor, tablet: Tablet, bot: Bot }

export function AnalyticsDashboard() {
  const [days, setDays] = useState('30')
  const { data, isLoading } = useAnalytics(Number(days))

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  const totalVisitors = data.visitorLocations.cities.reduce((s: number, c: any) => s + c.count, 0)
  const maxCity = Math.max(...data.visitorLocations.cities.map((c: any) => c.count), 1)
  const maxCountry = Math.max(...data.visitorLocations.countries.map((c: any) => c.count), 1)
  const maxSource = Math.max(...data.trafficSources.map((s: any) => s.count), 1)

  return (
    <div className="space-y-5">
      {/* Header + range selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="size-5 text-primary" />
          <h2 className="text-lg font-semibold">Analytics & Insights</h2>
        </div>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Globe} label="Total visitors" value={totalVisitors.toLocaleString()} hint={`${data.range.days} days`} color="#0891b2" />
        <KpiCard icon={TrendingUp} label="Revenue" value={`Rs. ${data.salesForecast.totalRevenue.toLocaleString()}`} hint={`${data.orderStatusTrend.length} days`} color="#16a34a" />
        <KpiCard icon={Sparkles} label="Forecast / day" value={`Rs. ${data.salesForecast.avgDailyRevenue.toLocaleString()}`} hint="7-day projection" color="#7c3aed" />
        <KpiCard icon={BadgeCheck} label="Verified sellers" value={`${data.verifiedSellers}/${data.totalShops}`} hint="trust scoring" color="#db2777" />
      </div>

      {/* Visitor locations */}
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="size-4 text-primary" />
            <h3 className="font-semibold">Visitor locations</h3>
            <span className="text-xs text-muted-foreground">where visitors access your marketplace from</span>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">Top cities</div>
              <div className="space-y-2">
                {data.visitorLocations.cities.slice(0, 10).map((c: any) => (
                  <div key={c.key} className="flex items-center gap-3">
                    <span className="w-40 truncate text-sm">{c.key}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${(c.count / maxCity) * 100}%` }} />
                    </div>
                    <span className="w-10 text-right text-sm font-medium tabular-nums">{c.count}</span>
                  </div>
                ))}
                {data.visitorLocations.cities.length === 0 && <p className="text-sm text-muted-foreground">No location data yet (geolocation activates as visitors arrive).</p>}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">Top countries</div>
              <div className="space-y-2">
                {data.visitorLocations.countries.slice(0, 10).map((c: any) => (
                  <div key={c.key} className="flex items-center gap-3">
                    <span className="w-40 truncate text-sm">{c.key}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${(c.count / maxCountry) * 100}%` }} />
                    </div>
                    <span className="w-10 text-right text-sm font-medium tabular-nums">{c.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Traffic sources + device breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4"><Search className="size-4 text-primary" /><h3 className="font-semibold">Traffic sources</h3></div>
            <div className="space-y-2">
              {data.trafficSources.map((s: any) => (
                <div key={s.key} className="flex items-center gap-3">
                  <Badge variant="outline" style={{ color: SOURCE_COLORS[s.key], borderColor: SOURCE_COLORS[s.key] }}>{s.key}</Badge>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full" style={{ width: `${(s.count / maxSource) * 100}%`, background: SOURCE_COLORS[s.key] }} />
                  </div>
                  <span className="w-10 text-right text-sm font-medium tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4"><Smartphone className="size-4 text-primary" /><h3 className="font-semibold">Device breakdown</h3></div>
            <div className="grid grid-cols-2 gap-3">
              {data.deviceBreakdown.devices.map((d: any) => {
                const Icon = DEVICE_ICON[d.key] || Monitor
                return (
                  <div key={d.key} className="flex items-center gap-2 rounded-lg border p-3">
                    <Icon className="size-5 text-muted-foreground" />
                    <div>
                      <div className="text-sm font-medium capitalize">{d.key}</div>
                      <div className="text-xs text-muted-foreground">{d.count} visits</div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Browsers: {data.deviceBreakdown.browsers.map((b: any) => `${b.key} (${b.count})`).join(' · ')}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales forecast */}
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4"><TrendingUp className="size-4 text-primary" /><h3 className="font-semibold">Revenue trend + forecast</h3></div>
          <RevenueChart historical={data.salesForecast.historical} forecast={data.salesForecast.forecast} />
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Projected next 7 days</span>
            <span className="font-semibold">Rs. {(data.salesForecast.forecast.reduce((s: number, f: any) => s + f.predicted, 0)).toLocaleString()}</span>
          </div>
        </CardContent>
      </Card>

      {/* Order trend */}
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4"><Package className="size-4 text-primary" /><h3 className="font-semibold">Orders per day (last {data.orderStatusTrend.length} days)</h3></div>
          <OrdersTrendChart trend={data.orderStatusTrend} />
        </CardContent>
      </Card>

      {/* Top products + top shops */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4"><Package className="size-4 text-primary" /><h3 className="font-semibold">Top products by revenue</h3></div>
            <div className="space-y-2">
              {data.topProductsByRevenue.length === 0 && <p className="text-sm text-muted-foreground">No sales yet.</p>}
              {data.topProductsByRevenue.map((p: any) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="size-9 rounded-md overflow-hidden border bg-muted shrink-0">{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.shopName} · {p.count} sold</div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">Rs. {p.revenue.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4"><Store className="size-4 text-primary" /><h3 className="font-semibold">Top shops by revenue</h3></div>
            <div className="space-y-2">
              {data.topShopsByRevenue.length === 0 && <p className="text-sm text-muted-foreground">No sales yet.</p>}
              {data.topShopsByRevenue.map((s: any) => (
                <div key={s.id} className="flex items-center gap-3">
                  <div className="size-9 rounded-md flex items-center justify-center text-white shrink-0" style={{ background: s.color }}>{s.name.charAt(0)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium truncate">{s.name}</span>
                      {s.verificationLevel !== 'none' && <BadgeCheck className="size-3.5 text-emerald-600" />}
                    </div>
                    <div className="text-xs text-muted-foreground">Trust: {s.trustScore}/100</div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">Rs. {s.revenue.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delivery performance */}
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4"><Truck className="size-4 text-primary" /><h3 className="font-semibold">Delivery performance</h3></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Avg delivery time</div>
              <div className="text-2xl font-bold">{data.deliveryPerformance.avgDeliveryDays ? `${data.deliveryPerformance.avgDeliveryDays.toFixed(1)} days` : '—'}</div>
              <div className="text-xs text-muted-foreground">{data.deliveryPerformance.deliveredCount} delivered</div>
            </div>
            {data.deliveryPerformance.couriers.map((c: any) => (
              <div key={c.slug} className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground capitalize">{c.slug || 'unassigned'}</div>
                <div className="text-2xl font-bold">{c.avgDays ? `${c.avgDays.toFixed(1)} days` : '—'}</div>
                <div className="text-xs text-muted-foreground">{c.count} orders</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent visitors feed */}
      <Card className="py-0">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4"><Users className="size-4 text-primary" /><h3 className="font-semibold">Recent visitors</h3></div>
          <div className="max-h-80 overflow-y-auto space-y-1">
            {data.recentVisitors.map((v: any, i: number) => (
              <div key={i} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50">
                <MapPin className="size-3.5 text-muted-foreground shrink-0" />
                <span className="font-medium truncate flex-1">{v.location}</span>
                <Badge variant="outline" className="text-xs capitalize">{v.device || '?'}</Badge>
                <Badge variant="secondary" className="text-xs">{v.source}</Badge>
                <span className="text-xs text-muted-foreground w-16 text-right">{new Date(v.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            ))}
            {data.recentVisitors.length === 0 && <p className="text-sm text-muted-foreground">No visitors yet.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, hint, color }: any) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="py-0">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}1a`, color }}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-xl font-bold truncate">{value}</div>
            <div className="text-xs text-muted-foreground">{hint}</div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function RevenueChart({ historical, forecast }: { historical: any[]; forecast: any[] }) {
  const all = [...historical.map((h) => ({ ...h, type: 'hist' })), ...forecast.map((f) => ({ ...f, type: 'fc' }))]
  const max = Math.max(...all.map((d) => d.revenue || d.predicted || 0), 1)
  const points = all.map((d, i) => {
    const v = d.revenue || d.predicted || 0
    return `${(i / (all.length - 1)) * 100},${100 - (v / max) * 100}`
  }).join(' ')
  return (
    <div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-40 w-full">
        <defs>
          <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16a34a" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline points={points} fill="none" stroke="#16a34a" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <polygon points={`0,100 ${points} 100,100`} fill="url(#rev-grad)" />
        {historical.length > 0 && forecast.length > 0 && (
          <line
            x1={(historical.length / all.length) * 100} y1="0"
            x2={(historical.length / all.length) * 100} y2="100"
            stroke="#7c3aed" strokeWidth="0.5" strokeDasharray="2 2" vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>{all[0]?.date || ''}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-600" />historical</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-violet-600" />forecast</span>
        </span>
        <span>{all[all.length - 1]?.date || ''}</span>
      </div>
    </div>
  )
}

function OrdersTrendChart({ trend }: { trend: any[] }) {
  const max = Math.max(...trend.map((d) => d.orders), 1)
  return (
    <div className="flex items-end gap-0.5 h-32">
      {trend.map((d, i) => (
        <div key={i} className="flex-1 group relative" title={`${d.date}: ${d.orders} orders`}>
          <div className="w-full rounded-t bg-primary/80 hover:bg-primary transition-colors" style={{ height: `${(d.orders / max) * 100}%` }} />
        </div>
      ))}
    </div>
  )
}
