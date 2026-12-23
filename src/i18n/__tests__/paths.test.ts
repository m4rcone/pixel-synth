import { describe, expect, it } from "vitest";
import { localeOf, LOCALES } from "@/i18n/locale";
import {
  englishPath,
  isTranslated,
  languageAlternates,
  localePath,
  pageIn,
  TRANSLATED_PATHS,
} from "@/i18n/paths";
import { EFFECTS, effectHref } from "@/lib/effects";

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
    for (const english of TRANSLATED_PATHS) {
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

  it("include every effect's", () => {
    for (const { id } of EFFECTS) {
      expect(TRANSLATED_PATHS).toContain(effectHref(id));
    }
  });

  it("keep what follows the page", () => {
    expect(localePath("pt-br", "/editor?work=lion&s=abc")).toBe(
      "/pt-br/editor?work=lion&s=abc",
    );
    expect(localePath("pt-br", "/?a=1#faq")).toBe("/pt-br?a=1#faq");
    expect(localePath("pt-br", "#works-title")).toBe("#works-title");
    expect(localePath("en", "/editor?work=lion")).toBe("/editor?work=lion");
  });

  it("stay as they are for a page that is only in English", () => {
    expect(isTranslated("pt-br", "/palettes/riso")).toBe(false);
    expect(localePath("pt-br", "/palettes/riso")).toBe("/palettes/riso");
    expect(isTranslated("pt-br", "/editor?sample=1")).toBe(true);
    expect(isTranslated("pt-br", "#works-title")).toBe(true);
    expect(isTranslated("en", "/palettes/riso")).toBe(true);
    // From one, the other language starts at its home.
    expect(pageIn("pt-br", "/palettes/riso")).toBe("/pt-br");
    expect(pageIn("en", "/pt-br/nada")).toBe("/");
  });

  it("list every language for search engines, English for the rest", () => {
    expect(languageAlternates("/effects/halftone")).toEqual({
      en: "/effects/halftone",
      "pt-BR": "/pt-br/efeitos/reticula",
      pt: "/pt-br/efeitos/reticula",
      "x-default": "/effects/halftone",
    });
    expect(languageAlternates("/gallery")).toBeUndefined();
  });
});
