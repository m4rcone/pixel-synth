/**
 * Where each page is in each language. The code names a page by its English
 * address, as it always did, and asks here for the visitor's. What isn't in
 * this map is only in English: it keeps its one address, and the links to it
 * say so (LocaleLink). A page translated later goes in it, and every link,
 * the site map and the search engines' `hreflang` follow. Every address here
 * is public: never change one.
 */

import { LANG, LOCALES, localeOf, type Locale } from "@/i18n/locale";

/** By English address, the same page in the other languages. */
const TRANSLATED: Record<string, Record<Exclude<Locale, "en">, string>> = {
  "/": { "pt-br": "/pt-br" },
  "/editor": { "pt-br": "/pt-br/editor" },
  "/effects": { "pt-br": "/pt-br/efeitos" },
  "/effects/halftone": { "pt-br": "/pt-br/efeitos/reticula" },
  "/effects/risograph": { "pt-br": "/pt-br/efeitos/risografia" },
  "/effects/cmyk-halftone": { "pt-br": "/pt-br/efeitos/reticula-cmyk" },
  "/effects/1-bit": { "pt-br": "/pt-br/efeitos/1-bit" },
  "/effects/pixel-art": { "pt-br": "/pt-br/efeitos/pixel-art" },
  "/effects/ascii-art": { "pt-br": "/pt-br/efeitos/arte-ascii" },
  "/effects/engraving": { "pt-br": "/pt-br/efeitos/gravura" },
  "/effects/dithered-gif": { "pt-br": "/pt-br/efeitos/gif-com-dithering" },
  "/privacy": { "pt-br": "/pt-br/privacidade" },
};

/** The English address of every page that has another, by that other. */
const ENGLISH = new Map(
  Object.entries(TRANSLATED).flatMap(([english, others]) =>
    Object.values(others).map((path) => [path, english] as const),
  ),
);

/** The English addresses of the pages that are in every language. */
export const TRANSLATED_PATHS = Object.keys(TRANSLATED);

/** An address split into the page and what follows it (a query, an anchor). */
function split(href: string): [page: string, rest: string] {
  const at = href.search(/[?#]/);
  return at < 0 ? [href, ""] : [href.slice(0, at), href.slice(at)];
}

/** Whether what an address of the site leads to is in this language. */
export function isTranslated(locale: Locale, href: string) {
  const [page] = split(href);
  return locale === "en" || page === "" || page in TRANSLATED;
}

/**
 * An address of the site, given in English, in another language: with its
 * query and anchor, and as it is where the page is only in English.
 */
export function localePath(locale: Locale, href: string): string {
  if (locale === "en") return href;
  const [page, rest] = split(href);
  return (TRANSLATED[page]?.[locale] ?? page) + rest;
}

/** The English address of the page at `pathname`, in whatever language. */
export function englishPath(pathname: string): string {
  return ENGLISH.get(pathname) ?? pathname;
}

/**
 * The page at `pathname` in another language, or that language's home for
 * a page that is only in one.
 */
export function pageIn(locale: Locale, pathname: string): string {
  if (localeOf(pathname) === locale) return pathname;
  const english = englishPath(pathname);
  if (!(english in TRANSLATED)) return localePath(locale, "/");
  return localePath(locale, english);
}

/**
 * A page's address in each language, as search engines ask for them: every
 * version lists them all, itself too, and English is for everyone else.
 * Undefined for a page in one language.
 */
export function languageAlternates(
  english: string,
): Record<string, string> | undefined {
  if (!(english in TRANSLATED)) return undefined;
  return {
    ...Object.fromEntries(
      LOCALES.map((locale) => [LANG[locale], localePath(locale, english)]),
    ),
    // Portugal and everyone else who reads it: there is one Portuguese.
    pt: localePath("pt-br", english),
    "x-default": english,
  };
}
