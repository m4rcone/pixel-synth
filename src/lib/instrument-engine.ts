/**
 * The engine behind the landing instrument's tuning: the editor's own
 * pipeline, run on the page for one small picture. The instrument loads
 * this file on the first touch of a slider, never before, so the landing
 * doesn't carry the engine; scripts/generate-previews.mjs renders the
 * instrument's pictures through `variantSettings`, so a slider starts from
 * the look on screen.
 */

import type { AlgorithmId } from "@/lib/algorithms";
import { renderPixels } from "@/lib/editor/pipeline";
import type { Pixels } from "@/lib/editor/pixels";
import {
  DEFAULT_SETTINGS,
  drawsCharacters,
  type EditorSettings,
} from "@/lib/editor/settings";
import { encodeSettings } from "@/lib/editor/share";
import type { Tuning } from "@/lib/instrument";
import { getPalettePreset, isPaletteId } from "@/lib/palettes";

/**
 * A variant's look: an algorithm from the defaults, in a preset palette
 * matched the palette's own way, or in 1-bit for anything that isn't one.
 */
export function variantSettings(
  algorithm: AlgorithmId,
  palette: string | null,
  scale: number | null,
): EditorSettings {
  // A preset only: the dynamic palettes have no colors of their own.
  const preset =
    palette && isPaletteId(palette) ? getPalettePreset(palette) : undefined;
  // Characters at the font's own size: 80 to a line of the picture.
  const { ascii } = DEFAULT_SETTINGS;
  const base = {
    ...DEFAULT_SETTINGS,
    ascii: drawsCharacters(algorithm) ? { ...ascii, size: 1 } : ascii,
  };
  if (!palette || !isPaletteId(palette) || !preset) {
    return { ...base, algorithm, scale };
  }
  return {
    ...base,
    algorithm,
    scale,
    color: {
      ...DEFAULT_SETTINGS.color,
      mode: "palette",
      palette,
      match: preset.match,
    },
  };
}

/**
 * What an algorithm's variants have that the editor doesn't start from (the
 * size of the characters), as a settings link's code; the look's names go
 * over it. Undefined when its name says it all.
 */
export function variantCode(algorithm: AlgorithmId) {
  return drawsCharacters(algorithm)
    ? encodeSettings(variantSettings(algorithm, null, null))
    : undefined;
}

/** The variant with the instrument's adjustments over it. */
export function tunedSettings(
  algorithm: AlgorithmId,
  palette: string | null,
  scale: number | null,
  { contrast, brightness, edges, invert }: Tuning,
): EditorSettings {
  const settings = variantSettings(algorithm, palette, scale);
  return {
    ...settings,
    filters: { ...settings.filters, contrast, brightness, edges },
    invert,
  };
}

/** The tuned variant of `source`, at `scale` times its size. */
export function renderTuned(
  source: Pixels,
  algorithm: AlgorithmId,
  palette: string | null,
  scale: number,
  tuning: Tuning,
): Pixels {
  return renderPixels(
    source,
    tunedSettings(algorithm, palette, scale, tuning),
    { dither: true },
  ).pixels;
}

/**
 * The tuned look as a settings link's code, for the size the work opens at
 * in the editor: all of it, dot for dot as the instrument shows its crop.
 */
export function tunedCode(
  algorithm: AlgorithmId,
  palette: string | null,
  tuning: Tuning,
) {
  return encodeSettings(tunedSettings(algorithm, palette, null, tuning));
}
