import { describe, expect, it } from "vitest";
import { getAlgorithm } from "@/lib/algorithms";
import { decodeSettings, encodeSettings } from "@/lib/editor/share";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import { isPaletteId } from "@/lib/palettes";
import { sourceCounts, spellNumber, WORK_GUIDES } from "@/lib/work-guides";
import {
  CARD_BOX,
  getWork,
  isAnimated,
  isTransparent,
  WORK_BOX,
  WORK_CATEGORIES,
  workCard,
  workDownload,
  workResult,
  workScale,
  workSettings,
  WORKS,
} from "@/lib/works";

const kebab = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

describe("gallery works", () => {
  it("names each work after its title, once", () => {
    const slugs = WORKS.map((work) => work.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const work of WORKS) {
      expect(work.slug).toBe(kebab(work.title));
      expect(getWork(work.slug)).toBe(work);
    }
  });

  it("fills every category, in the categories' order", () => {
    const order = WORK_CATEGORIES.map((category) => category.id);
    const seen = WORKS.map((work) => order.indexOf(work.category));
    expect(seen.every((index) => index >= 0)).toBe(true);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(new Set(seen).size).toBe(order.length);
  });

  it("makes each work with settings the editor knows and a link keeps", () => {
    for (const work of WORKS) {
      const settings = workSettings(work);
      expect(
        settings.algorithm === "none" || getAlgorithm(settings.algorithm),
        work.slug,
      ).toBeTruthy();
      expect(isPaletteId(settings.color.palette), work.slug).toBe(true);
      // Valid and within every limit: a share link carries them unchanged.
      const shared = decodeSettings(encodeSettings(settings));
      expect(shared?.settings, work.slug).toEqual(settings);
    }
  });

  it("starts from the defaults, the whole original and the visitor's custom palette", () => {
    const custom = ["#112233", "#445566"];
    const current = {
      ...DEFAULT_SETTINGS,
      algorithm: "atkinson" as const,
      color: { ...DEFAULT_SETTINGS.color, custom },
    };
    const tesla = getWork("nikola-tesla")!;
    expect(workSettings(tesla, current)).toEqual({
      ...DEFAULT_SETTINGS,
      algorithm: "floyd-steinberg",
      scale: 1,
      color: { ...DEFAULT_SETTINGS.color, custom },
    });
    // From a look that takes the size images open at, too.
    expect(workSettings(getWork("rue-estienne")!).scale).toBe(1);
  });

  it("gives an animation's frames and each work a size that fits its page", () => {
    for (const work of WORKS) {
      const result = workResult(work);
      const scale = workScale(work);
      expect(result.width * scale, work.slug).toBeLessThanOrEqual(
        Math.max(WORK_BOX.width, result.width),
      );
      expect(result.height * scale, work.slug).toBeLessThanOrEqual(
        Math.max(WORK_BOX.height, result.height),
      );
      if (isAnimated(work)) {
        expect(work.original.frames, work.slug).toBeGreaterThan(1);
        expect(work.original.delay, work.slug).toBeGreaterThan(0);
      }
      const card = workCard(work);
      expect(card.width, work.slug).toBeLessThanOrEqual(CARD_BOX.width);
      expect(card.height, work.slug).toBeLessThanOrEqual(CARD_BOX.height);
      // Enlarged only in whole pixels, and only the work itself.
      expect(Number.isInteger(card.enlarge), work.slug).toBe(true);
      if (card.enlarge > 1) {
        expect(card.width, work.slug).toBe(result.width * card.enlarge);
        expect(card.scale, work.slug).toBe(workSettings(work).scale);
      }
    }
  });

  it("names a download like the editor's own export at 1×", () => {
    expect(workDownload(getWork("the-great-wave")!)).toEqual({
      href: "/gallery/the-great-wave.png",
      name: "the-great-wave-halftone-cmyk.png",
      format: "PNG",
    });
    expect(workDownload(getWork("horse-in-motion")!)).toEqual({
      href: "/gallery/horse-in-motion.gif",
      name: "horse-in-motion-bayer-4-4-gameboy.gif",
      format: "GIF",
    });
  });

  it("knows which work leaves the paper out", () => {
    expect(WORKS.filter(isTransparent).map(({ slug }) => slug)).toEqual([
      "frankfort-rose",
    ]);
  });
});

describe("gallery copy", () => {
  it("counts every work under one of its sources", () => {
    const counts = sourceCounts();
    expect(Object.values(counts).reduce((a, b) => a + b)).toBe(WORKS.length);
    expect(counts.drawn).toBe(1);
  });

  it("spells counts in words", () => {
    expect([0, 1, 13, 20, 23, 99].map(spellNumber)).toEqual([
      "zero",
      "one",
      "thirteen",
      "twenty",
      "twenty-three",
      "ninety-nine",
    ]);
  });

  it("has a guide for every work and no other", () => {
    expect(Object.keys(WORK_GUIDES).sort()).toEqual(
      WORKS.map((work) => work.slug).sort(),
    );
  });

  it("credits a source with a link and a license", () => {
    for (const [slug, guide] of Object.entries(WORK_GUIDES)) {
      expect(guide.by, slug).not.toBe("");
      expect(guide.source.href, slug).toMatch(/^https:\/\//);
      expect(guide.blurb.length, slug).toBeGreaterThan(40);
    }
  });

  it("states each recipe as the work's settings make it", () => {
    for (const work of WORKS) {
      const settings = workSettings(work);
      const { width, height } = workResult(work);
      const size = `${width} × ${height}`;
      const spec = Object.fromEntries(
        WORK_GUIDES[work.slug].spec.map(({ label, value }) => [label, value]),
      );
      expect(Object.keys(spec), work.slug).toEqual([
        "Algorithm",
        "Color",
        "Resolution",
        ...(isAnimated(work) ? ["Frames"] : []),
        "Adjust",
      ]);
      const algorithm = getAlgorithm(settings.algorithm)!;
      expect(spec.Algorithm.startsWith(algorithm.shortName), work.slug).toBe(
        true,
      );
      expect(work.short, work.slug).toContain(algorithm.shortName);
      expect(spec.Resolution.startsWith(size), work.slug).toBe(true);
      if (/\d+ × \d+/.test(work.short)) {
        expect(work.short.endsWith(size), work.slug).toBe(true);
      }
      if (isAnimated(work)) {
        expect(spec.Frames.startsWith(`${work.original.frames},`)).toBe(true);
        expect(work.short).toContain(`${work.original.frames} frames`);
      }
      const adjusted =
        JSON.stringify(settings.filters) !==
        JSON.stringify(DEFAULT_SETTINGS.filters);
      expect(spec.Adjust !== "None", work.slug).toBe(adjusted);
    }
  });
});
