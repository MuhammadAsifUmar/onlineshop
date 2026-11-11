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
