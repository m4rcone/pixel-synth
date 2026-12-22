import { describe, expect, it } from "vitest";
import { isAlgorithmId } from "@/lib/algorithms";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";
import {
  getPaletteGuide,
  gplFile,
  guideForPalette,
  hexCodes,
  hexFile,
  PALETTE_GUIDES,
  paletteGroupHref,
  paletteGuideTitle,
  paletteHref,
} from "@/lib/palette-guides";
import { parsePalette } from "@/lib/palette-import";
import { paletteDescription } from "@/lib/palette-descriptions";
import { getPalettePreset, PALETTE_PRESETS } from "@/lib/palettes";
import { siteConfig } from "@/lib/site";
import { faqLinks, isKnownHref, linksIn } from "./known-href";

describe.each(PALETTE_GUIDES)("$slug palette guide", (guide) => {
  // Search engines truncate longer snippets.
  it("fits the title and description in a search snippet", () => {
    expect(
      `${paletteGuideTitle(guide)} | ${siteConfig.name}`.length,
    ).toBeLessThanOrEqual(60);
    expect(guide.description.length).toBeLessThanOrEqual(160);
  });

  it("names every color of the presets it shows", () => {
    for (const { id, names } of guide.palettes) {
      const preset = getPalettePreset(id);
      expect(preset).toBeDefined();
      if (names) expect(names).toHaveLength(preset!.colors.length);
    }
  });

  it("points to algorithms and palette pages that exist", () => {
    expect(guide.examples.every(isAlgorithmId)).toBe(true);
    for (const slug of guide.related) {
      expect(slug).not.toBe(guide.slug);
      expect(getPaletteGuide(slug)).toBeDefined();
    }
    const hrefs = [
      ...guide.sections.flatMap((s) => s.paragraphs.flatMap(linksIn)),
      ...guide.steps.flatMap(linksIn),
      ...faqLinks(guide.faq),
    ];
    for (const href of hrefs) expect(isKnownHref(href), href).toBe(true);
  });

  it("offers files and copies the editor's importer reads back exactly", () => {
    for (const { id, names } of guide.palettes) {
      const preset = getPalettePreset(id)!;
      for (const file of [
        hexFile(preset),
        gplFile(preset, names),
        hexCodes(preset),
      ]) {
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

describe("palette guide links", () => {
  it("gives each preset at most one guide", () => {
    const ids = PALETTE_GUIDES.flatMap((g) => g.palettes.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links presets to their guide, others to their card", () => {
    expect(guideForPalette("gameboy-pocket")?.slug).toBe("game-boy");
    expect(paletteHref("gameboy")).toBe("/palettes/game-boy");
    expect(paletteHref("grayscale-4")).toBe("/palettes#palette-grayscale-4");
  });

  it("gives the hex codes of every preset, on its page or on its card", () => {
    for (const { id, colors } of PALETTE_PRESETS) {
      if (guideForPalette(id)) continue;
      for (const color of colors) {
        expect(paletteDescription(id)).toContain(color.toUpperCase());
      }
    }
  });

  it("links groups to their section of /palettes", () => {
    expect(paletteGroupHref("Consoles & computers")).toBe(
      "/palettes#group-consoles-computers",
    );
    expect(paletteGroupHref("Print & photo")).toBe(
      "/palettes#group-print-photo",
    );
    expect(paletteGroupHref("Dynamic")).toBe("/palettes#group-dynamic");
  });
});
