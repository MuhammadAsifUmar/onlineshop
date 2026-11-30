/**
 * Simple in-memory cache for API routes. Prevents repeated DB queries for
 * data that rarely changes (settings, shops, cities, tags). Cache TTL is
 * short (10-60s) so data stays fresh without hammering the DB.
 *
 * Not a replacement for Redis — just a lightweight dev/SSR cache that cuts
 * the number of Prisma queries per page load significantly.
 */

type CacheEntry<T> = {
  value: T
  expiresAt: number
}

const cache = new Map<string, CacheEntry<any>>()

export async function cached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const entry = cache.get(key)
  if (entry && entry.expiresAt > Date.now()) {
    return entry.value
  }
  const value = await fetcher()
  cache.set(key, { value, expiresAt: Date.now() + ttlMs })
  return value
}

/** Invalidate a cache key (call after a mutation). */
export function invalidateCache(key: string): void {
  cache.delete(key)
}

/** Invalidate all cache keys matching a prefix. */
export function invalidateCachePrefix(prefix: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key)
  }
}
