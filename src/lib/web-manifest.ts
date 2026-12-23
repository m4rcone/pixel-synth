import type { MetadataRoute } from "next";
import { LANG, type Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { BRAND_COLORS } from "@/lib/brand";
import { siteConfig } from "@/lib/site-config";

/** The site as an installed app, in a language: it opens in the editor. */
export function webManifest(locale: Locale): MetadataRoute.Manifest {
  const { appName, description } = shellTexts(locale);
  return {
    name: appName,
    short_name: siteConfig.name,
    description,
    lang: LANG[locale],
    start_url: localePath(locale, "/editor"),
    display: "standalone",
    background_color: BRAND_COLORS.surface,
    theme_color: BRAND_COLORS.surface,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
