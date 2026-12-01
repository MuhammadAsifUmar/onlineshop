import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { ProductDetailView } from '@/components/storefront/product-detail-view'

type Props = { params: Promise<{ slug: string }> }

// Normalize a Prisma product (tags/priceBreaks as JSON strings) to the public Product type.
function normalize(p: any) {
  let tags: string[] = []
  try { tags = JSON.parse(p.tags || '[]') } catch { tags = [] }
  let priceBreaks: { qty: number; price: number }[] = []
  try {
    const parsed = JSON.parse(p.priceBreaks || '[]')
    if (Array.isArray(parsed)) {
      priceBreaks = parsed
        .filter((b: any) => b && Number(b.qty) > 1 && Number(b.price) > 0)
        .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
        .sort((a: any, b: any) => a.qty - b.qty)
    }
  } catch { priceBreaks = [] }
  return {
    ...p,
    tags,
    priceBreaks,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    shop: p.shop
      ? {
          ...p.shop,
          createdAt: p.shop.createdAt instanceof Date ? p.shop.createdAt.toISOString() : String(p.shop.createdAt),
        }
      : undefined,
  }
}

async function resolveProduct(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: { shop: true },
  })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await resolveProduct(slug)
  if (!product || !product.isActive) return { title: 'Product not found' }
  return {
    title: product.seoTitle || `${product.name} — Marketplace`,
    description: product.seoDescription || product.description.slice(0, 160),
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.description.slice(0, 160),
      images: product.image ? [product.image] : [],
      type: 'website',
    },
    alternates: { canonical: `/product/${product.slug}` },
  }
}

// Product JSON-LD — helps Google show price + rating + availability in search results.
function ProductJsonLd({ product }: { product: any }) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const json = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.seoDescription || product.description,
    image: product.image ? [product.image] : undefined,
    sku: product.id,
    brand: {
      '@type': 'Brand',
      name: product.shop?.name || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace",
    },
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/product/${product.slug}`,
      priceCurrency: 'PKR',
      price: product.price,
      availability: product.stock > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: product.shop?.name || process.env.NEXT_PUBLIC_STORE_NAME || 'Marketplace',
      },
    },
    ...(product.reviewsCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewsCount,
      },
    }),
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }}
    />
  )
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const product = await resolveProduct(slug)
  if (!product || !product.isActive) notFound()

  // Fetch related products — same category, brand, or shop (excluding this one),
  // ranked by rating. This mirrors the recommendation engine's "related" logic
  // but runs server-side so the detail page ships with related items immediately.
  const relatedWhere: any = {
    isActive: true,
    id: { not: product.id },
    OR: [
      ...(product.category ? [{ category: product.category }] : []),
      ...(product.brandId ? [{ brandId: product.brandId }] : []),
      { shopId: product.shopId },
    ],
  }
  const related = await db.product.findMany({
    where: relatedWhere,
    take: 8,
    orderBy: { rating: 'desc' },
    include: { shop: true, brand: true, city: true },
  })

  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value

  // Breadcrumb JSON-LD
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      ...(product.category
        ? [{ '@type': 'ListItem', position: 2, name: product.category }]
        : []),
      {
        '@type': 'ListItem',
        position: product.category ? 3 : 2,
        name: product.name,
        item: `${baseUrl}/product/${product.slug}`,
      },
    ],
  }

  return (
    <>
      <ProductJsonLd product={product} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailView
        product={normalize(product)}
        related={related.map(normalize)}
        storeName={smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}
      />
    </>
  )
}
