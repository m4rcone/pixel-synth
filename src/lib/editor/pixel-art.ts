import {
  MIN_SHORT_SIDE,
  scaleForPixels,
  type EditorSettings,
} from "./settings";

/**
 * The pixel art preset: PICO-8 with a 2×2 Bayer pattern, processed at a
 * fixed amount of pixels (≈128×96) whatever the image's shape, so portraits,
 * squares and panoramas all get the same level of pixelation.
 */
export const PIXEL_ART_PRESET = {
  /** Target pixel count of the processed image (128 × 96). */
  targetPixels: 128 * 96,
  /** Keeps extreme panoramas from collapsing into a thin strip. */
  minShortSide: MIN_SHORT_SIDE,
  algorithm: "bayer-2-2",
  palette: "pico8",
  match: "color",
} as const;

/**
 * Opens the editor ready for the visitor's own image: the preset applies to
 * the next image loaded, an upload or the sample (see SettingsFromUrl).
 */
export const PIXEL_ART_LINK = "/editor?preset=pixel-art";

/** Processing scale that brings a `width`×`height` image to the preset's size. */
export function pixelArtScale(width: number, height: number): number {
  return scaleForPixels({ width, height }, PIXEL_ART_PRESET.targetPixels);
}

/** The preset's look, whatever the image's size: PICO-8 through Bayer 2×2. */
export function pixelArtLook(
  settings: EditorSettings,
): Partial<EditorSettings> {
  return {
    algorithm: PIXEL_ART_PRESET.algorithm,
    color: {
      ...settings.color,
      mode: "palette",
      palette: PIXEL_ART_PRESET.palette,
      match: PIXEL_ART_PRESET.match,
    },
  };
}

/** Settings patch for the preset, sized for the given source image. */
export function pixelArtSettings(
  settings: EditorSettings,
  source: { width: number; height: number } | null,
): Partial<EditorSettings> {
  return {
    ...pixelArtLook(settings),
    scale: source ? pixelArtScale(source.width, source.height) : settings.scale,
  };
}
