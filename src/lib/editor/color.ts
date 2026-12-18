import type { Pixels, Rgb } from "./pixels";

/**
 * Color spaces the engine works in. sRGB values (what images store) are
 * gamma encoded: 128 is far less than half the light of 255. Linear light
 * undoes that, so averages of it are what the eye sees from a distance (a
 * dither in linear light keeps the image's brightness). OKLab (Björn
 * Ottosson, 2020) is built so that distances follow perceived differences:
 * the nearest palette color is measured there.
 */

/** Linear light (0–1) of every 8-bit sRGB value. */
export const SRGB_TO_LINEAR = Float64Array.from({ length: 256 }, (_, v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** sRGB (0–255, not rounded) of linear light (0–1), clamped. */
export function linearToSrgb(light: number): number {
  const c = light <= 0 ? 0 : light >= 1 ? 1 : light;
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
}

/** Steps of the table that turns linear values back into 8-bit sRGB. */
const LINEAR_STEPS = 4096;
const LINEAR_TO_SRGB8 = Uint8Array.from({ length: LINEAR_STEPS + 1 }, (_, i) =>
  Math.round(linearToSrgb(i / LINEAR_STEPS)),
);

/**
 * 8-bit sRGB of a linear value on the 0–255 scale (the scale the engine
 * dithers linear light on), clamped. Exact to within a level.
 */
export function srgb8(linear255: number): number {
  const i = Math.round((linear255 / 255) * LINEAR_STEPS);
  return LINEAR_TO_SRGB8[i < 0 ? 0 : i > LINEAR_STEPS ? LINEAR_STEPS : i];
}

/** An sRGB color as linear light on the 0–255 scale. */
export const linearRgb = ([r, g, b]: Rgb): Rgb => [
  SRGB_TO_LINEAR[r] * 255,
  SRGB_TO_LINEAR[g] * 255,
  SRGB_TO_LINEAR[b] * 255,
];

/** Relative luminance (Rec. 709, linear light) of an sRGB color, 0–1. */
export const relativeLuminance = ([r, g, b]: Rgb) =>
  0.2126 * SRGB_TO_LINEAR[r] +
  0.7152 * SRGB_TO_LINEAR[g] +
  0.0722 * SRGB_TO_LINEAR[b];

/**
 * Relative luminance of every pixel, on the 0–255 scale: the gray a dither
 * in linear light works on.
 */
export function linearLuminance({ data, width, height }: Pixels): Float32Array {
  const out = new Float32Array(width * height);
  for (let p = 0, i = 0; p < out.length; p++, i += 4) {
    out[p] =
      255 *
      (0.2126 * SRGB_TO_LINEAR[data[i]] +
        0.7152 * SRGB_TO_LINEAR[data[i + 1]] +
        0.0722 * SRGB_TO_LINEAR[data[i + 2]]);
  }
  return out;
}

export type Oklab = [L: number, a: number, b: number];

/** OKLab of a linear-light color, channels 0–1. */
export function linearToOklab(r: number, g: number, b: number): Oklab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Linear light (0–1, unclamped) of an OKLab color. */
export function oklabToLinear([L, a, b]: Oklab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** OKLab of an 8-bit sRGB color. */
export const srgbToOklab = ([r, g, b]: Rgb): Oklab =>
  linearToOklab(SRGB_TO_LINEAR[r], SRGB_TO_LINEAR[g], SRGB_TO_LINEAR[b]);

/** The nearest 8-bit sRGB color of an OKLab color. */
export function oklabToSrgb(lab: Oklab): Rgb {
  const [r, g, b] = oklabToLinear(lab);
  return [
    Math.round(linearToSrgb(r)),
    Math.round(linearToSrgb(g)),
    Math.round(linearToSrgb(b)),
  ];
}

/** Squared distance between two OKLab colors. */
export function oklabDistance(x: Oklab, y: Oklab): number {
  const dL = x[0] - y[0];
  const da = x[1] - y[1];
  const db = x[2] - y[2];
  return dL * dL + da * da + db * db;
}
