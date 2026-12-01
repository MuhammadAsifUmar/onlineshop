import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { parsePriceBreaks } from '@/lib/api'
import { CategoryView } from '@/components/storefront/category-view'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = await db.category.findUnique({ where: { slug } })
  if (!category) return { title: 'Category not found' }
  return {
    title: `${category.name} — Marketplace`,
    description: `Browse our ${category.name} collection — authentic KPK products, sourced directly from Charsadda. COD available nationwide.`,
    alternates: { canonical: `/category/${category.slug}` },
  }
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params
  const category = await db.category.findUnique({ where: { slug } })
  if (!category) notFound()

  // Fetch products in this category (by name match, since Product.category is a string)
  const products = await db.product.findMany({
    where: { category: category.name, isActive: true },
    orderBy: { createdAt: 'desc' },
    include: { shop: true },
  })

  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value

  // BreadcrumbList JSON-LD for SEO
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: category.name, item: `${baseUrl}/category/${category.slug}` },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <CategoryView
        category={category}
        products={products.map((p) => {
          let tags: string[] = []
          try { tags = JSON.parse((p as any).tags || '[]') } catch { tags = [] }
          return {
            ...p,
            tags,
            priceBreaks: parsePriceBreaks((p as any).priceBreaks),
            createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
            shop: p.shop ? {
              ...p.shop,
              createdAt: p.shop.createdAt instanceof Date ? p.shop.createdAt.toISOString() : String(p.shop.createdAt),
            } : undefined,
          } as any
        })}
        storeName={smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}
      />
    </>
  )
}
