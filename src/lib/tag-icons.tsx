'use client'

/**
 * Curated lucide icon set for admin-managed tags & badges.
 * Admin picks an icon name in the Tags manager; the storefront renders it
 * here via <TagIcon name="Truck" />. Falls back to BadgeCheck if unknown.
 */
import {
  Truck,
  Banknote,
  ShieldCheck,
  RotateCcw,
  MessageCircle,
  Leaf,
  BadgeCheck,
  Package,
  PackageCheck,
  Star,
  Heart,
  HeartHandshake,
  Sparkles,
  Zap,
  Flame,
  Tag,
  Ticket,
  Percent,
  Gift,
  GiftIcon,
  Clock,
  Timer,
  MapPin,
  Phone,
  Mail,
  Users,
  UserCheck,
  ThumbsUp,
  Award,
  Crown,
  Medal,
  Rocket,
  Globe,
  Headphones,
  CreditCard,
  Wallet,
  Lock,
  LockKeyhole,
  Smartphone,
  Wifi,
  Snowflake,
  Sun,
  Moon,
  Flower2,
  Trees,
  Wheat,
  Candy,
  Cake,
  Coffee,
  CupSoda,
  ShoppingBag,
  ShoppingCart,
  Store,
  Boxes,
  Warehouse,
  BarChart3,
  TrendingUp,
  CircleCheck,
  CheckCheck,
  type LucideIcon,
} from 'lucide-react'

export const TAG_ICONS: Record<string, LucideIcon> = {
  Truck,
  Banknote,
  ShieldCheck,
  RotateCcw,
  MessageCircle,
  Leaf,
  BadgeCheck,
  Package,
  PackageCheck,
  Star,
  Heart,
  HeartHandshake,
  Sparkles,
  Zap,
  Flame,
  Tag,
  Ticket,
  Percent,
  Gift,
  GiftIcon,
  Clock,
  Timer,
  MapPin,
  Phone,
  Mail,
  Users,
  UserCheck,
  ThumbsUp,
  Award,
  Crown,
  Medal,
  Rocket,
  Globe,
  Headphones,
  CreditCard,
  Wallet,
  Lock,
  LockKeyhole,
  Smartphone,
  Wifi,
  Snowflake,
  Sun,
  Moon,
  Flower2,
  Trees,
  Wheat,
  Candy,
  Cake,
  Coffee,
  CupSoda,
  ShoppingBag,
  ShoppingCart,
  Store,
  Boxes,
  Warehouse,
  BarChart3,
  TrendingUp,
  CircleCheck,
  CheckCheck,
}

/** Icon names for the admin picker, grouped for easy choosing. */
export const TAG_ICON_GROUPS: { group: string; icons: string[] }[] = [
  { group: 'Shipping & Delivery', icons: ['Truck', 'Package', 'PackageCheck', 'Boxes', 'Warehouse', 'Rocket', 'MapPin', 'Timer', 'Clock'] },
  { group: 'Payments', icons: ['Banknote', 'CreditCard', 'Wallet', 'Ticket', 'Percent', 'Tag', 'Smartphone'] },
  { group: 'Trust & Quality', icons: ['BadgeCheck', 'ShieldCheck', 'CircleCheck', 'CheckCheck', 'Award', 'Medal', 'Crown', 'Star', 'ThumbsUp', 'Lock', 'LockKeyhole'] },
  { group: 'Support & Contact', icons: ['MessageCircle', 'Headphones', 'Phone', 'Mail', 'UserCheck', 'HeartHandshake', 'Users'] },
  { group: 'Offers & Buzz', icons: ['Gift', 'Flame', 'Zap', 'Sparkles', 'Percent', 'Ticket'] },
  { group: 'Nature & Food', icons: ['Leaf', 'Trees', 'Wheat', 'Flower2', 'Sun', 'Moon', 'Snowflake', 'Candy', 'Cake', 'Coffee', 'CupSoda'] },
  { group: 'Shopping', icons: ['ShoppingBag', 'ShoppingCart', 'Store', 'Globe', 'Wifi'] },
  { group: 'Stats', icons: ['BarChart3', 'TrendingUp', 'Heart', 'Sparkles'] },
]

/** Resolve an icon name (fallback: BadgeCheck). */
export function resolveTagIcon(name?: string | null): LucideIcon {
  if (!name) return BadgeCheck
  return TAG_ICONS[name] ?? BadgeCheck
}

/**
 * Render a tag icon directly as an element (not a component) so it can be
 * called anywhere during render without tripping static-component lint.
 */
export function renderTagIcon(name?: string | null, className?: string): React.ReactNode {
  const Icon = TAG_ICONS[name ?? ''] ?? BadgeCheck
  return <Icon className={className} />
}
