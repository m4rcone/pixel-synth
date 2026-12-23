import type { EditorSettings } from "./settings";

/** Export enlargement factors offered by the save dialog. */
export const EXPORT_FACTORS = [1, 2, 4, 8] as const;
export type ExportFactor = (typeof EXPORT_FACTORS)[number];

/**
 * Largest canvas every current desktop browser can draw: Firefox caps the
 * area at about 11,180 × 11,180 px (Chrome and Safari allow ~268 M px) and
 * all cap a side at 32,767 px. iOS Safari is lower still (~16.7 M px), so
 * the save dialog also reports a failed export instead of relying on this.
 */
export const MAX_EXPORT_AREA = 11_180 * 11_180;
export const MAX_EXPORT_SIDE = 32_767;

export function exportFits(width: number, height: number, factor: number) {
  const w = width * factor;
  const h = height * factor;
  return (
    w <= MAX_EXPORT_SIDE && h <= MAX_EXPORT_SIDE && w * h <= MAX_EXPORT_AREA
  );
}

/**
 * Longest side, in pixels, of the size suggested for an image nobody gave a
 * print size: large enough to share, whatever the pixels were processed at.
 */
const SUGGESTED_SIDE = 2000;

/** Suggested size: the largest factor within {@link SUGGESTED_SIDE}. */
export function defaultExportFactor(
  width: number,
  height: number,
): ExportFactor {
  const longest = Math.max(width, height);
  return (
    [...EXPORT_FACTORS]
      .reverse()
      .find(
        (k) => longest * k <= SUGGESTED_SIDE && exportFits(width, height, k),
      ) ?? 1
  );
}

/**
 * Most output pixels (frames × width × height once enlarged) an animated
 * GIF export may have. Dithered frames compress poorly, so this is also
 * roughly the largest file, in bytes.
 */
export const MAX_GIF_EXPORT_PIXELS = 100_000_000;

export function gifExportFits(
  width: number,
  height: number,
  frames: number,
  factor: number,
) {
  return frames * width * height * factor * factor <= MAX_GIF_EXPORT_PIXELS;
}

/**
 * Suggested GIF size: the largest factor that keeps the longest side
 * ≤ ~800 px (a GIF grows with area × frames).
 */
export function defaultGifFactor(
  width: number,
  height: number,
  frames: number,
): ExportFactor {
  const longest = Math.max(width, height);
  return (
    [...EXPORT_FACTORS]
      .reverse()
      .find(
        (k) => longest * k <= 800 && gifExportFits(width, height, frames, k),
      ) ?? 1
  );
}

/**
 * Whether a vector export draws a look's dots as their own smooth outlines:
 * a halftone screen (`screen`: the algorithm is one) printing one ink at a
 * time, which is 1-bit with one dot color, CMYK or RGB. Any other look is
 * drawn as the outline of its pixels: an error diffusion has no shape but
 * its pixels, and dots that share several colors are split pixel by pixel.
 */
export function vectorDots(
  { color, colorCount }: Pick<EditorSettings, "color" | "colorCount">,
  screen: boolean,
) {
  return (
    screen &&
    (color.mode === "cmyk" ||
      color.mode === "rgb" ||
      (color.mode === "mono" && colorCount === 1))
  );
}
