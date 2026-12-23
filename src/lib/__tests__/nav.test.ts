import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { isTranslated, localePath } from "@/i18n/paths";
import { inStudio, keepsWork, navItems } from "@/lib/nav";

/** The folders of a studio route group, as addresses. */
const places = (app: string, prefix = "") =>
  readdirSync(
    fileURLToPath(new URL(`../../app/${app}/(studio)`, import.meta.url)),
    { withFileTypes: true },
  )
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${prefix}/${entry.name}`)
    .sort();

describe("the site's places", () => {
  it.each(LOCALES)(
    "are the folders of the studio, which share the editor's state (%s)",
    (locale) => {
      const hrefs = ["/editor", ...navItems(locale).map(({ href }) => href)];
      const here = hrefs
        .filter((href) => isTranslated(locale, href))
        .map((href) => localePath(locale, href));
      expect(here.sort()).toEqual(
        locale === "en" ? places("(en)") : places(locale, `/${locale}`),
      );
    },
  );

  it("cover their pages, and nothing else", () => {
    for (const path of [
      "/editor",
      "/effects/riso",
      "/palettes/nes",
      "/pt-br/editor",
      "/pt-br/efeitos/reticula",
    ]) {
      expect(inStudio(path), path).toBe(true);
    }
    for (const path of [
      "/",
      "/privacy",
      "/editorial",
      "/samples/a.png",
      "/pt-br",
      "/pt-br/privacidade",
    ]) {
      expect(inStudio(path), path).toBe(false);
    }
  });

  it("keep what is open in the editor, within a language", () => {
    expect(keepsWork("/editor", "/effects/halftone")).toBe(true);
    expect(keepsWork("/pt-br/editor", "/pt-br/efeitos")).toBe(true);
    expect(keepsWork("/editor", "/")).toBe(false);
    // Another language is another document, and so are the pages that are
    // only in English.
    expect(keepsWork("/editor", "/pt-br/editor")).toBe(false);
    expect(keepsWork("/pt-br/editor", "/gallery")).toBe(false);
  });
});
