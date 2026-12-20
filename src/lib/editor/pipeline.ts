import { getPalettePreset } from "@/lib/palettes";
import { ditherCmyk, inkMasks } from "./cmyk";
import { linearLuminance } from "./color";
import { blueNoiseMatrix, dither } from "./dither";
import { applyFilters } from "./filters";
import { ditherToPalette, extractPalette } from "./palette-dither";
import {
  clonePixels,
  createPixels,
  binaryAlpha,
  luminance,
  transparentMask,
  type Pixels,
} from "./pixels";
import {
  inkList,
  separateBands,
  separateBits,
  separatePalette,
  type Separation,
} from "./plates";
import { resizeArea } from "./resize";
import {
  DEFAULT_SEED,
  dotsAreInk,
  hasActiveFilters,
  processedSize,
  type EditorSettings,
} from "./settings";
import { toneBands, toneMap } from "./tone-mapping";

export type RenderResult = {
  /**
   * The rendered image at its native (processing) resolution. With a scale
   * below 1 it is smaller than the source; display and export enlarge it
   * nearest-neighbor.
   */
  pixels: Pixels;
  /** Colors actually used in palette mode (resolved for "extracted"). */
  palette: string[] | null;
};

export type RenderOptions = {
  dither: boolean;
  /**
   * Palette to use in palette mode instead of resolving it from `source`,
   * so every frame of an animation shares the same colors.
   */
  palette?: string[];
  /**
   * Keeps the stages before the dither (downscale, then filters) for the
   * next render of the same frame: a change to the dither alone skips them.
   */
  stages?: StageCache;
};

/** Intermediate images of the pipeline, kept between renders. */
export type StageCache = {
  /**
   * The image of stage `key` for `source` (compared by identity), computed
   * on a miss. Shared between renders: never write into it.
   */
  get(source: Pixels, key: string, compute: () => Pixels): Pixels;
  clear(): void;
};

/**
 * A stage cache holding at most `budget` bytes of images, the least
 * recently used dropped first.
 */
export function createStageCache(budget: number): StageCache {
  const entries = new Map<string, Pixels>();
  const ids = new WeakMap<Pixels, number>();
  let nextId = 1;
  let bytes = 0;
  return {
    get(source, key, compute) {
      let id = ids.get(source);
      if (id === undefined) ids.set(source, (id = nextId++));
      const name = `${id} ${key}`;
      const hit = entries.get(name);
      if (hit) {
        // Most recently used last.
        entries.delete(name);
        entries.set(name, hit);
        return hit;
      }
      const image = compute();
      const size = image.data.byteLength;
      if (size > budget) return image;
      entries.set(name, image);
      bytes += size;
      for (const [oldest, old] of entries) {
        if (bytes <= budget) break;
        entries.delete(oldest);
        bytes -= old.data.byteLength;
      }
      return image;
    },
    clear() {
      entries.clear();
      bytes = 0;
    },
  };
}

/**
 * The full image pipeline, as a pure function:
 *
 *   source → (downscale) → filters → dither (mono + tone map | palette | CMYK)
 *
 * Without `dither`, only the filters are applied.
 */
export function renderPixels(
  source: Pixels,
  settings: EditorSettings,
  { dither: shouldDither, palette: fixedPalette, stages }: RenderOptions,
): RenderResult {
  let pixels = prepare(source, settings, shouldDither, stages);

  if (!shouldDither) {
    // The caller owns the result: not the cached stage.
    return { pixels: stages ? clonePixels(pixels) : pixels, palette: null };
  }

  if (settings.color.mode === "cmyk") {
    return { pixels: ditherCmyk(pixels, settings), palette: null };
  }

  if (settings.color.mode === "palette") {
    const palette = fixedPalette ?? resolvePalette(pixels, settings);
    return { pixels: paletteDither(pixels, settings, palette), palette };
  }

  const { bits, gray } = monoDither(pixels, settings);
  const out = createPixels(pixels.width, pixels.height);
  toneMap(bits, gray, pixels.data, out.data, pixels.width, settings);
  pixels = out;
  return { pixels, palette: null };
}

/** The palette dither of an image the pipeline prepared. */
function paletteDither(
  pixels: Pixels,
  settings: EditorSettings,
  palette: string[],
) {
  return ditherToPalette(
    pixels,
    settings.algorithm,
    palette,
    settings.color.match,
    settings.diffusion,
    settings.screen,
    { scan: settings.scan, seed: settings.seed, linear: settings.linear },
  );
}

/**
 * The 1-bit dither of an image the pipeline prepared, and the gray the tone
 * bands follow: the gray as it looks, while the dither, in linear light,
 * follows the light itself.
 */
function monoDither(pixels: Pixels, settings: EditorSettings) {
  const gray = luminance(pixels);
  const bits = dither(
    settings.linear ? linearLuminance(pixels) : gray,
    pixels.width,
    pixels.height,
    settings.algorithm,
    settings.diffusion,
    // Screen dots take the shape of whatever the tone map draws as dots.
    { ...settings.screen, light: !dotsAreInk(settings) },
    0,
    transparentMask(pixels),
    { threshold: settings.threshold, scan: settings.scan, seed: settings.seed },
  );
  return { bits, gray };
}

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

  if (settings.color.mode === "cmyk") {
    return {
      separation: separateBits(
        inkMasks(pixels, settings),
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

  const { bits, gray } = monoDither(pixels, settings);
  return {
    separation: separateBands(
      toneBands(bits, gray, width, settings),
      width,
      height,
      inkList(settings, null),
      cutout,
    ),
    palette: null,
    pixels,
  };
}

/**
 * Downscale, filters and (when dithering) binary alpha: what the dither step
 * sees. With `stages`, each stage is cached and the result may be shared:
 * never write into it.
 */
function prepare(
  source: Pixels,
  settings: EditorSettings,
  dither: boolean,
  stages?: StageCache,
): Pixels {
  const size = processedSize(source, settings.scale);
  const downscale = dither && settings.scale < 1;
  const filters = hasActiveFilters(settings.filters) ? settings.filters : null;
  // The seed only shows through the noise filter, whose grain before seeds
  // could be rerolled (seed 1) stays the default's.
  const seed =
    filters && filters.noise > 0
      ? settings.seed === DEFAULT_SEED
        ? 1
        : settings.seed
      : 0;
  // Partial alpha becomes a blue-noise stipple; "None" draws no pattern, so
  // it cuts alpha at half.
  const alpha = !dither
    ? "keep"
    : settings.algorithm === "none"
      ? "cut"
      : "stipple";
  const resized = () => resizeArea(source, size.width, size.height);
  const compute = () => {
    const base = !downscale
      ? source
      : stages
        ? stages.get(source, `resize ${size.width}x${size.height}`, resized)
        : resized();
    // Filters and alpha write in place: never into the source or a stage
    // someone else may share.
    const pixels = base === source || stages ? clonePixels(base) : base;
    if (filters) applyFilters(pixels, filters, seed);
    if (alpha !== "keep") {
      binaryAlpha(pixels, alpha === "cut" ? null : blueNoiseMatrix);
    }
    return pixels;
  };
  if (!stages) return compute();
  const key = JSON.stringify([
    size.width,
    size.height,
    downscale,
    filters,
    seed,
  ]);
  return stages.get(source, `${key} ${alpha}`, compute);
}

/** Frames "From image" extracts an animation's palette from, at most. */
const PALETTE_SAMPLE_FRAMES = 16;

/**
 * The one palette every frame of an animation is dithered to, or undefined
 * outside palette mode. "From image" extracts it from a montage of up to
 * {@link PALETTE_SAMPLE_FRAMES} evenly spaced frames, so colors that only
 * appear later in the animation still get a slot.
 */
export function resolveAnimationPalette(
  frames: Pixels[],
  settings: EditorSettings,
  stages?: StageCache,
): string[] | undefined {
  if (settings.color.mode !== "palette") return undefined;
  // Presets and custom palettes don't depend on the pixels.
  if (settings.color.palette !== "extracted") {
    return resolvePalette(frames[0], settings);
  }
  const count = Math.min(PALETTE_SAMPLE_FRAMES, frames.length);
  const sampled = Array.from({ length: count }, (_, i) =>
    prepare(
      frames[Math.floor((i * frames.length) / count)],
      settings,
      true,
      stages,
    ),
  );
  const { width, height } = sampled[0];
  const montage = createPixels(width, height * count);
  sampled.forEach((frame, i) =>
    montage.data.set(frame.data, i * frame.data.length),
  );
  return resolvePalette(montage, settings);
}

/**
 * Renders every frame of an animation with one shared palette. The worker
 * renders frame by frame instead (to report progress and stop early); this
 * is the same result in one call.
 */
export function renderAnimation(
  frames: Pixels[],
  settings: EditorSettings,
  { dither }: { dither: boolean },
  onFrame?: (index: number, result: RenderResult) => void,
): { frames: Pixels[]; palette: string[] | null } {
  const palette = dither
    ? resolveAnimationPalette(frames, settings)
    : undefined;
  const out = frames.map((frame, index) => {
    const result = renderPixels(frame, settings, { dither, palette });
    onFrame?.(index, result);
    return result.pixels;
  });
  return { frames: out, palette: palette ?? null };
}

/**
 * Palettes extracted from an image, by its pixels (compared by identity) and
 * color count: a stage from the cache is the same object every render, so
 * changing only the dither doesn't extract again.
 */
const extracted = new WeakMap<Pixels, Map<number, string[]>>();

function resolvePalette(pixels: Pixels, { color }: EditorSettings): string[] {
  if (color.palette === "extracted") {
    let byCount = extracted.get(pixels);
    if (!byCount) extracted.set(pixels, (byCount = new Map()));
    let colors = byCount.get(color.extractCount);
    if (!colors) {
      colors = extractPalette(pixels, color.extractCount);
      byCount.set(color.extractCount, colors);
    }
    return colors;
  }
  if (color.palette === "custom") return color.custom;
  return [...getPalettePreset(color.palette)!.colors];
}
