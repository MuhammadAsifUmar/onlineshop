// This file is shared between client and server code (the admin Users & Sellers
// page imports CAPABILITY_GROUPS to render the permissions matrix). It MUST NOT
// import 'server-only' or any server-only dependency. The server-only audit-log
// + login-lockout helpers live in a separate file: auth/server-permissions.ts.

export type Capability =
  | 'dashboard.view'
  // Products
  | 'products.view'
  | 'products.create'
  | 'products.edit'
  | 'products.delete'
  // Orders
  | 'orders.view'
  | 'orders.update'
  | 'orders.view_payments'
  | 'orders.confirm_payment'
  // Inventory
  | 'inventory.view'
  | 'inventory.adjust'
  // Reviews
  | 'reviews.view'
  | 'reviews.moderate'
  // Flash deals
  | 'deals.view'
  | 'deals.manage'
  // Shop communication
  | 'shop.contact.edit'
  // Platform (super admin only in practice; listed so the matrix can show them)
  | 'admin.users.manage'
  | 'admin.sellers.approve'
  | 'admin.shops.manage'
  | 'admin.brands.manage'
  | 'admin.cities.manage'
  | 'admin.settings.manage'
  | 'admin.payments.manage'
  | 'admin.shipping.manage'
  | 'admin.discounts.manage'
  | 'admin.pages.manage'
  | 'admin.social.manage'
  | 'admin.tags.manage'
  | 'admin.hero.manage'
  | 'admin.articles.manage'
  | 'admin.audit.view'
  | 'admin.contact_requests.view'

export const CAPABILITY_GROUPS: { group: string; capabilities: { key: Capability; label: string; description: string }[] }[] = [
  {
    group: 'Dashboard',
    capabilities: [
      { key: 'dashboard.view', label: 'View dashboard', description: 'See the admin/seller dashboard overview' },
    ],
  },
  {
    group: 'Products',
    capabilities: [
      { key: 'products.view', label: 'View products', description: 'See products in their shop' },
      { key: 'products.create', label: 'Create products', description: 'Add new products to their shop' },
      { key: 'products.edit', label: 'Edit products', description: 'Edit existing products in their shop' },
      { key: 'products.delete', label: 'Delete products', description: 'Remove products from their shop' },
    ],
  },
  {
    group: 'Orders',
    capabilities: [
      { key: 'orders.view', label: 'View orders', description: 'See orders for their shop' },
      { key: 'orders.update', label: 'Update order status', description: 'Change fulfillment status (shipped, delivered…)' },
      { key: 'orders.view_payments', label: 'View payment details', description: 'See payment method + confirmation notes' },
      { key: 'orders.confirm_payment', label: 'Confirm payments', description: 'Mark a payment as received (normally platform-owner only)' },
    ],
  },
  {
    group: 'Inventory',
    capabilities: [
      { key: 'inventory.view', label: 'View inventory', description: 'See stock levels + low-stock alerts' },
      { key: 'inventory.adjust', label: 'Adjust stock', description: 'Manually adjust product stock counts' },
    ],
  },
  {
    group: 'Reviews & Deals',
    capabilities: [
      { key: 'reviews.view', label: 'View reviews', description: 'See product reviews for their shop' },
      { key: 'reviews.moderate', label: 'Moderate reviews', description: 'Approve / reject / reply to reviews' },
      { key: 'deals.view', label: 'View flash deals', description: 'See flash deals on their products' },
      { key: 'deals.manage', label: 'Manage flash deals', description: 'Create / edit flash deals on their products' },
    ],
  },
  {
    group: 'Platform (super admin only)',
    capabilities: [
      { key: 'admin.users.manage', label: 'Manage users', description: 'Create / edit / deactivate any account' },
      { key: 'admin.sellers.approve', label: 'Approve sellers', description: 'Approve or reject seller applications' },
      { key: 'admin.shops.manage', label: 'Manage all shops', description: 'Suspend / commission / delete any shop' },
      { key: 'admin.brands.manage', label: 'Manage brands', description: 'Create / edit product brands' },
      { key: 'admin.cities.manage', label: 'Manage cities', description: 'Create / edit cities & areas' },
      { key: 'admin.settings.manage', label: 'Manage site settings', description: 'Edit marketplace-wide settings' },
      { key: 'admin.payments.manage', label: 'Manage payment gateways', description: 'Configure payment methods' },
      { key: 'admin.shipping.manage', label: 'Manage shipping couriers', description: 'Configure couriers + rates' },
      { key: 'admin.discounts.manage', label: 'Manage discounts', description: 'Create / edit coupon codes' },
      { key: 'admin.pages.manage', label: 'Manage pages', description: 'Create / edit storefront pages' },
      { key: 'admin.social.manage', label: 'Manage social links', description: 'Edit footer social media links' },
      { key: 'admin.tags.manage', label: 'Manage tags & badges', description: 'Edit storefront labels + trust strip' },
      { key: 'admin.hero.manage', label: 'Manage hero banners', description: 'Edit homepage carousel slides' },
      { key: 'admin.articles.manage', label: 'Manage blog articles', description: 'Write / edit blog posts' },
      { key: 'admin.audit.view', label: 'View audit log', description: 'See the privileged-action audit trail' },
      { key: 'admin.contact_requests.view', label: 'View contact requests', description: 'See messages from prospective sellers' },
    ],
  },
]

export const ALL_CAPABILITIES: Capability[] = CAPABILITY_GROUPS.flatMap((g) => g.capabilities.map((c) => c.key))

// The default capabilities a freshly-approved seller gets. The super admin can
// then narrow or widen these per seller from the Users & Sellers page.
export const DEFAULT_SELLER_CAPABILITIES: Capability[] = [
  'dashboard.view',
  'products.view',
  'products.create',
  'products.edit',
  'products.delete',
  'orders.view',
  'orders.update',
  'inventory.view',
  'inventory.adjust',
  'reviews.view',
  'reviews.moderate',
  'deals.view',
  'deals.manage',
]

export function parsePermissions(raw: string | null | undefined): Capability[] {
  if (!raw) return []
  try {
    const arr = JSON.parse(raw)
    if (!Array.isArray(arr)) return []
    return arr.filter((x): x is Capability => typeof x === 'string' && ALL_CAPABILITIES.includes(x as Capability))
  } catch {
    return []
  }
}

export function hasCapability(user: { role: string; permissions?: string | null } | null, cap: Capability): boolean {
  if (!user) return false
  if (user.role === 'super_admin') return true
  if (user.role !== 'shop_admin') return false
  return parsePermissions(user.permissions).includes(cap)
}
