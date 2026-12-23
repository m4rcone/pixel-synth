import { describe, expect, it } from "vitest";
import { localeOf, LOCALES } from "@/i18n/locale";
import {
  englishPath,
  languageAlternates,
  localePath,
  pageIn,
  slugFrom,
  slugIn,
} from "@/i18n/paths";
import { PAGES } from "@/lib/__tests__/site-pages";

describe("an address's language", () => {
  it("is its folder's, and English without one", () => {
    expect(localeOf("/pt-br")).toBe("pt-br");
    expect(localeOf("/pt-br/efeitos/reticula")).toBe("pt-br");
    for (const path of ["/", "/editor", "/pt-brasil", "/pt", "/en"]) {
      expect(localeOf(path)).toBe("en");
    }
  });
});

describe("a page's addresses", () => {
  it("are one for each language, all different, and lead to each other", () => {
    const seen = new Set<string>();
    for (const english of PAGES) {
      expect(localePath("en", english)).toBe(english);
      for (const locale of LOCALES) {
        const path = localePath(locale, english);
        expect(localeOf(path)).toBe(locale);
        expect(englishPath(path)).toBe(english);
        expect(path).toMatch(/^\/[a-z0-9/-]*$/);
        expect(seen.has(path)).toBe(false);
        seen.add(path);
        for (const other of LOCALES) {
          expect(pageIn(other, path)).toBe(localePath(other, english));
        }
      }
    }
  });

  it("have a slug that names the page in a language, and back", () => {
    const [, section, slug] = "/algorithms/blue-noise".split("/");
    expect(slugIn("pt-br", `/${section}/${slug}`)).toBe("ruido-azul");
    for (const english of PAGES) {
      const [, section, slug] = english.split("/");
      if (!slug) continue;
      for (const locale of LOCALES) {
        const there = slugIn(locale, english);
        expect(slugFrom(locale, `/${section}`, there), english).toBe(slug);
      }
    }
  });

  // Public, and on other people's pages: these never change.
  it("are the ones the site has in Portuguese", () => {
    for (const [english, portuguese] of [
      ["/effects/halftone", "/pt-br/efeitos/reticula"],
      ["/algorithms/two-row-sierra", "/pt-br/algoritmos/sierra-de-duas-linhas"],
      ["/algorithms/atkinson", "/pt-br/algoritmos/atkinson"],
      ["/palettes/newsprint", "/pt-br/paletas/jornal"],
      ["/palettes/game-boy", "/pt-br/paletas/game-boy"],
      ["/gallery/horse-in-motion", "/pt-br/galeria/horse-in-motion"],
    ]) {
      expect(localePath("pt-br", english)).toBe(portuguese);
    }
  });

  it("keep what follows the page", () => {
    expect(localePath("pt-br", "/editor?work=lion&s=abc")).toBe(
      "/pt-br/editor?work=lion&s=abc",
    );
    expect(localePath("pt-br", "/?a=1#faq")).toBe("/pt-br?a=1#faq");
    expect(localePath("pt-br", "/palettes#palette-custom")).toBe(
      "/pt-br/paletas#palette-custom",
    );
    expect(localePath("pt-br", "#works-title")).toBe("#works-title");
    expect(localePath("en", "/editor?work=lion")).toBe("/editor?work=lion");
  });

  it("stay as they are where there is no page", () => {
    expect(localePath("pt-br", "/samples/whale.png")).toBe(
      "/samples/whale.png",
    );
    // From one, the other language starts at its home.
    expect(pageIn("pt-br", "/nothing")).toBe("/pt-br");
    expect(pageIn("en", "/pt-br/nada")).toBe("/");
    // An address half in each language is no page's.
    expect(pageIn("en", "/pt-br/gallery")).toBe("/");
  });

  it("list every language for search engines, English for the rest", () => {
    expect(languageAlternates("/effects/halftone")).toEqual({
      en: "/effects/halftone",
      "pt-BR": "/pt-br/efeitos/reticula",
      pt: "/pt-br/efeitos/reticula",
      "x-default": "/effects/halftone",
    });
  });
});
