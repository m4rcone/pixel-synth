import { SRGB_TO_LINEAR } from "./color";
import { dither } from "./dither";
import { inkAngle, INKS, LIGHTS } from "./inks";
import { createPixels, hexToRgb, transparentMask, type Pixels } from "./pixels";
import type { EditorSettings } from "./settings";

export { inkAngle, INKS };

/*
 * The modes that dither every ink on its own: CMYK's four process inks,
 * overprinted on white paper, and RGB's three lights, added up on black.
 */

/**
 * Ink coverage of every pixel, one plane per ink, stored as the luminance
 * the dither expects: 255 = no ink, 0 = solid ink.
 *
 * Naive separation (C = 1 − R…), then gray component replacement: black
 * takes `black` × the gray the three colors share, and they give it up.
 * Dividing by (1 − K) keeps the overprint exact: (1 − C′)(1 − K) = 1 − C.
 * In linear light, R is the light the paper reflects, so the ink covers
 * the share of the paper that matches it.
 */
export function separate(
  src: Pixels,
  black: number,
  linear = false,
): Float32Array[] {
  const count = src.width * src.height;
  const planes = INKS.map(() => new Float32Array(count));
  const [cyan, magenta, yellow, key] = planes;
  const { data } = src;
  for (let p = 0, i = 0; p < count; p++, i += 4) {
    const c = 1 - (linear ? SRGB_TO_LINEAR[data[i]] : data[i] / 255);
    const m = 1 - (linear ? SRGB_TO_LINEAR[data[i + 1]] : data[i + 1] / 255);
    const y = 1 - (linear ? SRGB_TO_LINEAR[data[i + 2]] : data[i + 2] / 255);
    const k = black * Math.min(c, m, y);
    const rest = k < 1 ? 1 / (1 - k) : 0;
    cyan[p] = 255 * (1 - (c - k) * rest);
    magenta[p] = 255 * (1 - (m - k) * rest);
    yellow[p] = 255 * (1 - (y - k) * rest);
    key[p] = 255 * (1 - k);
  }
  return planes;
}

/**
 * The light of each of red, green and blue, one plane per light as the
 * dither expects it: 0 = off, 255 = full. In linear light, the light itself
 * rather than its sRGB value, so the lit pixels give as much of it.
 */
export function lightPlanes(src: Pixels, linear = false): Float32Array[] {
  const count = src.width * src.height;
  const { data } = src;
  return LIGHTS.map((_, channel) => {
    const plane = new Float32Array(count);
    for (let p = 0, i = channel; p < count; p++, i += 4) {
      plane[p] = linear ? 255 * SRGB_TO_LINEAR[data[i]] : data[i];
    }
    return plane;
  });
}

/**
 * The plane each ink of a look is dithered from: CMYK's coverages (see
 * {@link separate}), or RGB's lights.
 */
export function inkPlanes(src: Pixels, settings: EditorSettings) {
  return settings.color.mode === "rgb"
    ? lightPlanes(src, settings.linear)
    : separate(src, settings.color.black, settings.linear);
}

/**
 * Colors of the 16 ink combinations on white paper, indexed by a bit mask
 * (bit n = INKS[n] printed). Inks are transparent and multiply.
 */
export const OVERPRINTS = (() => {
  const inks = INKS.map(({ color }) => hexToRgb(color));
  return Array.from({ length: 1 << inks.length }, (_, mask) =>
    [0, 1, 2].map((channel) =>
      Math.round(
        inks.reduce(
          (value, ink, n) =>
            mask & (1 << n) ? (value * ink[channel]) / 255 : value,
          255,
        ),
      ),
    ),
  );
})();

/**
 * Colors of the 8 combinations of lights on black, indexed by a bit mask
 * (bit n = LIGHTS[n] lit).
 */
const ADDITIONS = Array.from({ length: 1 << LIGHTS.length }, (_, mask) =>
  [0, 1, 2].map((channel) => (mask & (1 << channel) ? 255 : 0)),
);

/**
 * Dithers each ink separately with the chosen algorithm: per pixel, a bit
 * mask of the inks it carries (bit n = INKS[n]), or in RGB of the lights
 * lit there (bit n = LIGHTS[n]). Screens turn to each ink's angle; ordered
 * and random dithers shift their pattern per ink, and ASCII its grid, so
 * the inks' characters sit between each other's.
 */
export function inkMasks(src: Pixels, settings: EditorSettings): Uint8Array {
  const { width, height } = src;
  const { algorithm, diffusion, screen, threshold, scan, seed, ascii } =
    settings;
  const masks = new Uint8Array(width * height);
  const transparent = transparentMask(src);
  const lights = settings.color.mode === "rgb";

  inkPlanes(src, settings).forEach((plane, n) => {
    const bits = dither(
      plane,
      width,
      height,
      algorithm,
      diffusion,
      {
        ...screen,
        angle: inkAngle(screen.angle, (lights ? LIGHTS : INKS)[n].offset),
        light: lights,
      },
      n,
      transparent,
      { threshold, scan, seed, ascii, wrap: settings.tile !== "off" },
    );
    const bit = 1 << n;
    // An ink prints where its plane comes out dark, a light is lit where
    // its own comes out light.
    for (let p = 0; p < bits.length; p++) {
      if ((bits[p] !== 0) === lights) masks[p] |= bit;
    }
  });
  return masks;
}

/** The inks of {@link inkMasks} overprinted on white paper. Alpha is copied. */
export function ditherCmyk(src: Pixels, settings: EditorSettings): Pixels {
  return overprint(inkMasks(src, settings), src);
}

/**
 * The inks of a bit mask per pixel (see {@link inkMasks}) overprinted on
 * white paper, or with `lights` its lights added up on black. Alpha is
 * copied from `src`.
 */
export function overprint(
  masks: Uint8Array,
  src: Pixels,
  lights = false,
): Pixels {
  const out = createPixels(src.width, src.height);
  const colors = lights ? ADDITIONS : OVERPRINTS;
  for (let p = 0, i = 0; p < masks.length; p++, i += 4) {
    const [r, g, b] = colors[masks[p]];
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = b;
    out.data[i + 3] = src.data[i + 3];
  }
  return out;
}
