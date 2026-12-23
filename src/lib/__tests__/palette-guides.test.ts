import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { paletteTexts, panelTexts } from "@/i18n/pages";
import { isAlgorithmId } from "@/lib/algorithms";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";
import type { PresetId } from "@/lib/figures";
import {
  getPaletteGuide,
  gplFile,
  guidePresets,
  hexCodes,
  hexFile,
  PALETTE_GUIDES,
  paletteGroupId,
  paletteHref,
  type PaletteGuide,
} from "@/lib/palette-guides";
import { parsePalette } from "@/lib/palette-import";
import { paletteDescription } from "@/lib/palette-descriptions";
import { getPalettePreset, PALETTE_PRESETS } from "@/lib/palettes";
import { siteConfig } from "@/lib/site-config";
import { faqLinks, isKnownHref, linksIn } from "./known-href";

const PAGES = LOCALES.flatMap((locale) =>
  PALETTE_GUIDES.map(({ slug }) => ({ slug, locale })),
);

const paragraphs = (guide: PaletteGuide) =>
  guide.sections.map((section) => section.paragraphs);

describe.each(PAGES)("the $slug palette's guide ($locale)", (page) => {
  const { slug, locale } = page;
  const guide = getPaletteGuide(slug, locale)!;
  const english = getPaletteGuide(slug, "en")!;
  const t = paletteTexts(locale);

  // Search engines truncate longer snippets.
  it("fits the title and description in a search snippet", () => {
    expect(
      `${t.title(guide.name)} | ${siteConfig.name}`.length,
    ).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeLessThanOrEqual(160);
  });

  it("names every color of the presets it shows", () => {
    guide.palettes.forEach(({ id, names, heading }, index) => {
      const preset = getPalettePreset(id);
      expect(preset).toBeDefined();
      if (names) expect(names).toHaveLength(preset!.colors.length);
      // As in English: which ones have names, and their notes, "(shade 3)".
      const there = english.palettes[index];
      expect(names?.map((name) => name.includes("("))).toEqual(
        there.names?.map((name) => name.includes("(")),
      );
      expect(!heading).toBe(!there.heading);
    });
  });

  it("points to algorithms and palette pages that exist", () => {
    expect(guide.examples.every(isAlgorithmId)).toBe(true);
    for (const other of guide.related) {
      expect(other).not.toBe(slug);
      expect(getPaletteGuide(other, locale)).toBeDefined();
    }
    const hrefs = [
      ...paragraphs(guide).flat().flatMap(linksIn),
      ...guide.steps.flatMap(linksIn),
      ...faqLinks(guide.faq),
    ];
    for (const href of hrefs) expect(isKnownHref(href), href).toBe(true);
  });

  it("says as much in every language, with the same links", () => {
    expect(guide.facts.year).toBe(english.facts.year);
    expect(guide.facts.hardware).toBeTruthy();
    const links = (parts: PaletteGuide["steps"]) =>
      parts.map((part) => linksIn(part).sort());
    expect(paragraphs(guide).map(links)).toEqual(
      paragraphs(english).map(links),
    );
    expect(links(guide.steps)).toEqual(links(english.steps));
    expect(links(guide.faq.map(({ answer }) => answer))).toEqual(
      links(english.faq.map(({ answer }) => answer)),
    );
  });

  it("offers files and copies the editor's importer reads back exactly", () => {
    for (const { preset, names } of guidePresets(guide)) {
      const name = panelTexts(locale).palettes[preset.id as PresetId];
      const gpl = gplFile(preset, { name, names, color: t.codes.color });
      expect(gpl).toContain(`\nName: ${name}\n`);
      expect(gpl).toContain(`\t${names?.[0] ?? t.codes.color(0)}\n`);
      for (const file of [hexFile(preset), gpl, hexCodes(preset)]) {
        const parsed = parsePalette(file);
        expect(parsed.ok && parsed.colors).toEqual([...new Set(preset.colors)]);
      }
    }
  });

  it("mirrors the visible FAQ in its structured data", () => {
    const data = faqStructuredData(guide.faq);
    data.mainEntity.forEach((item, index) => {
      expect(item.name).toBe(guide.faq[index].question);
      expect(item.acceptedAnswer.text).toBe(
        faqAnswerText(guide.faq[index].answer),
      );
    });
  });
});

describe.each(LOCALES)("the palettes' index (%s)", (locale) => {
  const { index } = paletteTexts(locale);

  it("fits the title and description in a search snippet", () => {
    expect(`${index.title} | ${siteConfig.name}`.length).toBeLessThanOrEqual(
      60,
    );
    expect(index.description.length).toBeLessThanOrEqual(160);
  });

  it("links to the same pages in every language, all there", () => {
    const links = faqLinks(index.faq);
    expect(links).toEqual(faqLinks(paletteTexts("en").index.faq));
    for (const href of links) expect(isKnownHref(href), href).toBe(true);
  });

  it("gives the hex codes of every preset, on its page or on its card", () => {
    for (const { id, colors } of PALETTE_PRESETS) {
      if (!paletteHref(id).includes("#")) continue;
      for (const color of colors) {
        expect(paletteDescription(id as PresetId, locale)).toContain(
          color.toUpperCase(),
        );
      }
    }
  });
});

describe("palette guide links", () => {
  it("gives each preset at most one guide", () => {
    const ids = PALETTE_GUIDES.flatMap((g) => g.palettes.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links presets to their guide, others to their card", () => {
    expect(paletteHref("gameboy")).toBe("/palettes/game-boy");
    expect(paletteHref("gameboy-pocket")).toBe("/palettes/game-boy");
    expect(paletteHref("grayscale-4")).toBe("/palettes#palette-grayscale-4");
  });

  // #group-<id>, public.
  it("keeps the anchors of the sections of /palettes", () => {
    expect(paletteGroupId("Consoles & computers")).toBe("consoles-computers");
    expect(paletteGroupId("Print & photo")).toBe("print-photo");
    expect(paletteGroupId("Dynamic")).toBe("dynamic");
  });
});
