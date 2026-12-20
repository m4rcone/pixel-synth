/**
 * Generated sample assets (see scripts/generate-previews.mjs). The sample is
 * a procedural synthwave sunset in the site's colors: a long sky gradient,
 * lit clouds, a striped yellow sun, mountains and a blue-white grid over a
 * glossy floor, lit in HDR so it spans black to white
 * (scripts/sample-scene.mjs). Used by the editor's `?sample=` links and
 * the palette pages.
 */

import { ALGORITHMS, type AlgorithmId } from "@/lib/algorithms";
import { pixelArtScale } from "@/lib/editor/pixel-art";
import { PALETTE_PRESETS } from "@/lib/palettes";

export const SAMPLE_IMAGE = {
  src: "/samples/synthwave-sunset.png",
  name: "synthwave-sunset.png",
  width: 1800,
  height: 1200,
} as const;

/**
 * Animated sample: the same scene with the grid rolling toward the camera,
 * the sun's stripes moving down, drifting clouds and a rippling reflection,
 * over one seamless loop. 256 colors, not dithered.
 */
export const ANIMATED_SAMPLE = {
  src: "/samples/synthwave-sunset.gif",
  name: "synthwave-sunset.gif",
  width: 360,
  height: 240,
  frames: 36,
  /** Milliseconds per frame. */
  delay: 80,
} as const;

/**
 * The editor's Looks strip: the sample in each curated look
 * (src/lib/editor/presets.ts), 144 px wide, shown at half that. The pixel
 * art look keeps its own pixel count, so it comes out a little smaller.
 */
export const LOOK_THUMB_SIZE = { width: 144, height: 96 } as const;

export function lookThumbnail(id: string) {
  return `/looks/${id}.png`;
}

/** Palette previews: the sample rendered at 480×320. */
export const PALETTE_PREVIEW_SIZE = { width: 480, height: 320 } as const;

/** Where a crop of a palette preview centers: the sun on the horizon. */
export const PALETTE_PREVIEW_FOCUS = { x: 0.5, y: 0.45 } as const;

export function palettePreview(id: string) {
  return `/palettes/${id}.png`;
}

const pixelArtSampleScale = pixelArtScale(
  SAMPLE_IMAGE.width,
  SAMPLE_IMAGE.height,
);

/** Pixel art preset applied to the sample (native size, shown enlarged). */
export const PIXEL_ART_PREVIEW = {
  src: "/palettes/pixel-art.png",
  scale: pixelArtSampleScale,
  width: Math.max(1, Math.round(SAMPLE_IMAGE.width * pixelArtSampleScale)),
  height: Math.max(1, Math.round(SAMPLE_IMAGE.height * pixelArtSampleScale)),
} as const;

/** Preview settings shared by the generator and the page copy. */
export const PALETTE_PREVIEW_ALGORITHM = "floyd-steinberg" as const;
export const EXTRACTED_PREVIEW_COLORS = 8;

/**
 * Every algorithm × palette pair of a picture, at VARIANT_SIZE: every
 * algorithm and every preset palette plus 1-bit (the editor's default
 * black-and-white mode, not a palette), in catalog order. The first of each
 * list is what the landing's instrument opens on. 480 px is where every
 * algorithm reads well (halftone screens need it to form dots), shown 1:1 so
 * no scaling beats against ordered patterns.
 */
export const VARIANT_ALGORITHMS: readonly AlgorithmId[] = ALGORITHMS.map(
  (algorithm) => algorithm.slug,
);
export const VARIANT_PALETTES: readonly string[] = [
  "1-bit",
  ...PALETTE_PRESETS.map((palette) => palette.id),
];
export const VARIANT_SIZE = { width: 480, height: 320 } as const;

/** Fills a variant path pattern's `{algorithm}` and `{palette}`. */
export function variantSrc(
  pattern: string,
  algorithm: string,
  palette: string,
) {
  return pattern
    .replace("{algorithm}", algorithm)
    .replace("{palette}", palette);
}

/**
 * The sample through every pair, for the palette pages' examples, and the
 * sample undithered at twice that size for their "before" side.
 */
export const SAMPLE_VARIANT_PATTERN =
  "/landing/synthwave-sunset-{algorithm}-{palette}.png";

export function sampleVariant(algorithm: string, palette: string) {
  return variantSrc(SAMPLE_VARIANT_PATTERN, algorithm, palette);
}

export const SAMPLE_ORIGINAL = {
  src: "/landing/synthwave-sunset-original.png",
  width: 960,
  height: 640,
} as const;

/**
 * The landing's instrument: a gallery work (src/lib/works.ts) cropped to
 * 3:2 around its middle, through every pair, and the crop undithered at
 * 1.5× that size for the "before" side.
 */
export const INSTRUMENT_WORK = "irises";

export const INSTRUMENT_VARIANT_PATTERN =
  "/landing/irises-{algorithm}-{palette}.png";

export function instrumentVariant(algorithm: string, palette: string) {
  return variantSrc(INSTRUMENT_VARIANT_PATTERN, algorithm, palette);
}

export const INSTRUMENT_ORIGINAL = {
  src: "/landing/irises-original.jpg",
  width: 720,
  height: 480,
} as const;

/**
 * The instrument's work in the color modes that take no palette, through
 * the instrument's first algorithm: with its 1-bit and palette variants,
 * the same picture in each of the editor's four color modes.
 */
export const PROCESS_MODES = ["cmyk", "rgb"] as const;

export function instrumentProcess(mode: (typeof PROCESS_MODES)[number]) {
  return variantSrc(INSTRUMENT_VARIANT_PATTERN, VARIANT_ALGORITHMS[0], mode);
}

/**
 * The landing's hero: a photo across the page (an input, not generated),
 * the Grand Canal in Venice, a photochrom print by the Detroit Publishing
 * Co., about 1890–1900 (Library of Congress, public domain). One slice of it
 * is shown as it is, the others through five of the editor's curated looks
 * (src/lib/editor/presets.ts), each processed from the photo at HERO_SIZE,
 * times its `scale`.
 */
export const HERO_PHOTO = {
  src: "/hero/grand-canal.jpg",
  width: 960,
  height: 640,
} as const;

export const HERO_SIZE = { width: 480, height: 320 } as const;

export const HERO_LOOKS = [
  { id: "game-boy", scale: 0.5 },
  { id: "classic-mac", scale: 1 },
  { id: "scanlines", scale: 1 },
  { id: "newsprint", scale: 1 },
  { id: "cmyk-print", scale: 1 },
] as const;

export type HeroLookId = (typeof HERO_LOOKS)[number]["id"];

export function heroLook(id: HeroLookId) {
  return `/landing/grand-canal-${id}.png`;
}

/**
 * The 404 page's static: a dim gray field crossed by a brighter rolling bar,
 * through the Random dither, 1-bit. Shown at whole scales (4× on desktop).
 */
export const NO_SIGNAL = {
  src: "/no-signal.png",
  width: 160,
  height: 100,
} as const;
