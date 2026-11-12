'use client'

import { Calendar, User, Tag, ArrowLeft, Store } from 'lucide-react'
import type { Article } from '@/lib/types'
import { formatShortDate } from '@/lib/api'

function parseTags(tags: string): string[] {
  try { return JSON.parse(tags || '[]') } catch { return [] }
}

export function BlogList({ articles, storeName }: { articles: any[]; storeName: string }) {
  const published = articles
    .filter((a) => a.status === 'published')
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())

  const categories = [...new Set(published.map((a) => a.category).filter(Boolean))]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Announcement bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-4xl px-4 py-2 text-center text-xs font-medium sm:px-6 sm:text-sm">
          Free delivery on orders above Rs. 4,000 — nationwide. COD available.
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Store className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">{storeName}</span>
          </a>
          <a href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            ← Back to store
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="text-center mb-10">
          <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            Blog
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Recipes, tips & stories
          </h1>
          <p className="mt-2 text-base text-muted-foreground max-w-xl mx-auto">
            Learn how to use Sidr honey, Bilona ghee, shilajit, and our other authentic KPK products.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {categories.map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium">
                <Tag className="size-3" /> {c}
              </span>
            ))}
          </div>
        )}

        {published.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No articles yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {published.map((a) => {
              const tags = parseTags(a.tags)
              return (
                <a
                  key={a.id}
                  href={`/blog/${a.slug}`}
                  className="group rounded-lg border overflow-hidden bg-card transition hover:shadow-md"
                >
                  {a.coverImage && (
                    <div className="aspect-video overflow-hidden bg-muted">
                      <img
                        src={a.coverImage}
                        alt={a.title}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-2">
                    {a.category && (
                      <span className="inline-block text-xs font-semibold uppercase tracking-wide text-primary">
                        {a.category}
                      </span>
                    )}
                    <h2 className="font-semibold text-lg leading-tight group-hover:text-primary transition">
                      {a.title}
                    </h2>
                    {a.excerpt && <p className="text-sm text-muted-foreground line-clamp-2">{a.excerpt}</p>}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3" /> {formatShortDate(a.publishedAt instanceof Date ? a.publishedAt.toISOString() : String(a.publishedAt))}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="size-3" /> {a.author}
                      </span>
                    </div>
                  </div>
                </a>
              )
            })}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
