/**
 * The gallery's works: scenes made for PixelSynth, photographs and pictures
 * from open collections, each with the editor's own recipe. What the editor
 * needs to open one lives here; the credits and copy of the gallery pages,
 * in work-guides.ts.
 *
 * The originals are inputs, in public/gallery/originals: JPEGs up to 1200
 * pixels a side, the animations as GIFs that aren't dithered. Every dithered
 * picture is generated, by scripts/generate-previews.mjs. A slug is the
 * work's title in kebab case and a public URL, /gallery/<slug>: never change
 * one.
 */

import type { EffectId } from "@/lib/effects";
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
} from "@/lib/editor/settings";
import {
  ascii,
  filters,
  ink,
  inks,
  mode,
  palette,
  screen,
  type Patch,
} from "@/lib/patches";

type Size = { width: number; height: number };

export type Work = {
  /** Its address, /gallery/<slug>, and the name of its files. */
  slug: string;
  title: string;
  /** The effect it shows, and the gallery files it under. */
  effect: EffectId;
  /** The recipe in a few words, under the title on cards. */
  short: string;
  /** The picture the recipe starts from, as the editor opens it. */
  original: Size & {
    /** A JPEG or an animated GIF. */
    format: "jpg" | "gif";
    /** Animated GIFs: how many frames, and milliseconds per frame. */
    frames?: number;
    delay?: number;
  };
  /** Pixels processed, like a look's: about this many, or the image's own. */
  resolution: Exclude<LookResolution, "auto">;
  /** What the work changes from the defaults, besides the processing scale. */
  patch: (base: EditorSettings) => Patch;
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
    slug: "kickflip",
    title: "Kickflip",
    effect: "halftone",
    short: "Halftone · red ink · 6 px",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "halftone",
      ...screen({ size: 6, angle: 45 }),
      ...ink("#D7261E", "#F7E9D7"),
      ...filters({ contrast: 0.3 }),
    }),
  },
  {
    slug: "liquid",
    title: "Liquid",
    effect: "halftone",
    short: "Halftone · lime on black · 7 px",
    original: jpg(960, 960),
    resolution: 600 * 600,
    patch: () => ({
      algorithm: "halftone",
      ...screen({ size: 7, angle: 30 }),
      ...ink("#C8FF2E", "#111111"),
      ...filters({ blackPoint: 8 }),
    }),
  },
  {
    slug: "boombox",
    title: "Boombox",
    effect: "halftone",
    short: "Halftone · blue on pink · 8 px",
    original: jpg(960, 960),
    resolution: 600 * 600,
    patch: () => ({
      algorithm: "halftone",
      ...screen({ size: 8, angle: 22.5 }),
      ...ink("#2B1FE0", "#FFB3D1"),
      ...filters({ contrast: 0.2, whitePoint: 190 }),
    }),
  },
  {
    slug: "free-flight",
    title: "Free flight",
    effect: "halftone",
    short: "Halftone · 2 inks · 9 px",
    original: jpg(595, 600),
    resolution: "full",
    patch: () => ({
      algorithm: "halftone",
      ...screen({ size: 9, angle: 45 }),
      ...ink("#16123F", "#FF5A1F"),
      ...filters({ contrast: 0.25 }),
    }),
  },
  {
    slug: "rearing-horse",
    title: "Rearing horse",
    effect: "halftone",
    short: "Halftone · diamond dots · 8 px",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "halftone",
      ...screen({ size: 8, angle: 45, shape: "diamond" }),
      ...ink("#141414", "#FFD23F"),
    }),
  },
  {
    slug: "street-rat",
    title: "Street rat",
    effect: "halftone",
    short: "Halftone · Newsprint · 6 px",
    original: jpg(1200, 900),
    resolution: 800 * 600,
    patch: (base) => {
      const newsprint = look("newsprint").patch(base);
      return {
        ...newsprint,
        ...filters({ ...newsprint.filters, whitePoint: 200 }),
      };
    },
  },
  {
    slug: "jellyfish",
    title: "Jellyfish",
    effect: "halftone",
    short: "RGB · Halftone · 6 px",
    original: jpg(960, 720),
    resolution: 800 * 600,
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 6 }),
      ...mode(base, "rgb"),
      ...filters({ contrast: 0.35, saturation: 1.25 }),
    }),
  },
  {
    slug: "night-swim",
    title: "Night swim",
    effect: "risograph",
    short: "Floyd–Steinberg · Riso pink & blue",
    original: jpg(1200, 800),
    resolution: 600 * 400,
    patch: (base) => ({
      algorithm: "floyd-steinberg",
      ...palette(base, "riso"),
    }),
  },
  {
    slug: "front-row",
    title: "Front row",
    effect: "risograph",
    short: "Bayer 4×4 · 4 inks",
    original: jpg(960, 640),
    resolution: 480 * 320,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...inks(base, ["#12062B", "#5B1FD1", "#FF5E8A", "#FFE9C9"]),
    }),
  },
  {
    slug: "gazanias",
    title: "Gazanias",
    effect: "risograph",
    short: "Atkinson · 4 inks",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: (base) => ({
      algorithm: "atkinson",
      ...inks(base, ["#0B1F1A", "#1F6B4A", "#FF7A3D", "#FFE3C2"], "color"),
    }),
  },
  {
    slug: "stairway",
    title: "Stairway",
    effect: "risograph",
    short: "Bayer 8×8 · 4 inks",
    original: jpg(960, 1200),
    resolution: 320 * 400,
    patch: (base) => ({
      algorithm: "bayer-8-8",
      ...inks(base, ["#1B1464", "#E4572E", "#FFC857", "#FFF6E0"]),
    }),
  },
  {
    slug: "long-distance",
    title: "Long distance",
    effect: "risograph",
    short: "Bayer 4×4 · 4 inks",
    original: jpg(960, 1200),
    resolution: 320 * 400,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...inks(base, ["#2A0E3F", "#8E2A6B", "#FF6B6B", "#FFE3C2"]),
    }),
  },
  {
    slug: "stately-saturn",
    title: "Stately Saturn",
    effect: "risograph",
    short: "Blue Noise · 5 inks",
    original: jpg(738, 1200),
    resolution: 369 * 600,
    patch: (base) => ({
      algorithm: "blue-noise",
      ...inks(base, ["#0D0B1E", "#7A1F5C", "#FF5C39", "#FFC857", "#FFF4DC"]),
    }),
  },
  {
    slug: "watermelon",
    title: "Watermelon",
    effect: "cmyk-halftone",
    short: "CMYK · Halftone · 3 px out of register",
    original: jpg(800, 1000),
    resolution: 480 * 600,
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 8 }),
      ...mode(base, "cmyk"),
      ...filters({ brightness: 1.1, contrast: 0.1, saturation: 1.6 }),
      misregister: 3,
    }),
  },
  {
    slug: "hot-air-balloon",
    title: "Hot-air balloon",
    effect: "cmyk-halftone",
    short: "CMYK · Halftone · 7 px",
    original: jpg(960, 960),
    resolution: 600 * 600,
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 7 }),
      ...mode(base, "cmyk"),
      ...filters({ brightness: 1.05, saturation: 1.2 }),
    }),
  },
  {
    slug: "toucan",
    title: "Toucan",
    effect: "cmyk-halftone",
    short: "CMYK · Halftone · 6 px",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 6 }),
      ...mode(base, "cmyk"),
      ...filters({ contrast: 0.1, saturation: 1.5, whitePoint: 205 }),
    }),
  },
  {
    slug: "v8",
    title: "V8",
    effect: "cmyk-halftone",
    short: "CMYK · Halftone · 7 px",
    original: jpg(1140, 855),
    resolution: 760 * 570,
    patch: (base) => ({
      algorithm: "halftone",
      ...screen({ size: 7 }),
      ...mode(base, "cmyk"),
      ...filters({ contrast: 0.1, saturation: 1.15 }),
    }),
  },
  {
    slug: "tiger",
    title: "Tiger",
    effect: "1-bit",
    short: "Atkinson · 1-bit",
    original: jpg(864, 1080),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "atkinson",
      ...filters({ brightness: 1.25, contrast: 0.2 }),
    }),
  },
  {
    slug: "parked",
    title: "Parked",
    effect: "1-bit",
    short: "Ostromoukhov · 1-bit",
    original: jpg(1200, 800),
    resolution: 720 * 480,
    patch: () => ({ algorithm: "ostromoukhov" }),
  },
  {
    slug: "ridges",
    title: "Ridges",
    effect: "1-bit",
    short: "Blue Noise · black on paper",
    original: jpg(960, 640),
    resolution: 720 * 480,
    patch: () => ({
      algorithm: "blue-noise",
      ...ink("#111111", "#F2EEE3"),
    }),
  },
  {
    slug: "endgame",
    title: "Endgame",
    effect: "1-bit",
    short: "Two-Row Sierra · red on black",
    original: jpg(960, 640),
    resolution: 600 * 400,
    patch: () => ({
      algorithm: "two-row-sierra",
      ...ink("#FF3B2F", "#0D0D0D"),
    }),
  },
  {
    slug: "blueprint",
    title: "Blueprint",
    effect: "1-bit",
    short: "Atkinson · white on blue",
    original: jpg(960, 1200),
    resolution: 320 * 400,
    patch: () => ({
      algorithm: "atkinson",
      ...ink("#F4F1E6", "#1B2FE0"),
      ...filters({ brightness: 1.1, contrast: 0.35 }),
    }),
  },
  {
    slug: "small-wave",
    title: "Small wave",
    effect: "1-bit",
    short: "Atkinson · black on white",
    original: jpg(960, 480),
    resolution: 800 * 400,
    patch: () => ({
      algorithm: "atkinson",
      ...ink("#000000", "#FFFFFF"),
      ...filters({ contrast: 0.2 }),
    }),
  },
  {
    slug: "nikola-tesla",
    title: "Nikola Tesla",
    effect: "1-bit",
    short: "Floyd–Steinberg · 1-bit",
    original: jpg(448, 600),
    resolution: "full",
    patch: () => ({ algorithm: "floyd-steinberg" }),
  },
  {
    slug: "ameyoko",
    title: "Ameyoko",
    effect: "pixel-art",
    short: "PICO-8 · Yliluoma · 320 × 400",
    original: jpg(768, 960),
    resolution: 320 * 400,
    patch: (base) => ({ algorithm: "yliluoma", ...palette(base, "pico8") }),
  },
  {
    slug: "mount-fuji",
    title: "Mount Fuji",
    effect: "pixel-art",
    short: "NES · Bayer 4×4 · 320 × 240",
    original: jpg(1200, 900),
    resolution: 320 * 240,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "nes"),
      ...filters({ brightness: 1.15, saturation: 1.6 }),
    }),
  },
  {
    slug: "house-cat",
    title: "House cat",
    effect: "pixel-art",
    short: "PICO-8 · Bayer 4×4 · 240 × 135",
    original: jpg(1200, 675),
    resolution: 240 * 135,
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "pico8") }),
  },
  {
    slug: "back-street",
    title: "Back street",
    effect: "pixel-art",
    short: "CGA · Bayer 4×4 · 320 × 400",
    original: jpg(768, 960),
    resolution: 320 * 400,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "cga-cyan-magenta"),
    }),
  },
  {
    slug: "dunes",
    title: "Dunes",
    effect: "pixel-art",
    short: "6 colors · Bayer 4×4 · 320 × 180",
    original: jpg(960, 540),
    resolution: 320 * 180,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...inks(
        base,
        ["#2B0F54", "#AB1F65", "#FF4F69", "#FF8142", "#FFDA45", "#FFF7F8"],
        "color",
      ),
    }),
  },
  {
    slug: "whiskers",
    title: "Whiskers",
    effect: "pixel-art",
    short: "Game Boy · Bayer 4×4 · 160 × 144",
    original: jpg(1120, 1008),
    resolution: gameBoy.resolution,
    patch: (base) => ({
      ...gameBoy.patch(base),
      ...filters({ brightness: 1.1, contrast: 0.2 }),
    }),
  },
  {
    slug: "galleon",
    title: "Galleon",
    effect: "pixel-art",
    short: "C64 · Bayer 4×4 · 320 × 240",
    original: jpg(1200, 900),
    resolution: 320 * 240,
    patch: (base) => ({ algorithm: "bayer-4-4", ...palette(base, "c64") }),
  },
  {
    slug: "meow",
    title: "Meow",
    effect: "ascii-art",
    short: "ASCII · its own words",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "ascii",
      ...ascii({ size: 1, set: "text", text: "MEOW MEOW PURR " }),
      ...ink("#FFB3D1", "#120A14"),
      ...filters({ contrast: 0.15, gamma: 1.3 }),
    }),
  },
  {
    slug: "water-lily",
    title: "Water lily",
    effect: "ascii-art",
    short: "ASCII · 5 colors",
    original: jpg(1170, 900),
    resolution: 780 * 600,
    patch: (base) => ({
      algorithm: "ascii",
      ...ascii({ size: 1, set: "detailed" }),
      ...inks(
        base,
        ["#0B0508", "#8E1D5E", "#FF5FA2", "#FFC2DC", "#FFD23F"],
        "color",
      ),
      ...filters({ contrast: 0.2, gamma: 1.25, blackPoint: 24 }),
    }),
  },
  {
    slug: "carousel",
    title: "Carousel",
    effect: "ascii-art",
    short: "Edge ASCII · white on black · 40 frames",
    original: gif(480, 480, 40, 70),
    resolution: "full",
    patch: () => ({
      algorithm: "edge-ascii",
      ...ascii({ size: 1, edges: 45 }),
      ...filters({ contrast: 0.2 }),
    }),
  },
  {
    slug: "lion",
    title: "Lion",
    effect: "engraving",
    short: "Line Screen · orange on black",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "line-screen",
      ...screen({ size: 4, angle: 0, displace: 2.4 }),
      ...ink("#FF5A1F", "#120A06"),
      ...filters({ blackPoint: 10 }),
    }),
  },
  {
    slug: "marble",
    title: "Marble",
    effect: "engraving",
    short: "Cross-Hatch · banknote green · 7 px",
    original: jpg(960, 1200),
    resolution: 480 * 600,
    patch: () => ({
      algorithm: "cross-hatch",
      ...screen({ size: 7, angle: 45 }),
      ...ink("#0B3B2E", "#BFE3C0"),
      ...filters({ contrast: 0.2 }),
    }),
  },
  {
    slug: "antinoos",
    title: "Antinoos",
    effect: "engraving",
    short: "Line Screen · pink on black",
    original: jpg(600, 600),
    resolution: "full",
    patch: () => ({
      algorithm: "line-screen",
      ...screen({ size: 5, angle: 0, displace: 0.5 }),
      ...ink("#FF4F8B", "#0B0B0F"),
      ...filters({ contrast: 0.35 }),
    }),
  },
  {
    slug: "seashell",
    title: "Seashell",
    effect: "engraving",
    short: "Cross-Hatch · navy on paper · 5 px",
    original: jpg(1200, 900),
    resolution: 800 * 600,
    patch: () => ({
      algorithm: "cross-hatch",
      ...screen({ size: 5, angle: 30 }),
      ...ink("#16213E", "#F2EEE3"),
      ...filters({ contrast: 0.3, whitePoint: 222 }),
    }),
  },
  {
    slug: "cafe-racer",
    title: "Cafe racer",
    effect: "engraving",
    short: "Line Screen · green on cream · 5 px",
    original: jpg(1024, 683),
    resolution: 750 * 500,
    patch: () => ({
      algorithm: "line-screen",
      ...screen({ size: 5, angle: 30 }),
      ...ink("#0E3B2E", "#FFF1D6"),
      ...filters({ contrast: 0.3 }),
    }),
  },
  {
    slug: "open-late",
    title: "Open late",
    effect: "engraving",
    short: "Line Screen · RGB · 5 px",
    original: jpg(1024, 768),
    resolution: 720 * 540,
    patch: (base) => ({
      algorithm: "line-screen",
      ...screen({ size: 5, angle: 0 }),
      ...mode(base, "rgb"),
      ...filters({ blackPoint: 10, saturation: 1.3 }),
    }),
  },
  {
    slug: "mercury",
    title: "Mercury",
    effect: "dithered-gif",
    short: "Bayer 4×4 · 4 colors · 48 frames",
    original: gif(320, 320, 48, 60),
    resolution: "full",
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...inks(base, ["#0A0A0A", "#3D3BFF", "#A9B4FF", "#FFFFFF"]),
    }),
  },
  {
    slug: "turntable",
    title: "Turntable",
    effect: "dithered-gif",
    short: "Line Screen · yellow on black · 40 frames",
    original: gif(400, 400, 40, 70),
    resolution: "full",
    patch: () => ({
      algorithm: "line-screen",
      ...screen({ size: 4, angle: 0, displace: 1.4 }),
      ...ink("#FFD23F", "#111111"),
      ...filters({ blackPoint: 10 }),
    }),
  },
  {
    slug: "horse-in-motion",
    title: "Horse in motion",
    effect: "dithered-gif",
    short: "Game Boy · Bayer 4×4 · 15 frames",
    original: gif(300, 200, 15, 100),
    ...gameBoy,
    resolution: "full",
  },
];

const bySlug = new Map(WORKS.map((work) => [work.slug, work]));

export function getWork(slug: string): Work | undefined {
  return bySlug.get(slug);
}

export function worksWith(effect: EffectId) {
  return WORKS.filter((work) => work.effect === effect);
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
/** The box of a card's picture. */
export const CARD_BOX = { width: 370, height: 288 } as const;

const fit = (size: Size, box: Size) =>
  Math.min(box.width / size.width, box.height / size.height);

/** How many times the work's page enlarges it: a whole scale, at least 1. */
export function workScale(work: Work) {
  return Math.max(1, Math.floor(fit(workResult(work), WORK_BOX)));
}

/**
 * A small picture of the work, for the editor's three starters, the README
 * and the thumbnail search engines read: the work itself (its first frame)
 * where it fits the card as it is, enlarged in whole pixels where it fits
 * several times over, or, larger than the card, its recipe rendered again at
 * the card's size. The generator makes the last two from `scale`, the
 * processing scale, and `enlarge`.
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
