import 'server-only'
import type { NextRequest } from 'next/server'

/**
 * Server-side IP geolocation + device/source classification for visitor analytics.
 *
 * Geolocation uses ip-api.com (free, no API key, 45 req/min). On any failure we
 * gracefully leave the geo fields null — analytics still records the visit.
 * The IP itself is NOT stored in plain text for privacy; we keep only the
 * city/region/country derived from it. (Set STORE_RAW_IP=true to keep the IP.)
 */

const STORE_RAW_IP = process.env.STORE_RAW_IP === 'true'

export type GeoInfo = {
  ip?: string
  city?: string
  region?: string
  country?: string
  countryCode?: string
}

export type DeviceInfo = {
  device?: string // mobile | desktop | tablet | bot
  browser?: string
  os?: string
}

export type SourceInfo = {
  source: string // direct | search | social | referral | internal
}

/** Extract the real client IP from common proxy headers. */
export function getClientIp(req: NextRequest): string | undefined {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || undefined
}

/** Classify device/browser/OS from the User-Agent (best-effort, no external call). */
export function classifyDevice(ua: string | null): DeviceInfo {
  if (!ua) return {}
  const lower = ua.toLowerCase()
  let device = 'desktop'
  if (/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot/i.test(ua)) device = 'bot'
  else if (/ipad|tablet|kindle|silk|playbook/.test(lower)) device = 'tablet'
  else if (/mobile|android|iphone|ipod|windows phone|blackberry|opera mini/i.test(lower)) device = 'mobile'

  let browser = 'other'
  if (/edg\//.test(lower)) browser = 'edge'
  else if (/opr\/|opera/.test(lower)) browser = 'opera'
  else if (/chrome\/|crios/.test(lower)) browser = 'chrome'
  else if (/firefox|fxios/.test(lower)) browser = 'firefox'
  else if (/safari/.test(lower)) browser = 'safari'

  let os = 'other'
  if (/windows/.test(lower)) os = 'windows'
  else if (/mac os|macintosh|iphone|ipad|ipod/.test(lower)) os = 'ios'
  else if (/android/.test(lower)) os = 'android'
  else if (/linux/.test(lower)) os = 'linux'

  return { device, browser, os }
}

/** Classify traffic source from the referrer URL. */
export function classifySource(referrer: string | null, currentHost: string | null): string {
  if (!referrer) return 'direct'
  try {
    const url = new URL(referrer)
    const host = url.hostname.replace(/^www\./, '')
    if (currentHost && host === currentHost.replace(/^www\./, '')) return 'internal'
    if (/(google|bing|yahoo|duckduckgo|baidu|yandex)/.test(host)) return 'search'
    if (/(facebook|instagram|twitter|x|tiktok|linkedin|pinterest|youtube|whatsapp|telegram|reddit|snapchat)/.test(host)) return 'social'
    return 'referral'
  } catch {
    return 'direct'
  }
}

/**
 * Look up geolocation for an IP via ip-api.com (free, server-side only).
 * Returns null on any error (caller falls back to anonymous visit with no geo).
 */
export async function lookupGeo(ip: string): Promise<GeoInfo> {
  // Skip private/local IPs — no public geo data.
  if (!ip || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|::1|localhost)/.test(ip)) {
    return {}
  }
  try {
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,countryCode,region,city`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return {}
    const data = await res.json()
    if (data.status !== 'success') return {}
    return {
      ip: STORE_RAW_IP ? ip : undefined,
      city: data.city || undefined,
      region: data.regionName || undefined,
      country: data.country || undefined,
      countryCode: data.countryCode || undefined,
    }
  } catch {
    return {}
  }
}
