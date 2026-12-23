/**
 * What the pages tell browsers, search engines and other sites, in their
 * language. It reads every language's texts, so nothing that runs in the
 * browser imports it: what that needs is in site-config.ts.
 */

import type { Metadata, Viewport } from "next";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { languageAlternates, localePath } from "@/i18n/paths";
import { BRAND_COLORS } from "@/lib/brand";
import { absoluteUrl, siteConfig } from "@/lib/site-config";

/** The languages as Open Graph names them. */
const OG_LOCALE: Record<Locale, string> = { en: "en_US", "pt-br": "pt_BR" };

/** What a page's title, description and address give its metadata. */
function shared(
  locale: Locale,
  title: string,
  description: string,
  path: string,
): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  const languages = languageAlternates(path);
  return {
    alternates: {
      canonical: localePath(locale, path),
      ...(languages && { languages }),
    },
    openGraph: {
      title,
      description,
      url: localePath(locale, path),
      siteName: siteConfig.name,
      locale: OG_LOCALE[locale],
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * Per-page metadata with a canonical URL, the page's address in the other
 * languages and matching Open Graph / Twitter fields. `path` is its English
 * address. Social images come from the route's `opengraph-image` file.
 */
export function pageMetadata({
  locale,
  title,
  description,
  path,
}: {
  locale: Locale;
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    ...shared(locale, `${title} | ${siteConfig.name}`, description, path),
  };
}

/** The metadata of a language's root layout: the site's, and its home's. */
export function siteMetadata(locale: Locale): Metadata {
  const { title, description } = shellTexts(locale);
  return {
    metadataBase: new URL(siteConfig.url),
    applicationName: siteConfig.name,
    title: { default: title, template: `%s | ${siteConfig.name}` },
    description,
    authors: [{ name: siteConfig.creator, url: siteConfig.links.github }],
    creator: siteConfig.creator,
    publisher: siteConfig.name,
    category: "image editing",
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
    ...shared(locale, title, description, "/"),
  };
}

export const siteViewport: Viewport = {
  // The browser chrome matches the paper every view sits on.
  themeColor: BRAND_COLORS.surface,
  colorScheme: "dark",
};

/** The site in a language, as structured data points to it from its pages. */
export const websiteData = (locale: Locale) => ({
  "@type": "WebSite",
  name: siteConfig.name,
  url: locale === "en" ? siteConfig.url : absoluteUrl(localePath(locale, "/")),
});

/** The trail to a page, by English paths. */
export function breadcrumbStructuredData(
  locale: Locale,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: shellTexts(locale).home, path: "/" },
      ...items,
    ].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(localePath(locale, item.path)),
    })),
  };
}
