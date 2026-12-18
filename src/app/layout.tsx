import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { PageTransition } from "@/components/page-transition";
import { RouteFocusManager } from "@/components/route-focus-manager";
import { BRAND_COLORS } from "@/lib/brand";
import { siteConfig } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { analyticsEnabled } from "@/lib/analytics";

// Everything but numbers: prose, controls and titles (a little expanded,
// through the width axis). The only preloaded font.
const monaSans = Mona_Sans({
  variable: "--font-mona-sans",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Numbers and readouts. Not preloaded: the fallback's size-adjust keeps the
// swap from shifting layout.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
  // The browser chrome matches the board, the dark page every view sits on.
  themeColor: BRAND_COLORS.board,
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${monaSans.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="sheet shadow-panel text-ui outline-focus fixed top-3 left-3 z-50 -translate-y-20 rounded-lg px-4 py-2 font-medium transition-transform focus:translate-y-0 focus:outline-2"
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
