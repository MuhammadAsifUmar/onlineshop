import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { BlogList } from '@/components/storefront/blog-list'

export const metadata: Metadata = {
  title: 'Blog — Asif\'s Brothers Store',
  description:
    'Recipes, health tips, and stories from Asif\'s Brothers Store. Learn how to use Sidr honey, Bilona ghee, shilajit, and more.',
}

export default async function BlogPage() {
  const articles = await db.article.findMany({
    where: { status: 'published' },
    orderBy: { publishedAt: 'desc' },
  })
  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value

  return <BlogList articles={articles} storeName={smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"} />
}
