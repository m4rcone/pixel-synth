/**
 * The pictures the site's pages show besides the gallery: each a part of a
 * gallery work's original through settings of its own, at the size it is
 * dithered at. scripts/generate-previews.mjs renders them with the editor's
 * own pipeline and exporters (`--figures` for these alone), and the pages
 * write captions and editor links from the same settings, so a picture and
 * what is said about it can't drift apart. Unit tests check the works, the
 * regions and the files.
 */

import type { Focus } from "@/components/crisp-picture";
import type { AlgorithmId } from "@/lib/algorithms";
import { exportFileName, platesPrefix } from "@/lib/editor/file-name";
import { inkList } from "@/lib/editor/inks";
import { inkFileId } from "@/lib/editor/plates";
import { PRESETS } from "@/lib/editor/presets";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { encodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import {
  ascii,
  extracted,
  filters,
  ink,
  inks,
  mode,
  palette,
  screen,
  type Patch,
} from "@/lib/patches";
import type { PaletteId } from "@/lib/palettes";
import { getWork, workOriginal, type Work } from "@/lib/works";

/** The editor's own palettes, without the ones made for an image. */
export type PresetId = Exclude<PaletteId, "extracted" | "custom">;

type Region = { left: number; top: number; width: number; height: number };

export type Figure = {
  /** The picture, in public. */
  src: string;
  /** The gallery work it shows a part of. */
  work: string;
  /** That part, in the pixels of the work's original. */
  region: Region;
  /** The size it is dithered at: the region, scaled down to it. */
  width: number;
  height: number;
  /** What it changes from the defaults, besides the scale. */
  patch: (base: EditorSettings) => Patch;
  /** The part an upright crop of it keeps. */
  focus?: Focus;
};

/** A curated look of the editor's, by its own recipe. */
function look(id: string): Figure["patch"] {
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown look: ${id}`);
  return preset.patch;
}

const region = (
  left: number,
  top: number,
  width: number,
  height: number,
): Region => ({ left, top, width, height });

/** An upright picture, 4:5, for the effects' recipes. */
const upright = (
  id: string,
  work: string,
  part: Region,
  width: number,
  patch: Figure["patch"],
): Figure => ({
  src: `/figures/${id}.png`,
  work,
  region: part,
  width,
  height: width * 1.25,
  patch,
});

/** The recipes the effects' pages show, by the name of their file. */
export const EFFECT_FIGURES = {
  "halftone-newsprint": upright(
    "halftone-newsprint",
    "cafe-racer",
    region(230, 20, 512, 640),
    400,
    look("newsprint"),
  ),
  "halftone-big-dots": upright(
    "halftone-big-dots",
    "marble",
    region(0, 0, 960, 1200),
    400,
    () => ({
      algorithm: "halftone",
      ...screen({ size: 11, angle: 15 }),
      ...ink("#2B2BFF", "#FFC2D9"),
      ...filters({ contrast: 0.1 }),
    }),
  ),
  "halftone-crosses": upright(
    "halftone-crosses",
    "endgame",
    region(224, 0, 512, 640),
    400,
    () => ({
      algorithm: "halftone",
      ...screen({ size: 10, angle: 0, shape: "cross" }),
      ...ink("#0F3D2E", "#F4E9CD"),
    }),
  ),
  "risograph-misregistered": upright(
    "risograph-misregistered",
    "marble",
    region(0, 0, 960, 1200),
    400,
    (base) => ({
      algorithm: "floyd-steinberg",
      ...palette(base, "riso"),
      misregister: 3,
    }),
  ),
  "risograph-screen": upright(
    "risograph-screen",
    "front-row",
    region(224, 0, 512, 640),
    400,
    (base) => ({
      algorithm: "halftone",
      ...screen({ size: 5, angle: 45 }),
      ...inks(base, ["#1B1B3A", "#FF4F5E", "#FFB400", "#FFF1D6"]),
    }),
  ),
  "risograph-two-inks": upright(
    "risograph-two-inks",
    "endgame",
    region(224, 0, 512, 640),
    400,
    (base) => ({
      algorithm: "atkinson",
      ...inks(base, ["#00664F", "#FF6F91", "#FFF3E2"]),
    }),
  ),
  "cmyk-rosettes": upright(
    "cmyk-rosettes",
    "watermelon",
    region(64, 140, 608, 760),
    400,
    (base) => ({
      algorithm: "halftone",
      ...screen({ size: 14 }),
      ...mode(base, "cmyk"),
      ...filters({ brightness: 1.1, contrast: 0.1, saturation: 1.6 }),
    }),
  ),
  "cmyk-misregistered": upright(
    "cmyk-misregistered",
    "v8",
    region(0, 0, 684, 855),
    400,
    (base) => ({
      algorithm: "halftone",
      ...screen({ size: 6 }),
      ...mode(base, "cmyk"),
      misregister: 4,
    }),
  ),
  "cmyk-lines": upright(
    "cmyk-lines",
    "toucan",
    region(0, 0, 960, 1200),
    400,
    (base) => ({
      algorithm: "line-screen",
      ...screen({ size: 5 }),
      ...mode(base, "cmyk"),
      ...filters({ saturation: 1.5, whitePoint: 205 }),
    }),
  ),
  "1-bit-classic-mac": upright(
    "1-bit-classic-mac",
    "whiskers",
    region(144, 0, 804, 1005),
    400,
    () => ({ algorithm: "atkinson" }),
  ),
  "1-bit-stencil": upright(
    "1-bit-stencil",
    "marble",
    region(0, 0, 960, 1200),
    400,
    () => ({
      algorithm: "none",
      threshold: 96,
      ...ink("#111111", "#E8E4DA"),
    }),
  ),
  "1-bit-bayer": upright(
    "1-bit-bayer",
    "long-distance",
    region(0, 0, 960, 1200),
    200,
    () => ({
      algorithm: "bayer-8-8",
      ...ink("#FFD36B", "#1A1036"),
      ...filters({ contrast: 0.2 }),
    }),
  ),
  "pixel-art-game-boy": upright(
    "pixel-art-game-boy",
    "parked",
    region(420, 0, 640, 800),
    160,
    look("game-boy"),
  ),
  "pixel-art-pico-8": upright(
    "pixel-art-pico-8",
    "gazanias",
    region(40, 230, 320, 400),
    100,
    (base) => ({ algorithm: "bayer-4-4", ...palette(base, "pico8") }),
  ),
  "pixel-art-own-colors": upright(
    "pixel-art-own-colors",
    "ameyoko",
    region(0, 0, 768, 960),
    200,
    (base) => ({ algorithm: "none", ...extracted(base, 8) }),
  ),
  "ascii-words": upright(
    "ascii-words",
    "front-row",
    region(224, 0, 512, 640),
    480,
    () => ({
      algorithm: "ascii",
      ...ascii({ size: 1, set: "text", text: "ENCORE " }),
      ...ink("#FFE45C", "#1B0A2A"),
      ...filters({ contrast: 0.3 }),
    }),
  ),
  "ascii-blocks": upright(
    "ascii-blocks",
    "marble",
    region(0, 0, 960, 1200),
    480,
    () => ({
      algorithm: "ascii",
      ...ascii({ size: 1, set: "blocks" }),
      ...ink("#FF5A1F", "#130A05"),
      ...filters({ contrast: 0.2 }),
    }),
  ),
  "ascii-outlines": upright(
    "ascii-outlines",
    "rearing-horse",
    region(0, 0, 960, 1200),
    480,
    () => ({
      algorithm: "edge-ascii",
      ...ascii({ size: 1, edges: 60 }),
    }),
  ),
  "engraving-relief": upright(
    "engraving-relief",
    "marble",
    region(0, 0, 960, 1200),
    400,
    () => ({
      algorithm: "line-screen",
      ...screen({ size: 6, angle: 0, displace: 3 }),
      ...ink("#F2EEE3", "#101010"),
      ...filters({ blackPoint: 10 }),
    }),
  ),
  "engraving-hatch": upright(
    "engraving-hatch",
    "rearing-horse",
    region(0, 0, 960, 1200),
    400,
    () => ({
      algorithm: "cross-hatch",
      ...screen({ size: 6, angle: 45 }),
      ...ink("#3A1D0F", "#F3E7D0"),
    }),
  ),
  "engraving-waves": upright(
    "engraving-waves",
    "stately-saturn",
    region(0, 140, 736, 920),
    400,
    () => ({
      algorithm: "line-screen",
      ...screen({ size: 6, angle: 0, wave: 0.8, wavelength: 14 }),
      ...ink("#1A2B6D", "#F6F1E4"),
    }),
  ),
} satisfies Record<string, Figure>;

export type EffectFigureId = keyof typeof EFFECT_FIGURES;

/**
 * A landscape, 4:3, for a palette. An upright crop of it, on the palette's
 * page, keeps the part `focus` says across.
 */
const landscape = (
  id: PresetId,
  work: string,
  [left, top, width]: [number, number, number],
  size: number,
  algorithm: AlgorithmId,
  focus: number,
  patch: Patch = {},
): Figure => ({
  focus: { x: focus },
  src: `/palettes/${id}.png`,
  work,
  region: region(left, top, width, Math.round((width * 3) / 4)),
  width: size,
  height: (size * 3) / 4,
  patch: (base) => ({ algorithm, ...palette(base, id), ...patch }),
});

const PRINT_SCREEN = screen({ size: 6, angle: 45 });

/** A picture for each of the editor's palettes. */
export const PALETTE_FIGURES: Record<PresetId, Figure> = {
  gameboy: landscape("gameboy", "parked", [67, 0, 1066], 240, "bayer-4-4", 0.6),
  "gameboy-pocket": landscape(
    "gameboy-pocket",
    "stairway",
    [0, 260, 960],
    240,
    "bayer-4-4",
    0.6,
  ),
  pico8: landscape(
    "pico8",
    "night-swim",
    [67, 0, 1066],
    240,
    "bayer-4-4",
    0.35,
  ),
  "apple-ii": landscape(
    "apple-ii",
    "boombox",
    [0, 120, 960],
    240,
    "bayer-4-4",
    0.45,
  ),
  "cga-cyan-magenta": landscape(
    "cga-cyan-magenta",
    "liquid",
    [0, 120, 960],
    240,
    "bayer-4-4",
    0.4,
  ),
  "cga-green-red": landscape(
    "cga-green-red",
    "long-distance",
    [0, 160, 960],
    240,
    "bayer-4-4",
    0.55,
  ),
  ega: landscape("ega", "ameyoko", [0, 330, 768], 480, "floyd-steinberg", 0.5),
  "zx-spectrum": landscape(
    "zx-spectrum",
    "jellyfish",
    [0, 0, 960],
    240,
    "bayer-4-4",
    0.2,
  ),
  c64: landscape("c64", "toucan", [0, 60, 960], 240, "bayer-4-4", 0.3),
  msx: landscape("msx", "watermelon", [40, 160, 720], 240, "bayer-4-4", 0.4),
  nes: landscape("nes", "dunes", [120, 0, 720], 240, "yliluoma", 0.18),
  "grayscale-4": landscape(
    "grayscale-4",
    "rearing-horse",
    [0, 200, 960],
    240,
    "bayer-8-8",
    0.53,
  ),
  newsprint: landscape(
    "newsprint",
    "cafe-racer",
    [60, 0, 910],
    480,
    "halftone",
    0.6,
    PRINT_SCREEN,
  ),
  sepia: landscape("sepia", "galleon", [0, 0, 1200], 480, "stucki", 0.45),
  cyanotype: landscape(
    "cyanotype",
    "gazanias",
    [0, 300, 960],
    480,
    "void-and-cluster",
    0.05,
  ),
  riso: landscape(
    "riso",
    "front-row",
    [53, 0, 853],
    480,
    "halftone",
    0.85,
    screen({ size: 5, angle: 45 }),
  ),
};

/** Pictures for the two palettes that are no preset. */
export const OWN_FIGURES = {
  extracted: {
    src: "/palettes/extracted.png",
    work: "hot-air-balloon",
    region: region(0, 120, 960, 720),
    width: 240,
    height: 180,
    patch: (base) => ({ algorithm: "bayer-4-4", ...extracted(base, 8) }),
  },
  custom: {
    src: "/palettes/custom.png",
    work: "stairway",
    region: region(0, 260, 960, 720),
    width: 240,
    height: 180,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...inks(base, ["#1B1464", "#E4572E", "#FFC857", "#FFF6E0"]),
    }),
  },
} satisfies Record<string, Figure>;

/** A palette's picture through another algorithm, on the palette's page. */
export function paletteExample(id: PresetId, algorithm: AlgorithmId): Figure {
  const figure = PALETTE_FIGURES[id];
  return {
    ...figure,
    src: `/palettes/${id}-${algorithm}.png`,
    patch: (base) => ({ algorithm, ...palette(base, id) }),
  };
}

/** The picture the home separates into plates, and its plates export. */
export const PRINT: Figure = {
  src: "/figures/print-composite.png",
  work: "hot-air-balloon",
  region: region(0, 0, 960, 960),
  width: 360,
  height: 360,
  patch: getWork("hot-air-balloon")!.patch,
};

/** One of the print's plates, in its ink on white, by its ink. */
export const printPlate = (ink: string) =>
  `/figures/print-${ink.toLowerCase()}.png`;

/** A detail of the print: its pixels, and the outlines its SVG draws. */
export const PRINT_DOTS: Figure & { svg: string } = {
  ...PRINT,
  src: "/figures/print-dots.png",
  svg: "/figures/print-dots.svg",
  region: region(760, 744, 128, 128),
  width: 48,
  height: 48,
};

/**
 * What a plates export of the print holds, as the export names it at ×1:
 * the ZIP, the composite and a plate per ink (a unit test compares them with
 * the export's own files).
 */
export function printFiles() {
  const settings = figureSettings(PRINT);
  const zip = exportFileName(
    workOriginal(figureWork(PRINT)).name,
    settings,
    1,
    "zip",
    "plates",
  );
  const prefix = platesPrefix(zip);
  const { inks: list } = inkList(settings, null);
  const digits = String(list.length).length;
  return {
    zip,
    composite: `${prefix}-composite.png`,
    plates: list.map((plate, n) => ({
      id: plate.id,
      name: plate.name,
      color: plate.color,
      file: `${prefix}-${String(n + 1).padStart(digits, "0")}-${inkFileId(plate)}.png`,
    })),
  };
}

/**
 * One animation through an ordered dither and through error diffusion, in
 * 1-bit: the first holds still between frames, the second doesn't.
 */
export const GIF_FIGURE = {
  work: "horse-in-motion",
  width: 300,
  height: 200,
  versions: {
    "bayer-4-4": "/figures/gif-bayer-4-4",
    "floyd-steinberg": "/figures/gif-floyd-steinberg",
  } satisfies Partial<Record<AlgorithmId, string>>,
} as const;

/** The settings a figure is dithered with, over the part it shows. */
export function figureSettings(figure: Figure): EditorSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...figure.patch(DEFAULT_SETTINGS),
    scale: figure.width / figure.region.width,
  };
}

/** The gallery's work a figure shows a part of. */
export function figureWork(figure: Figure): Work {
  const work = getWork(figure.work);
  if (!work) throw new Error(`${figure.work} isn’t in the gallery`);
  return work;
}

/** The editor on a figure's whole work, with the figure's settings. */
export function figureHref(figure: Figure) {
  return `/editor?work=${figure.work}&${SHARE_PARAM}=${encodeSettings(figureSettings(figure))}`;
}
