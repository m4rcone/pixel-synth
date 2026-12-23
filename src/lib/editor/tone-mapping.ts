import { blueNoiseMatrix } from "./dither";
import { hexToRgb } from "./pixels";
import { dotsAreInk, TONE_BANDS, type EditorSettings } from "./settings";

/**
 * Width, in luminance levels, of the zone around each band boundary where
 * the two band colors mix (±half on each side), so bands meet without a
 * hard contour line.
 */
export const BAND_BLEND = 32;

/** Offset into the blue-noise mask, away from what the Blue Noise dither uses. */
const BLEND_OFFSET = 32;

/**
 * The band of every pixel of a 1-bit dither: 0 where there is no dot, else
 * 1, 2 or 3 for a dot of the highlights, midtones or shadows color (see
 * {@link TONE_BANDS}). Dots mark the light areas (lit pixels), or the dark
 * ones when they are ink (see {@link dotsAreInk}). Each dot takes the band
 * of the source luminance it came from, the bands blended near their
 * boundaries (`blend`; without it each dot takes its band outright, as the
 * characters of an ASCII render do, whose gray is their cell's).
 */
export function toneBands(
  bits: Uint8Array,
  gray: Float32Array,
  width: number,
  settings: EditorSettings,
  blend = true,
): Uint8Array {
  const { tones, colorCount } = settings;
  const dot = dotsAreInk(settings) ? 0 : 255;
  const midtoneMax = tones.midtones.range;
  // Never past the midtones band, whatever the settings say (a shared link
  // can carry crossed ranges).
  const shadowMax = Math.min(tones.shadows.range, midtoneMax);
  const { size, ranks } = blueNoiseMatrix();
  const levels = size * size;
  const bands = new Uint8Array(bits.length);

  for (let p = 0; p < bits.length; p++) {
    if (bits[p] !== dot) continue;
    let band = 1;
    if (colorCount > 1) {
      // Blue-noise jitter spreads each boundary over BAND_BLEND levels.
      const x = ((p % width) + BLEND_OFFSET) % size;
      const y = (((p / width) | 0) + BLEND_OFFSET) % size;
      const jitter = blend
        ? ((ranks[y * size + x] + 0.5) / levels - 0.5) * BAND_BLEND
        : 0;
      const lum = gray[p] + jitter;
      band =
        colorCount >= 3 && lum <= shadowMax ? 3 : lum <= midtoneMax ? 2 : 1;
    }
    bands[p] = band;
  }
  return bands;
}

/**
 * Writes the 1-bit dither output into RGBA: every dot in the color of its
 * band (see {@link toneBands}); the rest takes the background color, or
 * turns transparent without one. Alpha is copied from `source`.
 */
export function toneMap(
  bits: Uint8Array,
  gray: Float32Array,
  source: Uint8ClampedArray,
  out: Uint8ClampedArray,
  width: number,
  settings: EditorSettings,
  blend = true,
) {
  const { tones, background } = settings;
  const [backR, backG, backB] = background ? hexToRgb(background) : [0, 0, 0];
  const colors = TONE_BANDS.map((slot) => hexToRgb(tones[slot].color));
  const bands = toneBands(bits, gray, width, settings, blend);

  for (let p = 0, i = 0; p < bands.length; p++, i += 4) {
    out[i + 3] = source[i + 3];
    const band = bands[p];
    if (band === 0) {
      out[i] = backR;
      out[i + 1] = backG;
      out[i + 2] = backB;
      if (!background) out[i + 3] = 0;
      continue;
    }
    const color = colors[band - 1];
    out[i] = color[0];
    out[i + 1] = color[1];
    out[i + 2] = color[2];
  }
}
