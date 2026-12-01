import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { db } from '@/lib/db'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const article = await db.article.findUnique({ where: { slug } })
  if (!article || article.status !== 'published') return { title: 'Article not found' }
  return {
    title: article.seoTitle || `${article.title} — Marketplace`,
    description: article.seoDescription || article.excerpt,
    openGraph: {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt,
      type: 'article',
      images: article.coverImage ? [article.coverImage] : [],
      publishedTime: article.publishedAt instanceof Date ? article.publishedAt.toISOString() : undefined,
      authors: [article.author],
    },
    alternates: { canonical: `/blog/${article.slug}` },
  }
}

// JSON-LD structured data for an Article — helps Google index it as a rich result.
function ArticleJsonLd({ article }: { article: any }) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const json = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.seoDescription || article.excerpt,
    image: article.coverImage ? [article.coverImage] : undefined,
    datePublished: article.publishedAt instanceof Date ? article.publishedAt.toISOString() : String(article.publishedAt),
    author: { '@type': 'Organization', name: article.author },
    publisher: {
      '@type': 'Organization',
      name: process.env.NEXT_PUBLIC_STORE_NAME || 'Marketplace',
      url: baseUrl,
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${baseUrl}/blog/${article.slug}` },
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params
  const article = await db.article.findUnique({ where: { slug } })
  if (!article || article.status !== 'published') notFound()

  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value

  const publishedAt = article.publishedAt instanceof Date ? article.publishedAt.toISOString() : String(article.publishedAt)

  let tags: string[] = []
  try { tags = JSON.parse(article.tags || '[]') } catch { tags = [] }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ArticleJsonLd article={article} />

      {/* Minimal header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden>
                <path d="M3 9l1-5h16l1 5M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9M3 9h18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight">{smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}</span>
          </a>
          <a href="/blog" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            ← All articles
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {article.category && (
          <div className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">
            {article.category}
          </div>
        )}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl mb-3">{article.title}</h1>
        <div className="flex items-center gap-3 text-sm text-muted-foreground mb-6">
          <span className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
            </svg>
            {new Date(publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </span>
          <span>·</span>
          <span>{article.author}</span>
        </div>

        {article.coverImage && (
          <div className="aspect-video rounded-lg overflow-hidden mb-8 bg-muted">
            <img src={article.coverImage} alt={article.title} className="h-full w-full object-cover" />
          </div>
        )}

        {article.excerpt && (
          <p className="text-lg text-muted-foreground leading-relaxed mb-6 border-l-4 border-primary pl-4 italic">
            {article.excerpt}
          </p>
        )}

        <article
          className="prose-content max-w-none text-foreground leading-relaxed
            [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3
            [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2
            [&_p]:mb-4 [&_p]:text-base [&_p]:leading-relaxed
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1.5
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:space-y-1.5
            [&_li]:text-base
            [&_strong]:font-semibold [&_strong]:text-foreground
            [&_a]:text-primary [&_a]:underline
            [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground
            [&_img]:rounded-lg [&_img]:my-6"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />

        {tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2 pt-6 border-t">
            {tags.map((t) => (
              <span key={t} className="inline-flex items-center gap-1 text-xs rounded-full bg-muted px-3 py-1">
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* CTA to shop */}
        <div className="mt-10 rounded-lg border-2 border-primary/20 bg-primary/5 p-6 text-center">
          <h3 className="font-semibold text-lg">Shop our authentic KPK products</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Pure honey, Bilona ghee, handcrafted chappals, and more — sourced directly from Charsadda.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
          >
            <ArrowLeft className="size-4" /> Back to store
          </a>
        </div>
      </main>

      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
