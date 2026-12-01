import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/shared/providers";
import { db } from "@/lib/db";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  // All metadata comes from admin Settings + env vars — nothing hardcoded.
  const site = await getSiteSettings();
  const storeName = site.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace";
  const tagline = site.storeTagline || process.env.NEXT_PUBLIC_STORE_TAGLINE || "Your trusted marketplace.";
  const title = `${storeName} — ${tagline}`;

  const icons = site.storeLogo
    ? { icon: site.storeLogo, apple: site.storeLogo, shortcut: site.storeLogo }
    : undefined;

  return {
    title,
    description: site.storeDescription || `${storeName} — ${tagline}`,
    keywords: site.storeKeywords ? site.storeKeywords.split(',').map((k: string) => k.trim()) : undefined,
    authors: [{ name: storeName }],
    icons,
    openGraph: {
      title,
      description: tagline,
      siteName: storeName,
      type: "website",
    },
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
      </head>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
