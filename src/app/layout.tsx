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
  // Title, tagline, logo and favicon all come from admin Settings — nothing hardcoded.
  const site = await getSiteSettings();
  const storeName = site.storeName || "Asif's Brothers Store";
  const tagline = site.storeTagline || "Authentic KPK, delivered nationwide.";
  const title = `${storeName} — ${tagline}`;

  const icons = site.storeLogo
    ? { icon: site.storeLogo, apple: site.storeLogo, shortcut: site.storeLogo }
    : undefined;

  return {
    title,
    description: `${storeName} brings the finest of Khyber Pakhtunkhwa to your doorstep — pure Charsadda honey, traditional Bilona ghee, handcrafted Peshawari chappals, premium dry fruits, and natural herbal remedies. Sourced directly from local farmers and artisans.`,
    keywords: [
      "Charsadda honey",
      "Sidr honey Pakistan",
      "Palosa honey",
      "desi ghee",
      "Peshawari chappal",
      "KPK products",
      "Pakistan ecommerce",
      "dry fruits Pakistan",
    ],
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

/** Read a site setting on the server (name, logo, tagline) — admin-controlled. */
async function getSiteSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.setting.findMany({
      where: { key: { in: ["storeName", "storeTagline", "storeLogo"] } },
    });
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
  const storeName = site.storeName || "Asif's Brothers Store"
  // Organization JSON-LD — gives Google rich metadata about the store (helps SEO + knowledge panel).
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: storeName,
    logo: site.storeLogo || undefined,
    description: 'Authentic KPK products — pure Charsadda honey, Bilona ghee, handcrafted Peshawari chappals, dry fruits, and herbal remedies. Sourced directly from local farmers and artisans in Charsadda, Pakistan.',
    url: baseUrl,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Charsadda',
      addressRegion: 'Khyber Pakhtunkhwa',
      addressCountry: 'PK',
    },
    knowsAbout: ['Sidr honey', 'Palosa honey', 'Bilona desi ghee', 'Peshawari chappal', 'dry fruits', 'shilajit', 'KPK products'],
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
