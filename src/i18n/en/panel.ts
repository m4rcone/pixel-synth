/**
 * The editor's vocabulary: the sections of its panel, its controls, their
 * options and how a value reads. The editor says these words, and so do the
 * pages that read a recipe back (lib/recipe.ts), so what a page calls a
 * control is what the panel calls it.
 *
 * As in every file of this folder, English gives the text its type: the
 * other languages are typed by it, so a text one of them lacks fails the
 * build.
 */

import { SITE } from "@/i18n/en/site";
import {
  ALGORITHM_CATEGORIES,
  ALGORITHMS,
  type AlgorithmCategory,
  type AlgorithmId,
} from "@/lib/algorithms";
import type { AsciiSet, ScreenShape } from "@/lib/editor/settings";
import {
  DYNAMIC_PALETTES,
  PALETTE_PRESETS,
  type PaletteGroup,
  type PaletteId,
} from "@/lib/palettes";

export const PANEL = {
  sections: {
    looks: "Looks",
    dither: "Dither",
    adjust: "Adjust",
    color: "Color",
    size: "Size",
  },

  /** The algorithms as the editor lists them, and their families. */
  algorithms: Object.fromEntries(
    ALGORITHMS.map(({ slug, shortName }) => [slug, shortName]),
  ) as Record<AlgorithmId, string>,
  families: Object.fromEntries(
    ALGORITHM_CATEGORIES.map(({ id, name }) => [id, name]),
  ) as Record<AlgorithmCategory, string>,
  noAlgorithm: "None (nearest color)",

  palettes: Object.fromEntries(
    [...PALETTE_PRESETS, ...DYNAMIC_PALETTES].map(({ id, name }) => [id, name]),
  ) as Record<PaletteId, string>,
  paletteGroups: {
    "Consoles & computers": "Consoles & computers",
    "Print & photo": "Print & photo",
    Dynamic: "Dynamic",
  } satisfies Record<PaletteGroup, string> as Record<PaletteGroup, string>,

  /** The controls, by their names in the panel. */
  algorithm: "Algorithm",
  errorDiffusion: "Error diffusion",
  threshold: "Threshold",
  screenSize: "Screen size",
  screenAngle: "Screen angle",
  dotShape: "Dot shape",
  shapes: {
    round: "Round",
    ellipse: "Ellipse",
    square: "Square",
    diamond: "Diamond",
    cross: "Cross",
  } satisfies Record<ScreenShape, string> as Record<ScreenShape, string>,
  displacement: "Displacement",
  wave: "Wave",
  waveLength: "Wave length",
  characterSet: "Character set",
  characterSets: {
    standard: "Standard",
    detailed: "Detailed",
    blocks: "Blocks",
    digits: "Digits",
    custom: "Custom",
    text: "Your text",
  } satisfies Record<AsciiSet, string> as Record<AsciiSet, string>,
  yourText: "Your text",
  yourCharacters: "Your characters",
  characterSize: "Character size",
  asciiEdges: "Edges",
  linearLight: "Linear light",

  filters: {
    contrast: "Contrast",
    brightness: "Brightness",
    gamma: "Gamma",
    blackPoint: "Black point",
    whitePoint: "White point",
    saturation: "Saturation",
    sharpen: "Sharpen",
    noise: "Noise",
    blur: "Blur",
    edges: "Edges",
  },
  invert: "Invert",

  colorMode: "Color mode",
  oneBit: "1-bit",
  dots: "Dots",
  dotColors: "Dot colors",
  background: "Background",
  transparent: "Transparent",
  palette: "Palette",
  matchBy: "Match by",
  matches: { color: "Color", brightness: "Brightness" },
  blackInk: "Black ink",
  misregistration: "Misregistration",

  outputSize: "Output size",

  readout: SITE.readout,
  /** When an algorithm was published, from the catalog: a year or a decade. */
  year: (year: string) => year,
};

export type PanelTexts = typeof PANEL;
