import { INKS } from "./inks";
import { createPixels, hexToRgb, luma, type Pixels, type Rgb } from "./pixels";
import { dotsAreInk, TONE_BANDS, type EditorSettings } from "./settings";

/**
 * An image as a printer sees it: a sheet of paper and the inks laid on it,
 * each one a plate (a mask of the pixels it prints). Every color mode
 * separates into one: the four process inks of CMYK, the dot colors of a
 * 1-bit dither, the colors of a palette. Composed in register it is the
 * render, pixel for pixel (a unit test checks); it is what the plates export
 * writes, one file per ink, and what misregistration shifts.
 */
export type Separation = {
  width: number;
  height: number;
  /** What shows where no ink prints: a color, or null for nothing at all. */
  paper: string | null;
  blend: InkBlend;
  inks: Plate[];
  /** 1 for every transparent pixel (no paper, no ink), or null without any. */
  cutout: Uint8Array | null;
};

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

export type Plate = Ink & {
  /** 1 where the ink prints, one value per pixel. */
  mask: Uint8Array;
};

export type InkList = {
  paper: string | null;
  blend: InkBlend;
  inks: Ink[];
};

const hexId = (color: string) => color.replace(/^#/, "").toLowerCase();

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
  if (mode === "cmyk") {
    return {
      paper: "#ffffff",
      blend: "multiply",
      inks: INKS.map(({ id, name, color }) => ({ id, name, color })),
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

/** The file-name part of an ink: its name, then its color unless it is one. */
export function inkFileId({ id, color }: Ink) {
  const hex = hexId(color);
  return id === hex ? hex : `${id}-${hex}`;
}

/**
 * Plates from the pixels of a palette render: every pixel belongs to the ink
 * of its color. Colors nothing uses give no plate.
 */
export function separatePalette(
  rendered: Pixels,
  list: InkList,
  cutout: Uint8Array | null,
): Separation {
  const { data, width, height } = rendered;
  const count = width * height;
  // From a packed RGB to its ink.
  const indexOf = new Map<number, number>();
  const masks = list.inks.map(() => null as Uint8Array | null);
  list.inks.forEach((ink, n) => {
    const [r, g, b] = hexToRgb(ink.color);
    indexOf.set((r << 16) | (g << 8) | b, n);
  });
  for (let p = 0, i = 0; p < count; p++, i += 4) {
    if (cutout?.[p]) continue;
    const n = indexOf.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    if (n === undefined) continue;
    (masks[n] ??= new Uint8Array(count))[p] = 1;
  }
  return {
    width,
    height,
    paper: list.paper,
    blend: list.blend,
    inks: list.inks.flatMap((ink, n) => {
      const mask = masks[n];
      return mask ? [{ ...ink, mask }] : [];
    }),
    cutout,
  };
}

/**
 * Plates from one value per pixel: 0 for no ink, n for the n-th ink of
 * `list` (the bands of a 1-bit dither).
 */
export function separateBands(
  bands: Uint8Array,
  width: number,
  height: number,
  list: InkList,
  cutout: Uint8Array | null,
): Separation {
  const masks = list.inks.map(() => new Uint8Array(bands.length));
  for (let p = 0; p < bands.length; p++) {
    const band = bands[p];
    if (band > 0 && band <= masks.length && !cutout?.[p])
      masks[band - 1][p] = 1;
  }
  return {
    width,
    height,
    paper: list.paper,
    blend: list.blend,
    inks: list.inks.map((ink, n) => ({ ...ink, mask: masks[n] })),
    cutout,
  };
}

/**
 * Plates from one bit mask per pixel: bit n set where the n-th ink of
 * `list` prints (the inks of CMYK).
 */
export function separateBits(
  bits: Uint8Array,
  width: number,
  height: number,
  list: InkList,
  cutout: Uint8Array | null,
): Separation {
  const masks = list.inks.map(() => new Uint8Array(bits.length));
  for (let p = 0; p < bits.length; p++) {
    const value = bits[p];
    if (value === 0 || cutout?.[p]) continue;
    for (let n = 0; n < masks.length; n++) {
      if (value & (1 << n)) masks[n][p] = 1;
    }
  }
  return {
    width,
    height,
    paper: list.paper,
    blend: list.blend,
    inks: list.inks.map((ink, n) => ({ ...ink, mask: masks[n] })),
    cutout,
  };
}

/** How far a plate sits from its place, in pixels. */
export type Offset = { x: number; y: number };

/**
 * Prints a separation: the paper, then every ink where its plate says, moved
 * by its offset (none: in register). A pixel one ink covers takes that ink's
 * color exactly; where several meet they combine by the separation's blend.
 * Past the edge a moved plate prints nothing, or with `wrap` comes back in
 * on the other side (a repeating tile).
 */
export function composeInks(
  separation: Separation,
  offsets: readonly Offset[] = [],
  wrap = false,
): Pixels {
  const { width, height, inks, blend, cutout } = separation;
  const out = createPixels(width, height);
  const paper = separation.paper ? hexToRgb(separation.paper) : null;
  // Inks darken a white sheet where there is no paper color to darken.
  const base: Rgb = paper ?? [255, 255, 255];
  const colors = inks.map((ink) => hexToRgb(ink.color));
  const moved = inks.map((_, n) => {
    const { x = 0, y = 0 } = offsets[n] ?? {};
    return { x: Math.round(x), y: Math.round(y) };
  });
  const shifted = moved.some(({ x, y }) => x !== 0 || y !== 0);
  const covering: number[] = [];
  const mixes = new Map<string, Rgb>();

  const mix = (): Rgb => {
    const key = covering.join(",");
    let color = mixes.get(key);
    if (color) return color;
    if (blend === "opaque") {
      color = colors[covering[covering.length - 1]];
    } else if (blend === "add") {
      color = [0, 1, 2].map((c) =>
        Math.min(
          255,
          covering.reduce((sum, n) => sum + colors[n][c], paper?.[c] ?? 0),
        ),
      ) as Rgb;
    } else {
      // Each ink keeps the share of the light under it that it lets
      // through on the bare paper.
      color = [0, 1, 2].map((c) =>
        Math.round(
          covering.reduce(
            (value, n) =>
              base[c] > 0
                ? Math.min(value, (value * colors[n][c]) / base[c])
                : value,
            base[c],
          ),
        ),
      ) as Rgb;
    }
    mixes.set(key, color);
    return color;
  };

  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      if (cutout?.[p]) continue;
      covering.length = 0;
      for (let n = 0; n < inks.length; n++) {
        let q = p;
        if (shifted) {
          let sx = x - moved[n].x;
          let sy = y - moved[n].y;
          if (wrap) {
            sx = ((sx % width) + width) % width;
            sy = ((sy % height) + height) % height;
          } else if (sx < 0 || sy < 0 || sx >= width || sy >= height) {
            continue;
          }
          q = sy * width + sx;
        }
        if (inks[n].mask[q]) covering.push(n);
      }
      const i = p * 4;
      if (covering.length === 0) {
        if (!paper) continue;
        out.data[i] = paper[0];
        out.data[i + 1] = paper[1];
        out.data[i + 2] = paper[2];
      } else {
        const color = covering.length === 1 ? colors[covering[0]] : mix();
        out.data[i] = color[0];
        out.data[i + 1] = color[1];
        out.data[i + 2] = color[2];
      }
      out.data[i + 3] = 255;
    }
  }
  return out;
}

/** The share of the image an ink covers, 0–1. */
export function inkCoverage(plate: Plate) {
  let count = 0;
  for (let p = 0; p < plate.mask.length; p++) count += plate.mask[p];
  return plate.mask.length ? count / plate.mask.length : 0;
}
