import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { algorithmTexts } from "@/i18n/pages";
import { getGuide } from "@/lib/algorithm-guides";
import { ALGORITHMS } from "@/lib/algorithms";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";
import { siteConfig } from "@/lib/site-config";
import { faqLinks, isKnownHref, linksIn } from "./known-href";

const PAGES = LOCALES.flatMap((locale) =>
  ALGORITHMS.map((algorithm) => ({
    algorithm,
    slug: algorithm.slug,
    locale,
  })),
);

describe.each(PAGES)(
  "the guide to $slug ($locale)",
  ({ algorithm, slug, locale }) => {
    const guide = getGuide(slug, locale);
    const english = getGuide(slug, "en");

    // Search engines truncate longer snippets.
    it("fits the title and description in a search snippet", () => {
      const title = algorithmTexts(locale).title(algorithm);
      expect(`${title} | ${siteConfig.name}`.length).toBeLessThanOrEqual(60);
      expect(guide.description.length).toBeLessThanOrEqual(160);
    });

    it("compares itself with three other algorithms", () => {
      const slugs = guide.compare.map(({ slug }) => slug);
      expect(slugs[0]).toBe(slug);
      expect(new Set(slugs).size).toBe(4);
      for (const { look } of guide.compare) expect(look).toBeTruthy();
    });

    it("links only to pages that exist", () => {
      const hrefs = [
        ...Object.values(guide.use).flatMap(linksIn),
        ...faqLinks(guide.faq),
      ];
      for (const href of hrefs) expect(isKnownHref(href), href).toBe(true);
    });

    it("says as much in every language, with the same links", () => {
      expect(guide.method).toHaveLength(english.method.length);
      expect(Object.keys(guide.use).sort()).toEqual(
        Object.keys(english.use).sort(),
      );
      for (const [name, parts] of Object.entries(guide.use)) {
        const there = english.use[name as keyof typeof english.use];
        expect(linksIn(parts).sort(), name).toEqual(linksIn(there).sort());
      }
      expect(guide.faq).toHaveLength(english.faq.length);
      guide.faq.forEach((entry, index) => {
        expect(faqLinks([entry]).sort(), entry.question).toEqual(
          faqLinks([english.faq[index]]).sort(),
        );
      });
    });

    it("mirrors the visible FAQ in its structured data", () => {
      const data = faqStructuredData(guide.faq);
      expect(data.mainEntity.map((item) => item.name)).toEqual(
        guide.faq.map((entry) => entry.question),
      );
      data.mainEntity.forEach((item, index) => {
        expect(item.acceptedAnswer.text).toBe(
          faqAnswerText(guide.faq[index].answer),
        );
      });
    });
  },
);

describe.each(LOCALES)("the algorithms' index (%s)", (locale) => {
  const { index } = algorithmTexts(locale);

  it("fits the title and description in a search snippet", () => {
    expect(`${index.title} | ${siteConfig.name}`.length).toBeLessThanOrEqual(
      60,
    );
    expect(index.description.length).toBeLessThanOrEqual(160);
  });

  it("links to the same pages in every language, all there", () => {
    const { uses, faq } = algorithmTexts("en").index;
    const links = [
      ...index.uses.flatMap(({ text }) => linksIn(text)),
      ...faqLinks(index.faq),
    ];
    expect(links).toEqual([
      ...uses.flatMap(({ text }) => linksIn(text)),
      ...faqLinks(faq),
    ]);
    for (const href of links) expect(isKnownHref(href), href).toBe(true);
  });
});
