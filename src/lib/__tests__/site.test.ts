import { describe, expect, it } from "vitest";
import { pageUpdated, siteConfig } from "@/lib/site";

// Search engines truncate longer snippets.
describe("site metadata", () => {
  it("keeps the home title and description within snippet limits", () => {
    expect(siteConfig.title.length).toBeLessThanOrEqual(60);
    expect(siteConfig.description.length).toBeLessThanOrEqual(160);
  });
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
