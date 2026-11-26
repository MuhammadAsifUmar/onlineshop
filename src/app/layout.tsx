import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/shared/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Asif's Brothers Store — Authentic KPK, delivered nationwide.",
  description:
    "Asif's Brothers Store brings the finest of Khyber Pakhtunkhwa to your doorstep — pure Charsadda honey, traditional Bilona ghee, handcrafted Peshawari chappals, premium dry fruits, and natural herbal remedies. Sourced directly from local farmers and artisans.",
  keywords: [
    "Asif Brothers",
    "Charsadda honey",
    "Sidr honey Pakistan",
    "Palosa honey",
    "desi ghee",
    "Peshawari chappal",
    "KPK products",
    "Pakistan ecommerce",
    "dry fruits Pakistan",
  ],
  authors: [{ name: "Asif's Brothers Store" }],
  openGraph: {
    title: "Asif's Brothers Store — Authentic KPK, delivered nationwide.",
    description:
      "Pure Charsadda honey, Bilona ghee, handcrafted Peshawari chappals, dry fruits & herbal remedies — sourced directly from KPK.",
    siteName: "Asif's Brothers Store",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  // Organization JSON-LD — gives Google rich metadata about the store (helps SEO + knowledge panel).
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: "Asif's Brothers Store",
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
