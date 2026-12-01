import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/shared/providers";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  // All metadata comes from admin Settings + env vars — nothing hardcoded.
  const site = await getSiteSettings();
  const storeName = site.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace";
  const tagline = site.storeTagline || process.env.NEXT_PUBLIC_STORE_TAGLINE || "Your trusted marketplace.";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://onlineshop.asifumar.dev'
  const keywords = site.storeKeywords
    ? site.storeKeywords.split(',').map((k: string) => k.trim()).filter(Boolean)
    : [
        'online shopping Pakistan',
        'Pakistani online marketplace',
        'honey online',
        'desi ghee',
        'Peshawari chappal',
        'KPK products',
        'local shops Pakistan',
      ]
  const title = `${storeName} — ${tagline}`;

  const icons = site.storeLogo
    ? { icon: site.storeLogo, apple: site.storeLogo, shortcut: site.storeLogo }
    : undefined;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description: site.storeDescription || `${storeName} — ${tagline}`,
    keywords,
    authors: [{ name: storeName }],
    icons,
    alternates: { canonical: '/' },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: {
      title,
      description: tagline,
      siteName: storeName,
      type: "website",
      url: siteUrl,
    },
    twitter: { card: 'summary_large_image', title, description: tagline },
  };
}

/** Read site settings from the DB. Falls back to env vars if DB is unavailable. */
async function getSiteSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.setting.findMany();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  } catch {
    return {};
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const site = await getSiteSettings()
  const storeName = site.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"
  const storeCity = site.footerAddress || process.env.NEXT_PUBLIC_STORE_CITY || ""
  const storeRegion = process.env.NEXT_PUBLIC_STORE_REGION || ""
  const storeCountry = process.env.NEXT_PUBLIC_STORE_COUNTRY || "PK"

  // Organization JSON-LD — all values from DB settings + env vars, nothing hardcoded.
  const orgJsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: storeName,
    logo: site.storeLogo || undefined,
    description: site.storeDescription || site.storeTagline || '',
    url: baseUrl,
  }

  // Only add address if we have city/region
  if (storeCity || storeRegion || storeCountry) {
    orgJsonLd.address = {
      '@type': 'PostalAddress',
      ...(storeCity && { addressLocality: storeCity }),
      ...(storeRegion && { addressRegion: storeRegion }),
      addressCountry: storeCountry,
    }
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <link rel="sitemap" href="/sitemap.xml" />
        <link rel="alternate" type="application/rss+xml" title="Marketplace blog" href="/blog/rss.xml" />
      </head>
      <body
        suppressHydrationWarning
        className="antialiased bg-background text-foreground"
      >
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
