import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { PageTransition } from "@/components/page-transition";
import { RouteFocusManager } from "@/components/route-focus-manager";
import { BRAND_COLORS } from "@/lib/brand";
import { siteConfig } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { analyticsEnabled } from "@/lib/analytics";

// Everything people read: prose, controls and titles. The only preloaded
// font.
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

// Numbers and readouts. Not preloaded: the fallback's size-adjust keeps the
// swap from shifting layout.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Accent numerals and the footer's wordmark (Google Fonts' Geist Pixel, which
// next/font/google doesn't list yet; OFL, see src/assets/fonts).
const geistPixel = localFont({
  variable: "--font-geist-pixel",
  src: "../assets/fonts/GeistPixel-Regular.woff2",
  weight: "400",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  authors: [{ name: siteConfig.creator, url: siteConfig.links.github }],
  creator: siteConfig.creator,
  publisher: siteConfig.name,
  category: "image editing",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    url: "/",
    siteName: siteConfig.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  // The browser chrome matches the paper every view sits on.
  themeColor: BRAND_COLORS.surface,
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${geistPixel.variable}`}
    >
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="bg-primary text-on-primary text-ui outline-focus fixed top-3 left-3 z-50 -translate-y-20 rounded-full px-4 py-2 font-medium transition-transform focus:translate-y-0 focus:outline-2 focus:outline-offset-2"
        >
          Skip to content
        </a>
        <RouteFocusManager />
        <PageTransition by="area">{children}</PageTransition>
        <Analytics />
        {analyticsEnabled() && <AnalyticsConsent />}
      </body>
    </html>
  );
}
