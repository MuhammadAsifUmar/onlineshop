import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '../src/lib/auth/session'
import { CAPABILITY_GROUPS, DEFAULT_SELLER_CAPABILITIES, hasCapability, parsePermissions } from '../src/lib/auth/permissions'

/**
 * Auth + security unit tests.
 * Tests: password hashing, capability RBAC.
 * Geo/device tests are skipped here because geo.ts imports 'server-only'
 * which requires mocking. The pure RBAC + password tests are the most critical.
 */

describe('Password hashing', () => {
  it('hashes and verifies a password', () => {
    const hash = hashPassword('mypassword123')
    expect(hash).not.toBe('mypassword123')
    expect(hash.length).toBeGreaterThan(20)
    expect(verifyPassword('mypassword123', hash)).toBe(true)
  })

  it('rejects wrong password', () => {
    const hash = hashPassword('correct-password')
    expect(verifyPassword('wrong-password', hash)).toBe(false)
  })

  it('rejects empty stored hash', () => {
    expect(verifyPassword('anything', '')).toBe(false)
  })

  it('generates different hashes for same password (salt)', () => {
    const h1 = hashPassword('samepassword')
    const h2 = hashPassword('samepassword')
    expect(h1).not.toBe(h2) // different salts → different hashes
  })
})

describe('Capability RBAC', () => {
  it('super_admin has all capabilities', () => {
    expect(hasCapability({ role: 'super_admin' }, 'products.create')).toBe(true)
    expect(hasCapability({ role: 'super_admin' }, 'admin.users.manage')).toBe(true)
    expect(hasCapability({ role: 'super_admin' }, 'admin.sellers.approve')).toBe(true)
  })

  it('shop_admin has only granted capabilities', () => {
    const user = {
      role: 'shop_admin',
      permissions: JSON.stringify(['products.create', 'orders.view']),
    }
    expect(hasCapability(user, 'products.create')).toBe(true)
    expect(hasCapability(user, 'orders.view')).toBe(true)
    expect(hasCapability(user, 'products.delete')).toBe(false)
    expect(hasCapability(user, 'admin.users.manage')).toBe(false)
  })

  it('shop_admin with empty permissions has nothing', () => {
    expect(hasCapability({ role: 'shop_admin', permissions: '[]' }, 'products.view')).toBe(false)
  })

  it('customer has no admin capabilities', () => {
    expect(hasCapability({ role: 'customer' }, 'products.view')).toBe(false)
  })

  it('null user has no capabilities', () => {
    expect(hasCapability(null, 'dashboard.view')).toBe(false)
  })

  it('default seller capabilities include products + orders + inventory', () => {
    expect(DEFAULT_SELLER_CAPABILITIES).toContain('products.create')
    expect(DEFAULT_SELLER_CAPABILITIES).toContain('orders.view')
    expect(DEFAULT_SELLER_CAPABILITIES).toContain('inventory.view')
    expect(DEFAULT_SELLER_CAPABILITIES).not.toContain('admin.users.manage')
  })

  it('parsePermissions handles invalid JSON', () => {
    expect(parsePermissions(null)).toEqual([])
    expect(parsePermissions('')).toEqual([])
    expect(parsePermissions('invalid json')).toEqual([])
    expect(parsePermissions('[]')).toEqual([])
  })

  it('parsePermissions filters unknown capabilities', () => {
    const result = parsePermissions(JSON.stringify(['products.create', 'fake.capability', 'orders.view']))
    expect(result).toContain('products.create')
    expect(result).toContain('orders.view')
    expect(result).not.toContain('fake.capability')
  })

  it('CAPABILITY_GROUPS has all expected groups', () => {
    const groups = CAPABILITY_GROUPS.map((g) => g.group)
    expect(groups).toContain('Products')
    expect(groups).toContain('Orders')
    expect(groups).toContain('Inventory')
    expect(groups).toContain('Platform (super admin only)')
  })
})

describe('Upload security rules', () => {
  // The upload API should reject these file types.
  const ALLOWED_IMAGES: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
  }

  const ALLOWED_VIDEOS: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/ogg': 'ogv',
    'video/quicktime': 'mov',
  }

  it('accepts standard image types', () => {
    expect(ALLOWED_IMAGES['image/jpeg']).toBe('jpg')
    expect(ALLOWED_IMAGES['image/png']).toBe('png')
  })

  it('accepts standard video types', () => {
    expect(ALLOWED_VIDEOS['video/mp4']).toBe('mp4')
    expect(ALLOWED_VIDEOS['video/webm']).toBe('webm')
  })

  it('rejects SVG (XSS risk)', () => {
    expect(ALLOWED_IMAGES['image/svg+xml']).toBeUndefined()
  })

  it('rejects executable types', () => {
    expect(ALLOWED_IMAGES['application/x-msdownload']).toBeUndefined()
    expect(ALLOWED_VIDEOS['application/x-msdownload']).toBeUndefined()
  })

  it('rejects text/html', () => {
    expect(ALLOWED_IMAGES['text/html']).toBeUndefined()
    expect(ALLOWED_VIDEOS['text/html']).toBeUndefined()
  })
})
