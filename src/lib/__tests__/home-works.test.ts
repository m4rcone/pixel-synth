import { describe, expect, it } from "vitest";
import workPalettes from "@/data/work-palettes.json";
import { ALGORITHM_CATEGORIES, getAlgorithm } from "@/lib/algorithms";
import { PIXEL_ART_PRESET } from "@/lib/editor/pixel-art";
import {
  EXTRACTED_WORK,
  FAMILY_LEADS,
  FEATURED_PALETTES,
  GIF_WORKS,
  PIXEL_ART_WORK,
} from "@/lib/home-works";
import { getPalettePreset } from "@/lib/palettes";
import { INSTRUMENT_WORK } from "@/lib/samples";
import { getWork, isAnimated, workSettings } from "@/lib/works";

const work = (slug: string) => {
  const found = getWork(slug);
  if (!found) throw new Error(`${slug} isn't in the gallery`);
  return found;
};

describe("the landing's works", () => {
  it.each(ALGORITHM_CATEGORIES.map((family) => family.id))(
    "shows the %s family with its lead algorithm",
    (category) => {
      const lead = FAMILY_LEADS[category];
      expect(getAlgorithm(lead.algorithm)?.category).toBe(category);
      // Without a work of its own, the instrument's stands in: every
      // algorithm has a variant of it (assets.test.ts checks the files).
      if (lead.work === null) return;
      expect(workSettings(work(lead.work)).algorithm).toBe(lead.algorithm);
    },
  );

  it.each(FEATURED_PALETTES.map(({ palette, work }) => [palette, work]))(
    "shows %s with a work in it",
    (palette, slug) => {
      expect(getPalettePreset(palette)).toBeDefined();
      const { color } = workSettings(work(slug));
      expect(color.mode).toBe("palette");
      expect(color.palette).toBe(palette);
    },
  );

  it("shows a work's own colors for “Your colors”", () => {
    expect(workSettings(work(EXTRACTED_WORK)).color.palette).toBe("extracted");
    const colors = (workPalettes as Record<string, string[]>)[EXTRACTED_WORK];
    expect(colors).toHaveLength(
      workSettings(work(EXTRACTED_WORK)).color.extractCount,
    );
    for (const color of colors) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("shows the pixel art preset on a work in it", () => {
    const { algorithm, color } = workSettings(work(PIXEL_ART_WORK));
    expect(algorithm).toBe(PIXEL_ART_PRESET.algorithm);
    expect(color.palette).toBe(PIXEL_ART_PRESET.palette);
    expect(work(PIXEL_ART_WORK).resolution).toBe(PIXEL_ART_PRESET.targetPixels);
  });

  it("shows animated works in the GIF section", () => {
    for (const slug of GIF_WORKS)
      expect(isAnimated(work(slug)), slug).toBe(true);
  });

  it("tries every look in the instrument on a still work", () => {
    expect(isAnimated(work(INSTRUMENT_WORK))).toBe(false);
  });
});
