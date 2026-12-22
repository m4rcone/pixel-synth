import { getPalettePreset } from "@/lib/palettes";
import { cellGray, cellsText, grayCells } from "./ascii";
import { inkMasks, overprint } from "./cmyk";
import { linearLuminance } from "./color";
import { blueNoiseMatrix, diffusesError, dither, getMethod } from "./dither";
import { applyFilters, invertPixels, knockOut } from "./filters";
import { inkList, processInks } from "./inks";
import { inkOffsets, printShifted, shiftMasks } from "./misregister";
import { ditherToPalette, extractPalette } from "./palette-dither";
import {
  clonePixels,
  createPixels,
  binaryAlpha,
  hexToRgb,
  luminance,
  transparentMask,
  type Pixels,
} from "./pixels";
import { resizeArea } from "./resize";
import {
  DEFAULT_SEED,
  dotsAreInk,
  hasActiveFilters,
  processedSize,
  renderSize,
  type EditorSettings,
} from "./settings";
import {
  continueTile,
  mirrorQuarter,
  mirrorTile,
  stitchTile,
  stitchTilePixels,
  TILE_MARGIN,
} from "./tile";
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
 *   source → (downscale, tile) → filters → (negative, knockout) → dither
 *   (mono + tone map | palette | CMYK | RGB) → (misregistration)
 *
 * Without `dither`, it stops before the dither, at the image's own size.
 */
export function renderPixels(
  source: Pixels,
  settings: EditorSettings,
  { dither: shouldDither, palette: fixedPalette, stages }: RenderOptions,
): RenderResult {
  const pixels = prepare(source, settings, shouldDither, stages);

  if (!shouldDither) {
    // The caller owns the result: not the cached stage.
    return { pixels: stages ? clonePixels(pixels) : pixels, palette: null };
  }

  const { width, height } = pixels;
  const wrap = settings.tile !== "off";

  const process = processInks(settings.color.mode);
  if (process) {
    let masks = inkDither(pixels, settings);
    const offsets = inkOffsets(
      process.length,
      settings.misregister,
      settings.seed,
    );
    if (offsets.length) {
      // No ink comes from the pixels that aren't there.
      const cutout = transparentMask(pixels);
      if (cutout) masks = masks.map((mask, p) => (cutout[p] ? 0 : mask));
      masks = shiftMasks(masks, width, height, offsets, wrap);
    }
    return {
      pixels: overprint(masks, pixels, settings.color.mode === "rgb"),
      palette: null,
    };
  }

  if (settings.color.mode === "palette") {
    const palette = fixedPalette ?? resolvePalette(pixels, settings);
    const rendered = paletteDither(pixels, settings, palette);
    const { paper, blend, inks } = inkList(settings, palette);
    const offsets = inkOffsets(
      inks.length,
      settings.misregister,
      settings.seed,
    );
    if (!offsets.length) return { pixels: rendered, palette };
    // From a packed RGB to its ink; the paper's color stays 0.
    const inkOf = new Map<number, number>();
    const colors = inks.map((ink, n) => {
      const color = hexToRgb(ink.color);
      inkOf.set((color[0] << 16) | (color[1] << 8) | color[2], n + 1);
      return color;
    });
    const plate = new Uint16Array(width * height);
    const { data } = rendered;
    for (let p = 0, i = 0; p < plate.length; p++, i += 4) {
      plate[p] =
        inkOf.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) ?? 0;
    }
    return {
      pixels: printShifted(
        plate,
        width,
        height,
        colors,
        paper ? hexToRgb(paper) : null,
        blend,
        offsets,
        wrap,
        transparentMask(pixels),
      ),
      palette,
    };
  }

  const { bits, gray, blend } = monoDither(pixels, settings);
  const offsets = inkOffsets(
    settings.colorCount,
    settings.misregister,
    settings.seed,
  );
  if (offsets.length) {
    const list = inkList(settings, null);
    return {
      pixels: printShifted(
        toneBands(bits, gray, width, settings, blend),
        width,
        height,
        list.inks.map((ink) => hexToRgb(ink.color)),
        list.paper ? hexToRgb(list.paper) : null,
        list.blend,
        offsets,
        wrap,
        transparentMask(pixels),
      ),
      palette: null,
    };
  }
  const out = createPixels(width, height);
  toneMap(bits, gray, pixels.data, out.data, width, settings, blend);
  return { pixels: out, palette: null };
}

/**
 * How far an image is continued past its edges for the dither: on a
 * repeating tile, error diffusion needs the error the neighboring tiles
 * would send in (see `tile.ts`).
 */
const tileMargin = (settings: EditorSettings) =>
  settings.tile !== "off" && diffusesError(getMethod(settings.algorithm))
    ? TILE_MARGIN
    : 0;

/**
 * Rows the inks' error diffusion runs over before the image. An even
 * number: a serpentine scan still starts the image from the left.
 */
const LEAD_IN = 32;

/** The image under `rows` more of it, mirrored at its top edge. */
function mirrorAbove(pixels: Pixels, rows: number): Pixels {
  const { data, width, height } = pixels;
  const out = createPixels(width, height + rows);
  const stride = width * 4;
  for (let away = 0; away < rows; away++) {
    // Back and forth over an image with fewer rows than that.
    const step = away % (2 * height);
    const row = step < height ? step : 2 * height - 1 - step;
    const from = row * stride;
    out.data.set(
      data.subarray(from, from + stride),
      (rows - 1 - away) * stride,
    );
  }
  out.data.set(data, rows * stride);
  return out;
}

/**
 * The inks of an image the pipeline prepared, in CMYK, or its lights in
 * RGB: a bit mask per pixel (see `inkMasks`).
 *
 * Error diffusion prints nothing until enough error has gathered. In 1-bit
 * that is how the classic algorithms begin; here every ink is a light tone
 * and none would print along the top, a white strip. So the inks start
 * above the image, over its own rows mirrored, and arrive settled.
 */
export function inkDither(pixels: Pixels, settings: EditorSettings) {
  const { width, height } = pixels;
  const margin = tileMargin(settings);
  if (margin) {
    const masks = inkMasks(continueTile(pixels, margin), settings);
    return stitchTile(masks, width, height, margin);
  }
  if (getMethod(settings.algorithm).kind !== "diffusion") {
    return inkMasks(pixels, settings);
  }
  return inkMasks(mirrorAbove(pixels, LEAD_IN), settings).slice(
    LEAD_IN * width,
  );
}

/** The palette dither of an image the pipeline prepared. */
export function paletteDither(
  pixels: Pixels,
  settings: EditorSettings,
  palette: string[],
) {
  const margin = tileMargin(settings);
  const rendered = ditherToPalette(
    margin ? continueTile(pixels, margin) : pixels,
    settings.algorithm,
    palette,
    settings.color.match,
    settings.diffusion,
    settings.screen,
    {
      scan: settings.scan,
      seed: settings.seed,
      linear: settings.linear,
      ascii: settings.ascii,
      wrap: settings.tile !== "off",
    },
  );
  return margin
    ? stitchTilePixels(rendered, pixels.width, pixels.height, margin)
    : rendered;
}

/**
 * The 1-bit dither of an image the pipeline prepared, and the gray the tone
 * bands follow: the gray as it looks, while the dither, in linear light,
 * follows the light itself. ASCII's bands follow each cell's gray, without
 * blending (`blend`), so a character is one color.
 */
export function monoDither(pixels: Pixels, settings: EditorSettings) {
  const { width, height } = pixels;
  const gray = luminance(pixels);
  const transparent = transparentMask(pixels);
  const margin = tileMargin(settings);
  const image = margin ? continueTile(pixels, margin) : pixels;
  const dithered = dither(
    settings.linear ? linearLuminance(image) : margin ? luminance(image) : gray,
    image.width,
    image.height,
    settings.algorithm,
    settings.diffusion,
    // Screen dots take the shape of whatever the tone map draws as dots.
    { ...settings.screen, light: !dotsAreInk(settings) },
    0,
    margin ? transparentMask(image) : transparent,
    {
      threshold: settings.threshold,
      scan: settings.scan,
      seed: settings.seed,
      ascii: settings.ascii,
      wrap: settings.tile !== "off",
    },
  );
  const bits = margin ? stitchTile(dithered, width, height, margin) : dithered;
  if (getMethod(settings.algorithm).kind !== "ascii") {
    return { bits, gray, blend: true };
  }
  return {
    bits,
    gray: cellGray(gray, width, height, settings.ascii.size, transparent),
    blend: false,
  };
}

/**
 * The characters of an ASCII render as text, a line per row: each cell's
 * character by its brightness, heavier for light where the render draws
 * light characters (1-bit with dots lighter than the background, a palette
 * unless `ascii.dark`, RGB's lights) and for dark elsewhere. In 1-bit, the
 * very characters of the image.
 */
export function renderText(
  source: Pixels,
  settings: EditorSettings,
  stages?: StageCache,
): string {
  const method = getMethod(settings.algorithm);
  if (method.kind !== "ascii") throw new Error("Not ASCII");
  const pixels = prepare(source, settings, true, stages);
  const { mode } = settings.color;
  return cellsText(
    grayCells(
      settings.linear ? linearLuminance(pixels) : luminance(pixels),
      pixels.width,
      pixels.height,
      { ...settings.ascii, outline: method.outline },
      {
        light:
          mode === "mono"
            ? !dotsAreInk(settings)
            : mode === "rgb" || (mode === "palette" && !settings.ascii.dark),
        bias: mode === "palette" ? 0 : settings.threshold - 128,
        wrap: settings.tile !== "off",
      },
      transparentMask(pixels),
    ),
  );
}

/**
 * Downscale, filters, the negative, the knockout and (when dithering) binary
 * alpha: what the dither step sees. A repeating tile comes at the size its
 * pattern fits (`renderSize`), mirrored into four copies if asked, and its
 * filters go around its edges. The knockout comes last, over the image as
 * adjusted: what would print in its color is what it cuts. With `stages`,
 * each stage is cached and the result may be shared: never write into it.
 */
export function prepare(
  source: Pixels,
  settings: EditorSettings,
  dither: boolean,
  stages?: StageCache,
): Pixels {
  // What isn't dithered isn't a tile either: the image as it came.
  const tile = dither ? settings.tile : "off";
  const size =
    tile === "off"
      ? processedSize(source, settings.scale)
      : renderSize(source, settings);
  const downscale =
    dither &&
    (settings.scale < 1 ||
      tile === "mirror" ||
      size.width !== source.width ||
      size.height !== source.height);
  const filters = hasActiveFilters(settings.filters) ? settings.filters : null;
  const knockout = settings.knockout.enabled ? settings.knockout : null;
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
  const resized = () =>
    tile === "mirror"
      ? mirrorTile(
          resizeArea(
            source,
            mirrorQuarter(size.width),
            mirrorQuarter(size.height),
          ),
          size.width,
          size.height,
        )
      : resizeArea(source, size.width, size.height);
  const shape = `${size.width}x${size.height}${tile === "mirror" ? " mirror" : ""}`;
  const compute = () => {
    const base = !downscale
      ? source
      : stages
        ? stages.get(source, `resize ${shape}`, resized)
        : resized();
    // Filters and alpha write in place: never into the source or a stage
    // someone else may share.
    const pixels = base === source || stages ? clonePixels(base) : base;
    if (filters) applyFilters(pixels, filters, seed, tile !== "off");
    if (settings.invert) invertPixels(pixels);
    // The soft edge of the cut becomes dots with the rest of the alpha.
    if (knockout) knockOut(pixels, knockout);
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
    tile,
    settings.invert,
    knockout,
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

export function resolvePalette(
  pixels: Pixels,
  { color }: EditorSettings,
): string[] {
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
