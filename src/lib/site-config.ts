/**
 * What is the same in every language: names, addresses and dates. The
 * site's texts are in i18n, and the metadata made of both in site.ts.
 */

export const siteConfig = {
  name: "PixelSynth",
  url: "https://pixelsynth.art",
  creator: "m4rcone",
  /**
   * Last meaningful content update (YYYY-MM-DD) of the pages without a date
   * of their own in `pageUpdates`; used by the sitemap, the structured data
   * and the privacy page.
   */
  updated: "2026-12-22",
  /** Pages updated since, by their English path. */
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
