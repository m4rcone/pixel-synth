/**
 * Where each page is in each language. The code names a page by its English
 * address, as it always did, and asks here for the visitor's: the links, the
 * site map and the search engines' `hreflang` all follow. Every page's script
 * carries this, so it lists only the names that change. Every address here is
 * public: never change one.
 */

import { LANG, LOCALES, localeOf, type Locale } from "@/i18n/locale";

/** By English address, the same page in the other languages. */
const TRANSLATED: Record<string, Record<Exclude<Locale, "en">, string>> = {
  "/": { "pt-br": "/pt-br" },
  "/editor": { "pt-br": "/pt-br/editor" },
  "/privacy": { "pt-br": "/pt-br/privacidade" },

  "/effects": { "pt-br": "/pt-br/efeitos" },
  "/effects/halftone": { "pt-br": "/pt-br/efeitos/reticula" },
  "/effects/risograph": { "pt-br": "/pt-br/efeitos/risografia" },
  "/effects/cmyk-halftone": { "pt-br": "/pt-br/efeitos/reticula-cmyk" },
  "/effects/ascii-art": { "pt-br": "/pt-br/efeitos/arte-ascii" },
  "/effects/engraving": { "pt-br": "/pt-br/efeitos/gravura" },
  "/effects/dithered-gif": { "pt-br": "/pt-br/efeitos/gif-com-dithering" },

  "/algorithms": { "pt-br": "/pt-br/algoritmos" },
  "/algorithms/jarvis-judice-and-ninke-jjn": {
    "pt-br": "/pt-br/algoritmos/jarvis-judice-ninke",
  },
  "/algorithms/two-row-sierra": {
    "pt-br": "/pt-br/algoritmos/sierra-de-duas-linhas",
  },
  "/algorithms/dot-diffusion": {
    "pt-br": "/pt-br/algoritmos/difusao-de-pontos",
  },
  "/algorithms/clustered-dot-halftone-ordered": {
    "pt-br": "/pt-br/algoritmos/pontos-aglomerados",
  },
  "/algorithms/blue-noise": { "pt-br": "/pt-br/algoritmos/ruido-azul" },
  "/algorithms/random-dither": { "pt-br": "/pt-br/algoritmos/aleatorio" },
  "/algorithms/halftone": { "pt-br": "/pt-br/algoritmos/reticula" },
  "/algorithms/line-screen": {
    "pt-br": "/pt-br/algoritmos/reticula-de-linhas",
  },
  "/algorithms/cross-hatch": { "pt-br": "/pt-br/algoritmos/hachura-cruzada" },
  "/algorithms/edge-ascii": {
    "pt-br": "/pt-br/algoritmos/ascii-com-contornos",
  },

  "/palettes": { "pt-br": "/pt-br/paletas" },
  "/palettes/cyanotype": { "pt-br": "/pt-br/paletas/cianotipo" },
  "/palettes/newsprint": { "pt-br": "/pt-br/paletas/jornal" },

  "/gallery": { "pt-br": "/pt-br/galeria" },
};

/** The sections: a page of one that isn't listed keeps its name in all. */
const SECTIONS = ["/effects", "/algorithms", "/palettes", "/gallery"];

/** The English address of every one listed, by the others. */
const ENGLISH = new Map(
  Object.entries(TRANSLATED).flatMap(([english, others]) =>
    Object.values(others).map((path) => [path, english] as const),
  ),
);

/** An address split into the page and what follows it (a query, an anchor). */
function split(href: string): [page: string, rest: string] {
  const at = href.search(/[?#]/);
  return at < 0 ? [href, ""] : [href.slice(0, at), href.slice(at)];
}

/** The folder a page is in, and its name there. */
function placeOf(page: string): [folder: string, name: string] {
  const at = page.lastIndexOf("/");
  return [page.slice(0, at), page.slice(at)];
}

/** Whether the site has something at an English address, or could. */
const isPlace = (english: string) =>
  english in TRANSLATED || SECTIONS.includes(placeOf(english)[0]);

/**
 * An address of the site, given in English, in another language: with its
 * query and anchor, and as it is where it leads to no page.
 */
export function localePath(locale: Locale, href: string): string {
  const [page, rest] = split(href);
  if (locale === "en" || !isPlace(page)) return href;
  const [folder, name] = placeOf(page);
  const listed = TRANSLATED[page]?.[locale];
  return (listed ?? TRANSLATED[folder][locale] + name) + rest;
}

/** The English address of the page at `pathname`, in whatever language. */
export function englishPath(pathname: string): string {
  const listed = ENGLISH.get(pathname);
  if (listed) return listed;
  const [folder, name] = placeOf(pathname);
  const section = ENGLISH.get(folder);
  return section && SECTIONS.includes(section) ? section + name : pathname;
}

/**
 * The page at `pathname` in another language, or that language's home for
 * an address that leads nowhere.
 */
export function pageIn(locale: Locale, pathname: string): string {
  if (localeOf(pathname) === locale) return pathname;
  const english = englishPath(pathname);
  return localePath(locale, isPlace(english) ? english : "/");
}

/** The last part of a page's address in a language: its route's `slug`. */
export const slugIn = (locale: Locale, english: string) =>
  localePath(locale, english).split("/").at(-1)!;

/** The page of a section a `slug` names in a language, by its English one. */
export const slugFrom = (locale: Locale, section: string, slug: string) =>
  placeOf(englishPath(`${localePath(locale, section)}/${slug}`))[1].slice(1);

/**
 * A page's address in each language, as search engines ask for them: every
 * version lists them all, itself too, and English is for everyone else.
 */
export function languageAlternates(english: string): Record<string, string> {
  return {
    ...Object.fromEntries(
      LOCALES.map((locale) => [LANG[locale], localePath(locale, english)]),
    ),
    // Portugal and everyone else who reads it: there is one Portuguese.
    pt: localePath("pt-br", english),
    "x-default": english,
  };
}
