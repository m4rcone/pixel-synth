/**
 * The figures of the landing's chapter on print: each a part of a gallery
 * work through settings of its own, at the size it is shown.
 * scripts/generate-previews.mjs renders them into public/landing with the
 * editor's own pipeline and exporters (`--figures` for these alone); the
 * page writes each caption and editor link from the same recipe, so a
 * picture and what is said about it can't drift apart. Unit tests check the
 * works, the regions and the files.
 */

import { exportFileName, platesPrefix } from "@/lib/editor/file-name";
import { inkList } from "@/lib/editor/inks";
import { inkFileId } from "@/lib/editor/plates";
import type { PrintSize } from "@/lib/editor/print";
import {
  DEFAULT_SETTINGS,
  type EditorSettings,
  type ScreenSettings,
  type ScreenShape,
} from "@/lib/editor/settings";
import { encodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { defaultMatch, type PaletteId } from "@/lib/palettes";
import { getWork, workOriginal, workSettings } from "@/lib/works";

type Region = { left: number; top: number; width: number; height: number };

export type HomeFigure = {
  /** The picture, in public/landing. */
  src: string;
  /** The gallery work it shows a part of. */
  work: string;
  /** That part, in the pixels of the work's original. */
  region: Region;
  /** The size it is dithered at: the region, scaled down to it. */
  width: number;
  height: number;
  /** How many times the page enlarges it, in whole pixels. */
  enlarge?: number;
  /** What it changes from the defaults, besides the scale. */
  patch: (base: EditorSettings) => Partial<EditorSettings>;
};

const screen = (patch: Partial<ScreenSettings>) => ({
  screen: { ...DEFAULT_SETTINGS.screen, ...patch },
});

const palette = (base: EditorSettings, id: PaletteId) => ({
  color: {
    ...base.color,
    mode: "palette" as const,
    palette: id,
    match: defaultMatch(id),
  },
});

const cmyk = (base: EditorSettings) => ({
  color: { ...base.color, mode: "cmyk" as const },
});

function work(slug: string) {
  const found = getWork(slug);
  if (!found) throw new Error(`${slug} isn't in the gallery`);
  return found;
}

/** A gallery work's own recipe. */
const recipe = (slug: string): HomeFigure["patch"] => work(slug).patch;

/** The poster the chapter follows from screen to press, cropped to 3:2. */
const POSTER = "the-great-wave";
const POSTER_REGION: Region = { left: 0, top: 2, width: 800, height: 533 };

/**
 * The poster as the print size card shows it: CMYK through a halftone, like
 * its gallery look, small enough to sit at its own size under a ruler in a
 * card of any width from a tablet's up.
 */
export const POSTER_FIGURE: HomeFigure = {
  src: "/landing/print-poster.png",
  work: POSTER,
  region: POSTER_REGION,
  width: 384,
  height: 256,
  patch: (base) => ({
    algorithm: "halftone",
    ...screen({ size: 5 }),
    ...cmyk(base),
  }),
};

/**
 * The width the print size card gives the poster: half a millimeter a
 * pixel, the smallest mark the editor takes for safe on film or mesh.
 */
export const POSTER_PRINT: PrintSize = { width: 192, unit: "mm" };

/**
 * The poster's four plates, each in its ink on white, two by two in one
 * picture: smaller than the poster, so its screen is finer.
 */
export const PLATES_FIGURE: HomeFigure = {
  src: "/landing/print-plates.png",
  work: POSTER,
  region: POSTER_REGION,
  width: 240,
  height: 160,
  patch: (base) => ({
    algorithm: "halftone",
    ...screen({ size: 4 }),
    ...cmyk(base),
  }),
};

/** Plates across and down the picture. */
export const PLATES_SHEET = { columns: 2, rows: 2 } as const;

/**
 * A detail of the poster's sky in the work's own recipe, as the pixels a
 * PNG holds and as the SVG export of the same detail.
 */
export const DOTS_FIGURE: HomeFigure & { svg: string; enlarge: number } = {
  src: "/landing/print-dots.png",
  svg: "/landing/print-dots.svg",
  work: POSTER,
  region: { left: 590, top: 300, width: 96, height: 64 },
  width: 96,
  height: 64,
  enlarge: 5,
  patch: recipe(POSTER),
};

/** The Earth alone: the black of space knocked out, its edge thinned to dots. */
export const KNOCKOUT_FIGURE: HomeFigure & { enlarge: number } = {
  src: "/landing/print-knockout.png",
  work: "earthrise",
  region: { left: 277, top: 139, width: 240, height: 160 },
  width: 240,
  height: 160,
  enlarge: 2,
  patch: (base) => ({
    ...palette(base, "nes"),
    knockout: { enabled: true, color: "#000000", tolerance: 6, feather: 30 },
  }),
};

/**
 * Two inks and black through a halftone, each 3 px off its place: as wide
 * as a phone's column, like the dot shapes beside it.
 */
export const MISREGISTER_FIGURE: HomeFigure = {
  src: "/landing/print-misregister.png",
  work: "divan-japonais",
  region: { left: 8, top: 8, width: 438, height: 292 },
  width: 288,
  height: 192,
  patch: (base) => ({
    algorithm: "halftone",
    ...screen({ size: 5 }),
    ...palette(base, "riso"),
    misregister: 3,
  }),
};

/**
 * A square of wallpaper in the work's own recipe, mirrored into a tile:
 * whole 16 px patterns of its dither, so the page can repeat it as it is.
 */
export const TILE_FIGURE: HomeFigure = {
  src: "/landing/print-tile.png",
  work: "willow-bough",
  region: { left: 146, top: 226, width: 128, height: 128 },
  width: 128,
  height: 128,
  patch: (base) => ({ ...recipe("willow-bough")(base), tile: "mirror" }),
};

/**
 * Every dot shape over the same ramp, light at the top, side by side in
 * one picture, in the order the editor lists them: black ink on white, on a
 * screen left unturned so each shape stands as its name says (at the
 * default 45° a square dot is a diamond on the page).
 */
export const SHAPES_FIGURE = {
  src: "/landing/print-shapes.png",
  // Four cells across for each shape, thirteen down.
  width: 280,
  height: 182,
  /** The tones the ramp runs between, of 255. */
  ramp: { from: 240, to: 15 },
  screen: { size: 14, angle: 0 },
  ink: "#000000",
  paper: "#ffffff",
  shapes: [
    { id: "round", name: "Round" },
    { id: "ellipse", name: "Ellipse" },
    { id: "square", name: "Square" },
    { id: "diamond", name: "Diamond" },
    { id: "cross", name: "Cross" },
  ] satisfies readonly { id: ScreenShape; name: string }[],
} as const;

/** The figures cut from gallery works. */
export const HOME_FIGURES: readonly HomeFigure[] = [
  POSTER_FIGURE,
  PLATES_FIGURE,
  DOTS_FIGURE,
  KNOCKOUT_FIGURE,
  MISREGISTER_FIGURE,
  TILE_FIGURE,
];

/** The settings a figure is rendered with, over the part it shows. */
export function figureSettings(figure: HomeFigure): EditorSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...figure.patch(DEFAULT_SETTINGS),
    scale: figure.width / figure.region.width,
  };
}

/** The editor on a figure's whole work, with the figure's settings. */
export function figureLink(figure: HomeFigure) {
  return `/editor?work=${figure.work}&${SHARE_PARAM}=${encodeSettings(figureSettings(figure))}`;
}

/**
 * What a plates export of the poster's gallery look holds, as the export
 * names it at ×1: the ZIP, the composite and a plate per ink (a unit test
 * compares them with the export's own files).
 */
export function posterPlates() {
  const poster = work(POSTER);
  const settings = workSettings(poster);
  const zip = exportFileName(
    workOriginal(poster).name,
    settings,
    1,
    "zip",
    "plates",
  );
  const prefix = platesPrefix(zip);
  const { inks } = inkList(settings, null);
  const digits = String(inks.length).length;
  return {
    zip,
    composite: `${prefix}-composite.png`,
    plates: inks.map((ink, n) => ({
      name: ink.name,
      color: ink.color,
      file: `${prefix}-${String(n + 1).padStart(digits, "0")}-${inkFileId(ink)}.png`,
    })),
  };
}
