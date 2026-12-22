import type { Metadata } from "next";
import { ALGORITHMS } from "@/lib/algorithms";

export const siteConfig = {
  name: "PixelSynth",
  /** Home title, used as is (the root layout applies no template to it). */
  title: "Online Dithering, Halftone & Pixel Art Tool | PixelSynth",
  url: "https://pixelsynth.art",
  description: `Turn a photo or a GIF into halftone dots, riso inks, pixel art or ASCII. A free dithering editor with ${ALGORITHMS.length} algorithms that runs in your browser.`,
  creator: "m4rcone",
  previewImage: "/specimens/floyd-steinberg.png",
  /**
   * Last meaningful content update (YYYY-MM-DD) of the pages without a date
   * of their own in `pageUpdates`; used by the sitemap, the structured data
   * and the privacy page.
   */
  updated: "2026-12-22",
  /** Pages updated since, by path. */
  pageUpdates: {} as Record<string, string>,
  links: {
    /** Author profile (structured data). */
    github: "https://github.com/m4rcone",
    /** Source code (site navigation). */
    repository: "https://github.com/m4rcone/pixel-synth",
  },
};

/** Last meaningful content update of a page: its own date or the site's. */
export function pageUpdated(path: string) {
  return siteConfig.pageUpdates[path] ?? siteConfig.updated;
}

export function absoluteUrl(path = "/") {
  return new URL(path, siteConfig.url).toString();
}

/**
 * Per-page metadata with a canonical URL and matching Open Graph / Twitter
 * fields. Social images come from the route's `opengraph-image` file.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const fullTitle = `${title} | ${siteConfig.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}

export function breadcrumbStructuredData(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map(
      (item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path),
      }),
    ),
  };
}
