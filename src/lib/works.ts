/**
 * The gallery's works: pictures from open collections, and one drawn in
 * code, each with the editor's own recipe. What the editor needs to open one
 * lives here; the credits and copy of the gallery pages, in work-guides.ts.
 *
 * The originals are inputs, in public/gallery/originals: each collection's
 * file fitted inside 800 × 600 (a few cropped first), the animations as GIFs
 * (256 colors, not dithered). Only the drawn one is generated, with every
 * dithered picture, by scripts/generate-previews.mjs. A slug is the work's
 * title in kebab case and a public URL, /gallery/<slug>: never change one.
 */

import { exportFileName } from "@/lib/editor/file-name";
import {
  PRESETS,
  presetBase,
  resolutionScale,
  type LookResolution,
} from "@/lib/editor/presets";
import {
  DEFAULT_SETTINGS,
  processedSize,
  resolveScale,
  type EditorSettings,
  type Filters,
  type ScreenSettings,
} from "@/lib/editor/settings";
import {
  defaultMatch,
  type PaletteId,
  type PaletteMatch,
} from "@/lib/palettes";

export const WORK_CATEGORIES = [
  { id: "album-covers", name: "Album covers", singular: "Album cover" },
  { id: "posters", name: "Posters", singular: "Poster" },
  { id: "pixel-art", name: "Pixel art", singular: "Pixel art" },
  { id: "game-assets", name: "Game assets", singular: "Game asset" },
  { id: "prints", name: "Prints", singular: "Print" },
  { id: "photography", name: "Photography", singular: "Photograph" },
  { id: "animations", name: "Animated GIFs", singular: "Animated GIF" },
] as const;

export type WorkCategory = (typeof WORK_CATEGORIES)[number];
export type WorkCategoryId = WorkCategory["id"];

type Size = { width: number; height: number };

export type Work = {
  /** Its address, /gallery/<slug>, and the name of its files. */
  slug: string;
  title: string;
  category: WorkCategoryId;
  /** The recipe in a few words, under the title on cards. */
  short: string;
  /** The picture the recipe starts from, as the editor opens it. */
  original: Size & {
    /** A JPEG, a PNG (the drawn one) or an animated GIF. */
    format: "jpg" | "png" | "gif";
    /** Animated GIFs: how many frames, and milliseconds per frame. */
    frames?: number;
    delay?: number;
  };
  /** Pixels processed, like a look's: about this many, or the image's own. */
  resolution: Exclude<LookResolution, "auto">;
  /** What the work changes from the defaults, besides the processing scale. */
  patch: (base: EditorSettings) => Partial<EditorSettings>;
};

/** One of the editor's curated looks, as the editor applies it. */
function look(id: string): Pick<Work, "resolution" | "patch"> {
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown look: ${id}`);
  // The originals are small already: a look that takes the size images open
  // at takes them whole.
  const { resolution, patch } = preset;
  return { resolution: resolution === "auto" ? "full" : resolution, patch };
}

const screen = (patch: Partial<ScreenSettings>) => ({
  screen: { ...DEFAULT_SETTINGS.screen, ...patch },
});

const palette = (
  base: EditorSettings,
  id: PaletteId,
  match: PaletteMatch = defaultMatch(id),
) => ({
  color: { ...base.color, mode: "palette" as const, palette: id, match },
});

const ink = (base: EditorSettings, color: string) => ({
  tones: {
    ...base.tones,
    highlights: { ...base.tones.highlights, color },
  },
});

const filters = (base: EditorSettings, patch: Partial<Filters>) => ({
  filters: { ...base.filters, ...patch },
});

const gameBoy = look("game-boy");

const jpg = (width: number, height: number) => ({
  format: "jpg" as const,
  width,
  height,
});

const gif = (width: number, height: number, frames: number, delay: number) => ({
  format: "gif" as const,
  width,
  height,
  frames,
  delay,
});

export const WORKS: readonly Work[] = [
  {
    slug: "free-flight",
    title: "Free flight",
    category: "album-covers",
    short: "Halftone · 2 inks · 9 px",
    original: jpg(595, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 9, angle: 45 }),
      background: "#FF5A1F",
      ...ink(base, "#16123F"),
      ...filters(base, { contrast: 0.25 }),
    }),
  },
  {
    slug: "antinoos",
    title: "Antinoos",
    category: "album-covers",
    short: "Line Screen · pink on black",
    original: jpg(600, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "line-screen",
      ...screen({ size: 5, angle: 0, displace: 0.5 }),
      background: "#0B0B0F",
      ...ink(base, "#FF4F8B"),
      ...filters(base, { contrast: 0.35 }),
    }),
  },
  {
    slug: "stately-saturn",
    title: "Stately Saturn",
    category: "album-covers",
    short: "Bayer 8×8 · 1-bit",
    original: jpg(369, 600),
    resolution: "full",
    patch: () => ({ algorithm: "bayer-8-8" }),
  },
  {
    slug: "the-great-wave",
    title: "The Great Wave",
    category: "posters",
    short: "CMYK · Halftone · 8 px",
    original: jpg(800, 538),
    resolution: "full",
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 8 }),
      color: { ...base.color, mode: "cmyk" },
    }),
  },
  {
    slug: "divan-japonais",
    title: "Divan Japonais",
    category: "posters",
    short: "Yliluoma · Riso pink & blue",
    original: jpg(454, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "yliluoma",
      ...palette(base, "riso", "color"),
    }),
  },
  {
    slug: "jane-avril",
    title: "Jane Avril",
    category: "posters",
    short: "CGA · Bayer 4×4 · 214 × 300",
    original: jpg(428, 600),
    resolution: 320 * 200,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "cga-cyan-magenta"),
    }),
  },
  {
    slug: "sunflowers",
    title: "Sunflowers",
    category: "posters",
    short: "Floyd–Steinberg · its own 8 colors",
    original: jpg(800, 565),
    resolution: "full",
    patch: (base) => ({
      algorithm: "floyd-steinberg",
      ...palette(base, "extracted"),
    }),
  },
  {
    slug: "wheat-field-with-cypresses",
    title: "Wheat Field with Cypresses",
    category: "pixel-art",
    short: "PICO-8 · Bayer 2×2 · 125 × 99",
    original: jpg(758, 600),
    ...look("pixel-art"),
  },
  {
    slug: "cat-at-the-window",
    title: "Cat at the window",
    category: "pixel-art",
    short: "NES · Bayer 4×4 · 91 × 135",
    original: jpg(404, 600),
    resolution: 12288,
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "nes") }),
  },
  {
    slug: "irises",
    title: "Irises",
    category: "pixel-art",
    short: "PICO-8 · Bayer 4×4 · 144 × 114",
    original: jpg(757, 600),
    resolution: 128 * 128,
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "pico8") }),
  },
  {
    slug: "overworld",
    title: "Overworld",
    category: "game-assets",
    short: "Game Boy · Bayer 4×4 · 160 × 144",
    original: { format: "png", width: 640, height: 576 },
    ...gameBoy,
  },
  {
    slug: "heart-of-the-andes",
    title: "Heart of the Andes",
    category: "game-assets",
    short: "C64 · Bayer 4×4 · 341 × 188",
    original: jpg(800, 441),
    resolution: 320 * 200,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "c64"),
      ...filters(base, { contrast: 0.15, saturation: 1.3 }),
    }),
  },
  {
    slug: "buzz-aldrin-on-the-moon",
    title: "Buzz Aldrin on the Moon",
    category: "game-assets",
    short: "Game Boy · Bayer 4×4 · 160 × 144",
    original: jpg(667, 600),
    resolution: gameBoy.resolution,
    patch: (base) => ({
      ...gameBoy.patch(base),
      ...filters(base, { blackPoint: 50, contrast: 0.25 }),
    }),
  },
  {
    slug: "frankfort-rose",
    title: "Frankfort Rose",
    category: "prints",
    short: "Stucki · 1 ink · transparent",
    original: jpg(460, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "stucki",
      background: null,
      ...ink(base, "#D7263D"),
      ...filters(base, { whitePoint: 236, contrast: 0.2 }),
    }),
  },
  {
    slug: "willow-bough",
    title: "Willow Bough",
    category: "prints",
    short: "Void-and-Cluster · Cyanotype",
    original: jpg(464, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "void-and-cluster",
      ...palette(base, "cyanotype"),
    }),
  },
  {
    slug: "oriental-poppies",
    title: "Oriental Poppies",
    category: "prints",
    short: "Floyd–Steinberg · Riso pink & blue",
    original: jpg(423, 600),
    resolution: "full",
    patch: (base) => ({
      algorithm: "floyd-steinberg",
      ...palette(base, "riso"),
    }),
  },
  {
    slug: "gathering-water-lilies",
    title: "Gathering Water-Lilies",
    category: "prints",
    short: "Void-and-Cluster · Cyanotype",
    original: jpg(800, 543),
    resolution: "full",
    patch: (base) => ({
      algorithm: "void-and-cluster",
      ...palette(base, "cyanotype"),
    }),
  },
  {
    slug: "earthrise",
    title: "Earthrise",
    category: "photography",
    short: "Atkinson · 1-bit · 483 × 362",
    original: jpg(800, 600),
    ...look("classic-mac"),
  },
  {
    slug: "rue-estienne",
    title: "Rue Estienne",
    category: "photography",
    short: "Halftone · Newsprint",
    original: jpg(475, 600),
    ...look("newsprint"),
  },
  {
    slug: "nikola-tesla",
    title: "Nikola Tesla",
    category: "photography",
    short: "Floyd–Steinberg · 1-bit",
    original: jpg(448, 600),
    resolution: "full",
    patch: () => ({ algorithm: "floyd-steinberg" }),
  },
  {
    slug: "the-tetons-and-the-snake-river",
    title: "The Tetons and the Snake River",
    category: "photography",
    short: "Void-and-Cluster · 1-bit",
    original: jpg(749, 600),
    resolution: "full",
    patch: () => ({ algorithm: "void-and-cluster" }),
  },
  {
    slug: "horse-in-motion",
    title: "Horse in motion",
    category: "animations",
    short: "Game Boy · Bayer 4×4 · 15 frames",
    original: gif(300, 200, 15, 100),
    ...gameBoy,
    resolution: "full",
  },
  {
    slug: "the-earth-in-a-day",
    title: "The Earth in a day",
    category: "animations",
    short: "NES · Bayer 4×4 · 11 frames",
    original: gif(200, 200, 11, 160),
    resolution: "full",
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "nes") }),
  },
  {
    slug: "a-couple-waltzing",
    title: "A Couple Waltzing",
    category: "animations",
    short: "Riso pink & blue · Bayer 4×4 · 13 frames",
    original: gif(220, 220, 13, 90),
    resolution: "full",
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "riso") }),
  },
];

const bySlug = new Map(WORKS.map((work) => [work.slug, work]));

export function getWork(slug: string): Work | undefined {
  return bySlug.get(slug);
}

export function getWorkCategory(id: WorkCategoryId): WorkCategory {
  const category = WORK_CATEGORIES.find((c) => c.id === id);
  if (!category) throw new Error(`Unknown category: ${id}`);
  return category;
}

export function worksIn(category: WorkCategoryId) {
  return WORKS.filter((work) => work.category === category);
}

export const isAnimated = (work: Work) => work.original.format === "gif";

/**
 * The original: its address and file name, as the editor opens it, and a
 * still of it (an animation's first frame, shown while paused).
 */
export function workOriginal(work: Work) {
  const name = `${work.slug}.${work.original.format}`;
  const src = `/gallery/originals/${name}`;
  return {
    ...work.original,
    src,
    still: isAnimated(work) ? `/gallery/${work.slug}-original.png` : src,
    name,
  };
}

/**
 * The settings the work was made with, from `current` (the defaults, keeping
 * the visitor's custom palette, as a look does), for an image of `size`.
 */
export function workSettings(
  work: Work,
  current: EditorSettings = DEFAULT_SETTINGS,
  size: Size = work.original,
): EditorSettings {
  const base = presetBase(current);
  return {
    ...base,
    ...work.patch(base),
    scale: resolutionScale(work.resolution, size),
  };
}

/**
 * The dithered work at its own resolution: a PNG, or for an animation a GIF
 * and its first frame (`still`, for cards and while paused).
 */
export function workResult(work: Work) {
  const { width, height } = processedSize(
    work.original,
    workSettings(work).scale,
  );
  return {
    src: `/gallery/${work.slug}.${isAnimated(work) ? "gif" : "png"}`,
    still: `/gallery/${work.slug}.png`,
    width,
    height,
  };
}

/** The box a work's page shows it in. */
export const WORK_BOX = { width: 800, height: 600 } as const;
/** The box of a card's picture in the gallery's grid. */
export const CARD_BOX = { width: 370, height: 288 } as const;

const fit = (size: Size, box: Size) =>
  Math.min(box.width / size.width, box.height / size.height);

/** How many times the work's page enlarges it: a whole scale, at least 1. */
export function workScale(work: Work) {
  return Math.max(1, Math.floor(fit(workResult(work), WORK_BOX)));
}

/**
 * A card's picture, always shown 1:1 (and the work's social image): the
 * work itself (its first frame) where it fits the card as it is, enlarged in
 * whole pixels where it fits several times over, or, larger than the card,
 * its recipe rendered again at the card's size. The generator makes the
 * last two from `scale`, the processing scale, and `enlarge`.
 */
export function workCard(work: Work) {
  const result = workResult(work);
  const settings = workSettings(work);
  const enlarge = Math.floor(fit(result, CARD_BOX));
  if (enlarge === 1) {
    return {
      src: result.still,
      width: result.width,
      height: result.height,
      enlarge,
      scale: settings.scale,
    };
  }
  const src = `/gallery/${work.slug}-card.png`;
  if (enlarge > 1) {
    return {
      src,
      width: result.width * enlarge,
      height: result.height * enlarge,
      enlarge,
      scale: settings.scale,
    };
  }
  const scale = Math.min(
    resolveScale(settings.scale, work.original),
    fit(work.original, CARD_BOX),
  );
  return { src, ...processedSize(work.original, scale), enlarge: 1, scale };
}

/** The work as its page offers it: the file the editor saves at 1×. */
export function workDownload(work: Work) {
  const extension = isAnimated(work) ? "gif" : "png";
  return {
    href: workResult(work).src,
    name: exportFileName(
      workOriginal(work).name,
      workSettings(work),
      1,
      extension,
    ),
    format: extension.toUpperCase(),
  };
}

/** Whether the recipe leaves the paper out: shown on a checkerboard. */
export function isTransparent(work: Work) {
  return workSettings(work).background === null;
}
