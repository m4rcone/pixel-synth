/**
 * A look, read back in the editor's own words: the sections of its panel,
 * the names of its controls and the values as they read there. Pages write
 * their captions and recipes from the settings themselves, so what they say
 * about a picture is what made it.
 */

import { getAlgorithm } from "@/lib/algorithms";
import {
  CENTERED,
  DECIMALS,
  DEGREES,
  LINES,
  multipleOf,
  PERCENT,
  PIXELS,
  WHOLE,
  type Readout,
} from "@/lib/editor/readouts";
import {
  DEFAULT_FILTERS,
  DEFAULT_SETTINGS,
  type AsciiSet,
  type EditorSettings,
  type Filters,
  type ScreenShape,
} from "@/lib/editor/settings";
import { inkList } from "@/lib/editor/inks";
import { getPalettePreset, paletteName } from "@/lib/palettes";
import { spellNumber } from "@/lib/spell-number";

export type RecipeRow = {
  /** The control, as the panel names it. */
  label: string;
  value: string;
  /** Its colors, to show beside the value. */
  colors?: string[];
};

export type RecipeSection = {
  /** A section of the editor's panel. */
  name: "Dither" | "Adjust" | "Color" | "Size";
  rows: RecipeRow[];
};

const SHAPES: Record<ScreenShape, string> = {
  round: "Round",
  ellipse: "Ellipse",
  square: "Square",
  diamond: "Diamond",
  cross: "Cross",
};

const CHARACTERS: Record<AsciiSet, string> = {
  standard: "Standard",
  detailed: "Detailed",
  blocks: "Blocks",
  digits: "Digits",
  custom: "Custom",
  text: "Your text",
};

/** Gamma's slider runs from -1 to 1, not over the value it sets. */
const GAMMA: Readout = {
  show: (gamma) => DECIMALS.show(Math.log(gamma) / Math.log(3)),
  read: (n) => 3 ** n,
};

/** The filters in the panel's order, and how each reads. */
const FILTERS: { key: keyof Filters; label: string; readout: Readout }[] = [
  { key: "contrast", label: "Contrast", readout: DECIMALS },
  { key: "brightness", label: "Brightness", readout: CENTERED },
  { key: "gamma", label: "Gamma", readout: GAMMA },
  { key: "blackPoint", label: "Black point", readout: WHOLE },
  { key: "whitePoint", label: "White point", readout: WHOLE },
  { key: "saturation", label: "Saturation", readout: CENTERED },
  { key: "sharpen", label: "Sharpen", readout: DECIMALS },
  { key: "noise", label: "Noise", readout: DECIMALS },
  { key: "blur", label: "Blur", readout: DECIMALS },
  { key: "edges", label: "Edges", readout: DECIMALS },
];

const familyOf = ({ algorithm }: EditorSettings) =>
  algorithm === "none" ? null : getAlgorithm(algorithm)!.category;

/** The algorithm's name, as the editor lists it. */
export const algorithmName = ({ algorithm }: EditorSettings) =>
  algorithm === "none"
    ? "None (nearest color)"
    : getAlgorithm(algorithm)!.shortName;

function ditherRows(settings: EditorSettings): RecipeRow[] {
  const { algorithm, screen, ascii } = settings;
  const family = familyOf(settings);
  const rows: RecipeRow[] = [
    { label: "Algorithm", value: algorithmName(settings) },
  ];
  if (family === "error-diffusion" && settings.diffusion !== 1) {
    rows.push({
      label: "Error diffusion",
      value: PERCENT.show(settings.diffusion),
    });
  }
  if (
    settings.threshold !== DEFAULT_SETTINGS.threshold &&
    settings.color.mode !== "palette"
  ) {
    rows.push({ label: "Threshold", value: WHOLE.show(settings.threshold) });
  }
  if (family === "screen") {
    rows.push({ label: "Screen size", value: PIXELS.show(screen.size) });
    // CMYK and RGB turn each ink's screen to an angle of its own.
    if (settings.color.mode !== "cmyk" && settings.color.mode !== "rgb") {
      rows.push({ label: "Screen angle", value: DEGREES.show(screen.angle) });
    }
    if (algorithm === "halftone") {
      rows.push({ label: "Dot shape", value: SHAPES[screen.shape] });
    }
    if (algorithm === "line-screen" && screen.displace > 0) {
      rows.push({ label: "Displacement", value: LINES.show(screen.displace) });
    }
    if (algorithm === "line-screen" && screen.wave > 0) {
      rows.push(
        { label: "Wave", value: LINES.show(screen.wave) },
        { label: "Wave length", value: LINES.show(screen.wavelength) },
      );
    }
  }
  if (family === "ascii") {
    rows.push({ label: "Character set", value: CHARACTERS[ascii.set] });
    if (ascii.set === "text") {
      rows.push({ label: "Your text", value: ascii.text.trim() });
    }
    if (ascii.set === "custom") {
      rows.push({ label: "Your characters", value: ascii.custom });
    }
    rows.push({
      label: "Character size",
      value: multipleOf(8).show(ascii.size),
    });
    if (algorithm === "edge-ascii") {
      rows.push({ label: "Edges", value: WHOLE.show(ascii.edges) });
    }
  }
  if (settings.linear) rows.push({ label: "Linear light", value: "On" });
  return rows;
}

function adjustRows({ filters, invert }: EditorSettings): RecipeRow[] {
  const rows = FILTERS.filter(
    ({ key }) => filters[key] !== DEFAULT_FILTERS[key],
  ).map(({ key, label, readout }) => ({
    label,
    value: readout.show(filters[key]),
  }));
  return invert ? [...rows, { label: "Invert", value: "On" }] : rows;
}

/** The colors a 1-bit look prints with, lightest band first. */
function dotColors({ colorCount, tones }: EditorSettings) {
  const { highlights, midtones, shadows } = tones;
  return [highlights, midtones, shadows]
    .slice(0, colorCount)
    .map(({ color }) => color.toUpperCase());
}

function colorRows(settings: EditorSettings): RecipeRow[] {
  const { color, background, misregister } = settings;
  const rows: RecipeRow[] = [];
  if (color.mode === "mono") {
    const dots = dotColors(settings);
    rows.push(
      { label: "Color mode", value: "1-bit" },
      {
        label: dots.length > 1 ? "Dot colors" : "Dots",
        value: dots.join(" "),
        colors: dots,
      },
      background === null
        ? { label: "Background", value: "Transparent" }
        : {
            label: "Background",
            value: background.toUpperCase(),
            colors: [background],
          },
    );
  } else if (color.mode === "palette") {
    const custom = color.palette === "custom" ? color.custom : null;
    const colors = custom ?? getPalettePreset(color.palette)?.colors;
    rows.push(
      {
        label: "Palette",
        value: custom
          ? `Custom, ${spellNumber(custom.length)} colors`
          : paletteName(color.palette),
        ...(colors && { colors: [...colors] }),
      },
      {
        label: "Match by",
        value: color.match === "color" ? "Color" : "Brightness",
      },
    );
  } else {
    rows.push({ label: "Color mode", value: color.mode.toUpperCase() });
    if (color.mode === "cmyk") {
      rows.push({ label: "Black ink", value: PERCENT.show(color.black) });
    }
  }
  if (misregister > 0) {
    rows.push({ label: "Misregistration", value: PIXELS.show(misregister) });
  }
  return rows;
}

/** `settings` as the panel reads, for an image dithered at `size`. */
export function recipeSections(
  settings: EditorSettings,
  size: { width: number; height: number },
): RecipeSection[] {
  const sections: RecipeSection[] = [
    { name: "Dither", rows: ditherRows(settings) },
    { name: "Adjust", rows: adjustRows(settings) },
    { name: "Color", rows: colorRows(settings) },
    {
      name: "Size",
      rows: [
        {
          label: "Output size",
          value: `${size.width} × ${size.height} px`,
        },
      ],
    },
  ];
  return sections.filter(({ rows }) => rows.length > 0);
}

/**
 * Every color a look prints with, its paper last. An image's own palette is
 * only known once extracted, so that one comes with the settings.
 */
export function recipeColors(
  settings: EditorSettings,
  own: readonly string[] = [],
): string[] {
  const { palette, custom } = settings.color;
  const { inks, paper } = inkList(
    settings,
    palette === "custom" ? custom : (getPalettePreset(palette)?.colors ?? own),
  );
  const colors = inks.map(({ color }) => color);
  return paper === null ? colors : [...colors, paper];
}

/** What a look prints with: "1-bit", "the PICO-8 palette", "four inks". */
function colorPhrase(settings: EditorSettings): string {
  const { color, background } = settings;
  switch (color.mode) {
    case "cmyk":
      return "in CMYK";
    case "rgb":
      return "in RGB";
    case "palette":
      if (color.palette === "custom") {
        return `in ${spellNumber(color.custom.length)} colors`;
      }
      if (color.palette === "extracted") return "in the image’s own colors";
      return `in the ${paletteName(color.palette)} palette`;
    default: {
      const dots = dotColors(settings);
      const plain =
        dots.length === 1 &&
        dots[0] === "#FFFFFF" &&
        background?.toUpperCase() === "#000000";
      if (plain) return "in white on black";
      if (dots.length > 1) return `in ${spellNumber(dots.length)} dot colors`;
      return background === null
        ? "in one ink, with no paper"
        : "in one ink on colored paper";
    }
  }
}

/**
 * The recipe in one phrase, for captions and alternative texts: "Halftone,
 * 6 px dots at 45°, in one ink on colored paper".
 */
export function recipeCaption(settings: EditorSettings): string {
  const { algorithm, screen, ascii, color } = settings;
  const parts: string[] = [algorithmName(settings)];
  const family = familyOf(settings);
  if (family === "screen") {
    const what = algorithm === "halftone" ? "dots" : "lines";
    const angled = color.mode !== "cmyk" && color.mode !== "rgb";
    parts.push(
      `${PIXELS.show(screen.size)} ${what}${angled ? ` at ${DEGREES.show(screen.angle)}` : ""}`,
    );
  }
  if (family === "ascii") {
    parts.push(
      ascii.set === "text"
        ? "words"
        : ascii.set === "digits"
          ? "digits"
          : `${CHARACTERS[ascii.set].toLowerCase()} characters`,
    );
  }
  return `${parts.join(", ")}, ${colorPhrase(settings)}`;
}
