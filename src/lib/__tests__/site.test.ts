import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { pageUpdated, siteConfig } from "@/lib/site-config";

// Search engines truncate longer snippets.
describe("site metadata", () => {
  it.each(LOCALES)(
    "fits the home and the editor in a snippet (%s)",
    (locale) => {
      const { title, description, editorPage } = shellTexts(locale);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(160);
      expect(
        `${editorPage.title} | ${siteConfig.name}`.length,
      ).toBeLessThanOrEqual(60);
      expect(editorPage.description.length).toBeLessThanOrEqual(160);
    },
  );
});

describe("page update dates", () => {
  it("are real dates, never before the site-wide one", () => {
    const own = Object.values(siteConfig.pageUpdates);
    for (const date of [siteConfig.updated, ...own]) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(date))).toBe(false);
      expect(date >= siteConfig.updated).toBe(true);
    }
  });

  it("are a page's own, or the site's", () => {
    for (const [path, date] of Object.entries(siteConfig.pageUpdates)) {
      expect(pageUpdated(path)).toBe(date);
    }
    expect(pageUpdated("/a-page-without-one")).toBe(siteConfig.updated);
  });
});
