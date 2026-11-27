import type { Metadata } from 'next'
import { AdminApp } from '@/components/admin/admin-app'

/**
 * ADMIN AREA (`/admin`).
 *
 * Completely separated from the storefront: its own layout, own navigation,
 * no storefront chrome, and never indexed by search engines.
 * Auth: when Supabase is configured the app checks the session and locks
 * this area behind login (see AdminApp). Without configuration it runs in
 * open demo mode (sandbox/preview only).
 */
export const metadata: Metadata = {
  title: "Admin — Asif's Brothers Store",
  description: 'Admin control panel for the marketplace.',
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  return <AdminApp />
}
