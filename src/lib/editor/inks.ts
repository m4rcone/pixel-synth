import { hexToRgb, luma } from "./pixels";
import { dotsAreInk, TONE_BANDS, type EditorSettings } from "./settings";

/*
 * The inks a look prints with: the process inks, apart from the engine that
 * prints them (`cmyk.ts`), and every mode's list of inks, apart from the
 * plates (`plates.ts`), so the editor's controls can name them without
 * loading either.
 */

/**
 * The four process inks, in printing order. Colors are the usual sRGB
 * stand-ins for process inks on coated paper. `offset` is each screen's
 * angle from the black screen: with black at 45°, cyan 15°, magenta 75° and
 * yellow 0°, the classic angles that keep the four screens from beating
 * into moiré (they form small rosettes instead).
 */
export const INKS = [
  { id: "cyan", name: "Cyan", color: "#00aeef", offset: -30 },
  { id: "magenta", name: "Magenta", color: "#ec008c", offset: 30 },
  { id: "yellow", name: "Yellow", color: "#fff200", offset: -45 },
  { id: "black", name: "Black", color: "#231f20", offset: 0 },
] as const;

/**
 * The three lights of a screen, for the RGB mode: each one dithered on its
 * own, then added to the others on black. `offset` is each screen's angle
 * from the green one (the light the eye takes most of the picture from,
 * as it does from black ink): 30° apart, like the process inks, so the
 * three form rosettes too.
 */
export const LIGHTS = [
  { id: "red", name: "Red", color: "#ff0000", offset: -30 },
  { id: "green", name: "Green", color: "#00ff00", offset: 0 },
  { id: "blue", name: "Blue", color: "#0000ff", offset: 30 },
] as const;

/**
 * The inks of the modes that dither each one on its own (CMYK's process
 * inks, RGB's lights), or null: the other modes dither the image once.
 */
export function processInks(mode: EditorSettings["color"]["mode"]) {
  return mode === "cmyk" ? INKS : mode === "rgb" ? LIGHTS : null;
}

/**
 * Screen angle (0–180°) of an ink, given the screen angle set (for black
 * ink, or the green light).
 */
export function inkAngle(screenAngle: number, offset: number) {
  return (((screenAngle + offset) % 180) + 180) % 180;
}

/**
 * How inks that land on the same pixel combine: `multiply`, transparent
 * inks on light paper, each one darkening what is under it; `opaque`, light
 * inks on dark paper, the later one covering; `add`, lights on black.
 */
export type InkBlend = "multiply" | "opaque" | "add";

/** An ink as a list shows it, before any pixel is known. */
export type Ink = {
  /** A name for file names: "cyan", "midtones", or the color ("ff004d"). */
  id: string;
  name: string;
  /** #rrggbb */
  color: string;
};

export type InkList = {
  paper: string | null;
  blend: InkBlend;
  inks: Ink[];
};

/** A color as a file name spells it: "ff004d". */
export const hexId = (color: string) => color.replace(/^#/, "").toLowerCase();

/** The index of the lightest color: the one a palette leaves to the paper. */
export function paperIndex(palette: readonly string[]) {
  let lightest = 0;
  let most = -1;
  palette.forEach((color, index) => {
    const value = luma(hexToRgb(color));
    if (value > most) {
      most = value;
      lightest = index;
    }
  });
  return lightest;
}

/**
 * The paper and the inks a look prints with, in printing order. `palette`:
 * the colors a palette render resolved to. In a palette the lightest color
 * is the paper, unless `paperless`: then every color is an ink and nothing
 * shows between them (white ink on a dark garment).
 */
export function inkList(
  settings: EditorSettings,
  palette: readonly string[] | null,
  paperless = false,
): InkList {
  const { mode } = settings.color;
  const process = processInks(mode);
  if (process) {
    // Inks darken white paper; lights add up on black.
    return {
      paper: mode === "rgb" ? "#000000" : "#ffffff",
      blend: mode === "rgb" ? "add" : "multiply",
      inks: process.map(({ id, name, color }) => ({ id, name, color })),
    };
  }
  if (mode === "palette") {
    const colors = [...new Set((palette ?? []).map((c) => c.toLowerCase()))];
    const paper = paperless ? -1 : paperIndex(colors);
    return {
      paper: colors[paper] ?? null,
      blend: "multiply",
      inks: colors
        .filter((_, index) => index !== paper)
        .map((color) => ({ id: hexId(color), name: color, color })),
    };
  }
  const single = settings.colorCount === 1;
  return {
    paper: settings.background,
    blend: dotsAreInk(settings) ? "multiply" : "opaque",
    inks: TONE_BANDS.slice(0, settings.colorCount).map((slot) => ({
      id: single ? "ink" : slot,
      name: single ? "Ink" : slot[0].toUpperCase() + slot.slice(1),
      color: settings.tones[slot].color.toLowerCase(),
    })),
  };
}
