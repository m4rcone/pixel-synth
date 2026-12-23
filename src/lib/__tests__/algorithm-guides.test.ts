import { describe, expect, it } from "vitest";
import { ALGORITHM_GUIDES, guideTitle } from "@/lib/algorithm-guides";
import { ALGORITHMS } from "@/lib/algorithms";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";
import { siteConfig } from "@/lib/site-config";
import { faqLinks, isKnownHref, linksIn } from "./known-href";

describe.each(ALGORITHMS)("$slug guide", (algorithm) => {
  const guide = ALGORITHM_GUIDES[algorithm.slug];

  // Search engines truncate longer snippets.
  it("fits the title and description in a search snippet", () => {
    expect(
      `${guideTitle(algorithm)} | ${siteConfig.name}`.length,
    ).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeLessThanOrEqual(160);
  });

  it("compares itself with three other algorithms", () => {
    const slugs = guide.compare.map(({ slug }) => slug);
    expect(slugs[0]).toBe(algorithm.slug);
    expect(new Set(slugs).size).toBe(4);
  });

  it("links only to pages that exist", () => {
    const hrefs = [
      ...Object.values(guide.use).flatMap(linksIn),
      ...faqLinks(guide.faq),
    ];
    for (const href of hrefs) expect(isKnownHref(href), href).toBe(true);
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
});
