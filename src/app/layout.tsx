import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MallMart — One marketplace. Many shops.",
  description:
    "MallMart brings together independent makers under one roof — honey artisans, fashion houses, perfumers, electronics, books, plants and more. Shop across specialty stores in a single marketplace.",
  keywords: [
    "marketplace",
    "multi-shop",
    "ecommerce",
    "honey",
    "clothing",
    "perfume",
    "MallMart",
  ],
  authors: [{ name: "MallMart" }],
  openGraph: {
    title: "MallMart — One marketplace. Many shops.",
    description:
      "Shop across specialty stores — honey, clothing, perfume, electronics, books, plants — all under one marketplace.",
    siteName: "MallMart",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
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
