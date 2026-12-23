import { describe, expect, it } from "vitest";
import { ALGORITHMS } from "@/lib/algorithms";
import { algorithmIndex } from "@/lib/algorithm-index";
import {
  inCharacters,
  largeSpecimen,
  SPECIMEN_SIZE,
  SPECIMEN_WORK,
  specimenAlt,
  specimenSettings,
} from "@/lib/specimens";
import { getWork } from "@/lib/works";
import { isKnownHref } from "./known-href";

describe("the bust", () => {
  const { width, height } = getWork(SPECIMEN_WORK)!.original;

  it("is the gallery's whole original, scaled down", () => {
    expect(SPECIMEN_SIZE.width / SPECIMEN_SIZE.height).toBe(width / height);
    for (const { slug } of ALGORITHMS) {
      const large = largeSpecimen(slug);
      expect(specimenSettings(slug).scale! * width).toBeCloseTo(
        SPECIMEN_SIZE.width,
      );
      expect(specimenSettings(slug, large.width).scale! * width).toBeCloseTo(
        large.width,
      );
      // Characters take twice the pixels; every other look, its own.
      expect(large.width / SPECIMEN_SIZE.width).toBe(
        inCharacters(slug) ? 2 : 1,
      );
    }
  });

  it("is told by its algorithm, and the palette of those that need one", () => {
    expect(specimenAlt("atkinson", "en")).toMatch(
      /Atkinson in white on black$/,
    );
    expect(specimenAlt("knoll", "en")).toMatch(/Knoll in the .+ palette$/);
    expect(specimenAlt("atkinson", "pt-br")).toMatch(
      /Atkinson, em branco sobre preto$/,
    );
    expect(specimenAlt("knoll", "pt-br")).toMatch(/Knoll, na paleta .+$/);
  });
});

describe("the algorithm index", () => {
  const entries = algorithmIndex("en").flatMap((family) => family.entries);

  it("lists every algorithm once, with its place in the swatches", () => {
    expect(entries.map(({ slug }) => slug).sort()).toEqual(
      ALGORITHMS.map(({ slug }) => slug).sort(),
    );
    for (const { slug, swatch, tryHref } of entries) {
      expect(ALGORITHMS[swatch].slug).toBe(slug);
      expect(isKnownHref(tryHref), slug).toBe(true);
    }
  });

  it("says who made each and when, as far as it is known", () => {
    const origin = (slug: string) =>
      entries.find((entry) => entry.slug === slug)!.origin;
    expect(origin("floyd-steinberg")).toMatch(/ and .+, 1976$/);
    for (const { slug } of entries) expect(origin(slug)).not.toContain("&");
    const translated = algorithmIndex("pt-br").flatMap(
      ({ entries }) => entries,
    );
    for (const { slug, origin } of translated) {
      expect(origin, slug).not.toMatch(/&| and |0s\b|researchers/);
    }
  });
});
