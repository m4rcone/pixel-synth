/**
 * A look, read back in the editor's own words: the sections of its panel,
 * the names of its controls and the values as they read there. Pages write
 * their captions and recipes from the settings themselves, so what they say
 * about a picture is what made it. The names are the panel's, in the page's
 * language (i18n/en/panel.ts), and the phrases around them its own
 * (i18n/en/recipe.ts).
 */

import type { PanelTexts } from "@/i18n/en/panel";
import type { RecipeTexts } from "@/i18n/en/recipe";
import type { Locale } from "@/i18n/locale";
import { panelTexts, recipeTexts } from "@/i18n/pages";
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
  type EditorSettings,
  type Filters,
} from "@/lib/editor/settings";
import { inkList } from "@/lib/editor/inks";
import { getPalettePreset } from "@/lib/palettes";

export type RecipeRow = {
  /** The control, as the panel names it. */
  label: string;
  value: string;
  /** Its colors, to show beside the value. */
  colors?: string[];
};

export type RecipeSection = {
  /** A section of the editor's panel. */
  name: string;
  rows: RecipeRow[];
};

/** The filters in the panel's order, and how each reads. */
const FILTERS: { key: keyof Filters; readout: Readout }[] = [
  { key: "contrast", readout: DECIMALS },
  { key: "brightness", readout: CENTERED },
  { key: "gamma", readout: DECIMALS },
  { key: "blackPoint", readout: WHOLE },
  { key: "whitePoint", readout: WHOLE },
  { key: "saturation", readout: CENTERED },
  { key: "sharpen", readout: DECIMALS },
  { key: "noise", readout: DECIMALS },
  { key: "blur", readout: DECIMALS },
  { key: "edges", readout: DECIMALS },
];

type Words = PanelTexts & RecipeTexts;

const wordsIn = (locale: Locale): Words => ({
  ...panelTexts(locale),
  ...recipeTexts(locale),
});

const familyOf = ({ algorithm }: EditorSettings) =>
  algorithm === "none" ? null : getAlgorithm(algorithm)!.category;

/** A value as its control shows it. */
const read = (t: Words, { show }: Readout, value: number) =>
  t.readout(show(value));

/** The algorithm's name, as the editor lists it. */
const algorithmName = ({ algorithm }: EditorSettings, t: Words) =>
  algorithm === "none" ? t.noAlgorithm : t.algorithms[algorithm];

function ditherRows(settings: EditorSettings, t: Words): RecipeRow[] {
  const { algorithm, screen, ascii } = settings;
  const family = familyOf(settings);
  const rows: RecipeRow[] = [
    { label: t.algorithm, value: algorithmName(settings, t) },
  ];
  if (family === "error-diffusion" && settings.diffusion !== 1) {
    rows.push({
      label: t.errorDiffusion,
      value: read(t, PERCENT, settings.diffusion),
    });
  }
  if (
    settings.threshold !== DEFAULT_SETTINGS.threshold &&
    settings.color.mode !== "palette"
  ) {
    rows.push({
      label: t.threshold,
      value: read(t, WHOLE, settings.threshold),
    });
  }
  if (family === "screen") {
    rows.push({ label: t.screenSize, value: read(t, PIXELS, screen.size) });
    // CMYK and RGB turn each ink's screen to an angle of its own.
    if (settings.color.mode !== "cmyk" && settings.color.mode !== "rgb") {
      rows.push({
        label: t.screenAngle,
        value: read(t, DEGREES, screen.angle),
      });
    }
    if (algorithm === "halftone") {
      rows.push({ label: t.dotShape, value: t.shapes[screen.shape] });
    }
    if (algorithm === "line-screen" && screen.displace > 0) {
      rows.push({
        label: t.displacement,
        value: read(t, LINES, screen.displace),
      });
    }
    if (algorithm === "line-screen" && screen.wave > 0) {
      rows.push(
        { label: t.wave, value: read(t, LINES, screen.wave) },
        { label: t.waveLength, value: read(t, LINES, screen.wavelength) },
      );
    }
  }
  if (family === "ascii") {
    rows.push({ label: t.characterSet, value: t.characterSets[ascii.set] });
    if (ascii.set === "text") {
      rows.push({ label: t.yourText, value: ascii.text.trim() });
    }
    if (ascii.set === "custom") {
      rows.push({ label: t.yourCharacters, value: ascii.custom });
    }
    rows.push({
      label: t.characterSize,
      value: read(t, multipleOf(8), ascii.size),
    });
    if (algorithm === "edge-ascii") {
      rows.push({ label: t.asciiEdges, value: read(t, WHOLE, ascii.edges) });
    }
  }
  if (settings.linear) rows.push({ label: t.linearLight, value: t.on });
  return rows;
}

function adjustRows(
  { filters, invert }: EditorSettings,
  t: Words,
): RecipeRow[] {
  const rows = FILTERS.filter(
    ({ key }) => filters[key] !== DEFAULT_FILTERS[key],
  ).map(({ key, readout }) => ({
    label: t.filters[key],
    value: read(t, readout, filters[key]),
  }));
  return invert ? [...rows, { label: t.invert, value: t.on }] : rows;
}

/** The colors a 1-bit look prints with, lightest band first. */
function dotColors({ colorCount, tones }: EditorSettings) {
  const { highlights, midtones, shadows } = tones;
  return [highlights, midtones, shadows]
    .slice(0, colorCount)
    .map(({ color }) => color.toUpperCase());
}

function colorRows(settings: EditorSettings, t: Words): RecipeRow[] {
  const { color, background, misregister } = settings;
  const rows: RecipeRow[] = [];
  if (color.mode === "mono") {
    const dots = dotColors(settings);
    rows.push(
      { label: t.colorMode, value: t.oneBit },
      {
        label: dots.length > 1 ? t.dotColors : t.dots,
        value: dots.join(" "),
        colors: dots,
      },
      background === null
        ? { label: t.background, value: t.transparent }
        : {
            label: t.background,
            value: background.toUpperCase(),
            colors: [background],
          },
    );
  } else if (color.mode === "palette") {
    const custom = color.palette === "custom" ? color.custom : null;
    const colors = custom ?? getPalettePreset(color.palette)?.colors;
    rows.push(
      {
        label: t.palette,
        value: custom
          ? t.customPalette(custom.length)
          : t.palettes[color.palette],
        ...(colors && { colors: [...colors] }),
      },
      { label: t.matchBy, value: t.matches[color.match] },
    );
  } else {
    rows.push({ label: t.colorMode, value: color.mode.toUpperCase() });
    if (color.mode === "cmyk") {
      rows.push({ label: t.blackInk, value: read(t, PERCENT, color.black) });
    }
  }
  if (misregister > 0) {
    rows.push({
      label: t.misregistration,
      value: read(t, PIXELS, misregister),
    });
  }
  return rows;
}

/** `settings` as the panel reads, for an image dithered at `size`. */
export function recipeSections(
  settings: EditorSettings,
  size: { width: number; height: number },
  locale: Locale,
): RecipeSection[] {
  const t = wordsIn(locale);
  const { dither, adjust, color, size: sizing } = t.sections;
  const sections: RecipeSection[] = [
    { name: dither, rows: ditherRows(settings, t) },
    { name: adjust, rows: adjustRows(settings, t) },
    { name: color, rows: colorRows(settings, t) },
    {
      name: sizing,
      rows: [
        { label: t.outputSize, value: `${size.width} × ${size.height} px` },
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

/** What a look prints with: "in CMYK", "in the PICO-8 palette". */
function colorPhrase(settings: EditorSettings, t: Words): string {
  const { color, background } = settings;
  switch (color.mode) {
    case "cmyk":
      return t.caption.cmyk;
    case "rgb":
      return t.caption.rgb;
    case "palette":
      if (color.palette === "custom") {
        return t.caption.custom(color.custom.length);
      }
      if (color.palette === "extracted") return t.caption.extracted;
      return t.caption.palette(t.palettes[color.palette]);
    default: {
      const dots = dotColors(settings);
      if (dots.length > 1) return t.caption.dotColors(dots.length);
      const paper = background?.toUpperCase();
      if (dots[0] === "#FFFFFF" && paper === "#000000") {
        return t.caption.whiteOnBlack;
      }
      if (dots[0] === "#000000" && paper === "#FFFFFF") {
        return t.caption.blackOnWhite;
      }
      return background === null ? t.caption.noPaper : t.caption.oneInk;
    }
  }
}

/**
 * The recipe in one phrase, for captions and alternative texts: "Halftone,
 * 6 px dots at 45°, in one ink on colored paper".
 */
export function recipeCaption(
  settings: EditorSettings,
  locale: Locale,
): string {
  const t = wordsIn(locale);
  const { algorithm, screen, ascii, color } = settings;
  const parts: string[] = [algorithmName(settings, t)];
  const family = familyOf(settings);
  if (family === "screen") {
    const angled = color.mode !== "cmyk" && color.mode !== "rgb";
    parts.push(
      t.caption.screen(
        algorithm === "halftone" ? "dots" : "lines",
        read(t, PIXELS, screen.size),
        angled ? read(t, DEGREES, screen.angle) : null,
      ),
    );
  }
  if (family === "ascii") parts.push(t.caption.characters[ascii.set]);
  return `${parts.join(", ")}, ${colorPhrase(settings, t)}`;
}
