import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "./components/app-shell";
import FacebookPixel from "@/app/components/FacebookPixel";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://asenterprise.store";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AS Enterprise | Smart Everyday Products in Bangladesh",
    template: "%s | AS Enterprise",
  },
  description:
    "AS Enterprise offers practical, high-quality products for everyday living in Bangladesh, from smart gadgets and home essentials to everyday convenience items.",
  applicationName: "AS Enterprise",
  authors: [{ name: "AS Enterprise" }],
  keywords: [
    "AS Enterprise",
    "Bangladesh ecommerce",
    "online shopping Bangladesh",
    "home products Bangladesh",
    "smart gadgets Bangladesh",
    "portable fan",
    "solar light",
    "electronics store Bangladesh",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "AS Enterprise | Smart Everyday Products in Bangladesh",
    description:
      "Shop practical and reliable products designed for modern everyday life in Bangladesh.",
    url: siteUrl,
    siteName: "AS Enterprise",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "AS Enterprise",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AS Enterprise",
    description:
      "Smart everyday products and trusted shopping for customers in Bangladesh.",
    images: ["/og-image.svg"],
  },
  icons: {
    icon: "/logo.webp",
    shortcut: "/logo.webp",
    apple: "/logo.webp",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    other: {
      'facebook-domain-verification': 'yj4fm8eo28yn9o0qm3hujzfjbzljlv',
      'google-site-verification': 'Zfx7VSKwGvpf6NCZ6Ai4Z1nm9ayeIRr2stZ9lN5VyQ0',
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID || '';
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'AS Enterprise',
    url: siteUrl,
    logo: `${siteUrl}/logo.webp`,
    sameAs: ['https://www.facebook.com', 'https://www.instagram.com'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      areaServed: 'BD',
      availableLanguage: ['English', 'Bangla'],
    },
  };

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <AppShell>{children}</AppShell>
        {pixelId && <FacebookPixel pixelId={pixelId} />}
      </body>
    </html>
  );
}
