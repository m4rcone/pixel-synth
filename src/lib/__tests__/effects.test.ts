import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { effectTexts } from "@/i18n/pages";
import { isAlgorithmId } from "@/lib/algorithms";
import { effectHref, EFFECTS } from "@/lib/effects";
import { EFFECT_GUIDES, getEffectGuide } from "@/lib/effect-guides";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";
import { EFFECT_FIGURES } from "@/lib/figures";
import { isPaletteId } from "@/lib/palettes";
import { siteConfig } from "@/lib/site-config";
import { getWork, worksWith } from "@/lib/works";
import { faqLinks, isKnownHref } from "./known-href";

const PAGES = LOCALES.flatMap((locale) =>
  EFFECTS.map(({ id }) => ({ id, locale })),
);

describe.each(PAGES)("the page of $id ($locale)", ({ id, locale }) => {
  const guide = getEffectGuide(id, locale);

  // Search engines truncate longer snippets.
  it("fits the title and description in a search snippet", () => {
    expect(`${guide.title} | ${siteConfig.name}`.length).toBeLessThanOrEqual(
      60,
    );
    expect(guide.description.length).toBeLessThanOrEqual(160);
  });

  it("opens with a work of the effect, and has more of them", () => {
    expect(getWork(guide.cover.work)?.effect).toBe(id);
    expect(worksWith(id).length).toBeGreaterThanOrEqual(3);
  });

  it("has three looks to start from, or two GIFs to compare", () => {
    expect(guide.recipes).toHaveLength(id === "dithered-gif" ? 0 : 3);
    for (const { figure } of guide.recipes) {
      expect(EFFECT_FIGURES[figure], figure).toBeDefined();
    }
    expect(guide.steps.length).toBeGreaterThanOrEqual(3);
    expect(guide.files.length).toBeGreaterThanOrEqual(2);
  });

  it("points to algorithms, palettes and pages that exist", () => {
    expect(guide.algorithms.every(isAlgorithmId)).toBe(true);
    expect(guide.palettes.every(isPaletteId)).toBe(true);
    for (const href of faqLinks(guide.faq)) {
      expect(isKnownHref(href), href).toBe(true);
    }
  });

  it("says as much in every language, with the same links", () => {
    const english = getEffectGuide(id, "en");
    expect(guide.recipes.map(({ figure }) => figure)).toEqual(
      english.recipes.map(({ figure }) => figure),
    );
    expect(guide.files.map(({ save }) => save)).toEqual(
      english.files.map(({ save }) => save),
    );
    expect(guide.steps).toHaveLength(english.steps.length);
    expect(guide.faq).toHaveLength(english.faq.length);
    guide.faq.forEach((entry, index) => {
      expect(faqLinks([entry]).sort(), entry.question).toEqual(
        faqLinks([english.faq[index]]).sort(),
      );
    });
    // Nothing the other language would leave undefined.
    for (const { name, text } of guide.recipes)
      expect(name && text).toBeTruthy();
    for (const { use, text } of guide.files) expect(use && text).toBeTruthy();
  });

  it("mirrors its questions in the structured data", () => {
    const data = faqStructuredData(guide.faq);
    expect(data.mainEntity.map(({ name }) => name)).toEqual(
      guide.faq.map(({ question }) => question),
    );
    data.mainEntity.forEach((item, index) => {
      expect(item.acceptedAnswer.text).toBe(
        faqAnswerText(guide.faq[index].answer),
      );
    });
  });
});

describe("the effects", () => {
  it("have the title and description of their index in a snippet", () => {
    for (const locale of LOCALES) {
      const { title, description } = effectTexts(locale).index;
      expect(`${title} | ${siteConfig.name}`.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  it("have an address each, and a guide", () => {
    const hrefs = EFFECTS.map(({ id }) => effectHref(id));
    expect(new Set(hrefs).size).toBe(EFFECTS.length);
    for (const href of hrefs) expect(href).toMatch(/^\/effects\/[a-z0-9-]+$/);
    expect(Object.keys(EFFECT_GUIDES).sort()).toEqual(
      EFFECTS.map(({ id }) => id).sort(),
    );
  });

  it("show every figure made for them, once", () => {
    const shown = EFFECTS.flatMap(({ id }) =>
      getEffectGuide(id, "en").recipes.map(({ figure }) => figure),
    );
    expect([...shown].sort()).toEqual(Object.keys(EFFECT_FIGURES).sort());
  });
});
