/*
 * The render as plates: apart from the pipeline, so the worker loads it with
 * the exports that need it (plates and SVG) and not with the first image.
 */
import { processInks } from "./inks";
import {
  inkDither,
  monoDither,
  paletteDither,
  prepare,
  resolvePalette,
  type RenderOptions,
} from "./pipeline";
import { transparentMask, type Pixels } from "./pixels";
import {
  inkList,
  separateBands,
  separateBits,
  separatePalette,
  type Separation,
} from "./plates";
import type { EditorSettings } from "./settings";
import { toneBands } from "./tone-mapping";

export type SeparationOptions = Pick<RenderOptions, "palette" | "stages"> & {
  /**
   * In a palette, every color is an ink and nothing is left to the paper
   * (see `inkList`).
   */
  paperless?: boolean;
};

/**
 * The same render as {@link renderPixels}, as the paper and one plate per
 * ink (see `Separation`): what the plates export writes. `pixels` is the
 * image the dither saw (shared with the stage cache: never write into it),
 * for a vector export to read the tone between pixels.
 */
export function renderSeparation(
  source: Pixels,
  settings: EditorSettings,
  { palette: fixedPalette, stages, paperless }: SeparationOptions = {},
): { separation: Separation; palette: string[] | null; pixels: Pixels } {
  const pixels = prepare(source, settings, true, stages);
  const { width, height } = pixels;
  const cutout = transparentMask(pixels);

  if (processInks(settings.color.mode)) {
    return {
      separation: separateBits(
        inkDither(pixels, settings),
        width,
        height,
        inkList(settings, null),
        cutout,
      ),
      palette: null,
      pixels,
    };
  }

  if (settings.color.mode === "palette") {
    const palette = fixedPalette ?? resolvePalette(pixels, settings);
    return {
      separation: separatePalette(
        paletteDither(pixels, settings, palette),
        inkList(settings, palette, paperless),
        cutout,
      ),
      palette,
      pixels,
    };
  }

  const { bits, gray, blend } = monoDither(pixels, settings);
  return {
    separation: separateBands(
      toneBands(bits, gray, width, settings, blend),
      width,
      height,
      inkList(settings, null),
      cutout,
    ),
    palette: null,
    pixels,
  };
}
