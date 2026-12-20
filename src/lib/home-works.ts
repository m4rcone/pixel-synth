import type { AlgorithmCategory, AlgorithmId } from "@/lib/algorithms";

/*
 * The gallery's works (src/lib/works.ts) on the landing, by the section
 * each one shows; a unit test checks them against their recipes. The
 * instrument's work is INSTRUMENT_WORK in src/lib/samples.ts.
 */

/**
 * Each family's best-known algorithm, and a work dithered with it; null
 * where the gallery has none yet, and the instrument's work through the
 * algorithm stands in.
 */
export const FAMILY_LEADS: Record<
  AlgorithmCategory,
  { algorithm: AlgorithmId; work: string | null }
> = {
  "error-diffusion": { algorithm: "floyd-steinberg", work: "nikola-tesla" },
  ordered: { algorithm: "bayer-8-8", work: "stately-saturn" },
  noise: {
    algorithm: "void-and-cluster",
    work: "the-tetons-and-the-snake-river",
  },
  screen: { algorithm: "halftone", work: "free-flight" },
  ascii: { algorithm: "ascii", work: null },
};

/** The best-known palettes, each with a work in it; the title names the first four. */
export const FEATURED_PALETTES = [
  { palette: "gameboy", work: "buzz-aldrin-on-the-moon" },
  { palette: "nes", work: "cat-at-the-window" },
  { palette: "pico8", work: "irises" },
  { palette: "cga-cyan-magenta", work: "jane-avril" },
  { palette: "c64", work: "heart-of-the-andes" },
  { palette: "riso", work: "oriental-poppies" },
  { palette: "cyanotype", work: "gathering-water-lilies" },
] as const;

/** A work in colors taken from itself, for “Your colors”. */
export const EXTRACTED_WORK = "sunflowers";

/** A work in the pixel art preset. */
export const PIXEL_ART_WORK = "wheat-field-with-cypresses";

/** Animated GIFs; the first one leads. */
export const GIF_WORKS = [
  "horse-in-motion",
  "the-earth-in-a-day",
  "a-couple-waltzing",
] as const;
