/**
 * The site's languages. English has the addresses the site always had; any
 * other lives under a folder named after it (paths.ts).
 */
export const LOCALES = ["en", "pt-br"] as const;

export type Locale = (typeof LOCALES)[number];

/** Each as browsers, screen readers and search engines name it. */
export const LANG: Record<Locale, string> = { en: "en", "pt-br": "pt-BR" };

/** Each in its own words, for the links from one to the other. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  "pt-br": "Português",
};

/** The language of the page at an address. */
export function localeOf(pathname: string): Locale {
  return (
    LOCALES.find(
      (locale) =>
        pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
    ) ?? "en"
  );
}
