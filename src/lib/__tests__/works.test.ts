import { describe, expect, it } from "vitest";
import { getAlgorithm } from "@/lib/algorithms";
import { decodeSettings, encodeSettings } from "@/lib/editor/share";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import { isPaletteId } from "@/lib/palettes";
import { getEffect } from "@/lib/effects";
import { WORK_GUIDES } from "@/lib/work-guides";
import {
  CARD_BOX,
  getWork,
  isAnimated,
  isTransparent,
  WORK_BOX,
  workCard,
  workDownload,
  workResult,
  workScale,
  workSettings,
  WORKS,
  type Work,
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

  it("files every work under an effect", () => {
    for (const { slug, effect } of WORKS) {
      expect(getEffect(effect), slug).toBeDefined();
    }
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

  it("knows a work that leaves the paper out", () => {
    const work = getWork("kickflip")!;
    expect(isTransparent(work)).toBe(false);
    const cut: Work = {
      ...work,
      patch: (base) => ({ ...work.patch(base), background: null }),
    };
    expect(isTransparent(cut)).toBe(true);
  });
});

describe("gallery copy", () => {
  it("has a guide for every work and no other", () => {
    expect(Object.keys(WORK_GUIDES).sort()).toEqual(
      WORKS.map((work) => work.slug).sort(),
    );
  });

  it("credits each picture, with a license for what others made", () => {
    for (const [slug, guide] of Object.entries(WORK_GUIDES)) {
      expect(guide.by, slug).not.toBe("");
      for (const { name, href } of guide.sources) {
        expect(name, slug).not.toBe("");
        expect(href, slug).toMatch(/^https:\/\//);
      }
      expect(guide.license !== undefined, slug).toBe(guide.sources.length > 0);
    }
  });

  it("comes from the collections the gallery names", () => {
    const hosts = new Set(
      Object.values(WORK_GUIDES).flatMap(({ sources }) =>
        sources.map(({ href }) => new URL(href).hostname),
      ),
    );
    expect([...hosts].sort()).toEqual([
      "commons.wikimedia.org",
      // The one drawn in code links to the code.
      "github.com",
      "images.nasa.gov",
      "polyhaven.com",
      "science.nasa.gov",
      "stocksnap.io",
      "www.metmuseum.org",
      "www.rawpixel.com",
    ]);
  });

  it("says what each shows, and how it was made", () => {
    for (const [slug, { shows, blurb }] of Object.entries(WORK_GUIDES)) {
      expect(shows, slug).toMatch(/^[A-Z0-9].*[^.]$/);
      expect(blurb.length, slug).toBeGreaterThan(40);
      expect(blurb.length, slug).toBeLessThanOrEqual(260);
    }
  });

  // The editor lists its three starters with it.
  it("states each recipe in short as the settings make it", () => {
    for (const work of WORKS) {
      const settings = workSettings(work);
      const { width, height } = workResult(work);
      const name = getAlgorithm(settings.algorithm)?.shortName ?? "";
      expect(work.short, work.slug).toContain(name);
      if (/\d+ × \d+/.test(work.short)) {
        expect(work.short.endsWith(`${width} × ${height}`), work.slug).toBe(
          true,
        );
      }
      if (isAnimated(work)) {
        expect(work.short).toContain(`${work.original.frames} frames`);
      }
    }
  });
});
