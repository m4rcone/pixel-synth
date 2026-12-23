import type { PaletteMatch } from "@/lib/palettes";
import { asciiToPalette } from "./ascii";
import {
  linearLuminance,
  linearRgb,
  linearToOklab,
  oklabDistance,
  oklabToSrgb,
  relativeLuminance,
  SRGB_TO_LINEAR,
  srgb8,
  srgbToOklab,
  type Oklab,
} from "./color";
import type { Quantizer } from "./diffuse";
import { diffusesError, diffuseWith, getMethod, screenSpot } from "./dither";
import {
  createPixels,
  createRandom,
  hexToRgb,
  luma,
  luminance,
  transparentMask,
  type Pixels,
  type Rgb,
} from "./pixels";
import { screenThreshold, warpedScreenThreshold } from "./screen";
import {
  DEFAULT_SEED,
  DEFAULT_SETTINGS,
  type AsciiSettings,
  type DitherChoice,
  type ScanOrder,
  type ScreenSettings,
} from "./settings";

/** How a palette dither runs, beyond the algorithm. */
export type PaletteOptions = {
  scan?: ScanOrder;
  /** Seed of random dither. */
  seed?: number;
  /** Dither in linear light (see `EditorSettings.linear`). */
  linear?: boolean;
  /** The characters of the ASCII algorithms. */
  ascii?: AsciiSettings;
  /**
   * The image is a repeating tile: screens close on it, and what a method
   * reads around a pixel goes around the edges (see `DitherOptions.wrap`).
   */
  wrap?: boolean;
};

type Method = ReturnType<typeof getMethod>;

/**
 * Dithers an image to a fixed palette.
 *
 * - `match: "color"` diffuses error per RGB channel and picks the
 *   perceptually nearest color (in OKLab).
 * - `match: "brightness"` sorts the palette dark → light, spreads it evenly
 *   over 0–255 and dithers the luminance along that ramp. In linear light,
 *   the colors sit at their real luminances, stretched over the same range.
 *
 * Knoll and Yliluoma lay out mixes of palette colors with their matrix.
 * Halftone screens draw darker dots between each pair of neighboring colors.
 * The ASCII algorithms give every cell two colors (see `asciiToPalette`).
 * Alpha is copied from the source; error diffusion skips transparent pixels.
 */
export function ditherToPalette(
  src: Pixels,
  algorithm: DitherChoice,
  colors: readonly string[],
  match: PaletteMatch,
  diffusion = 1,
  screen: ScreenSettings = DEFAULT_SETTINGS.screen,
  options: PaletteOptions = {},
): Pixels {
  const palette = colors.map(hexToRgb);
  const out = createPixels(src.width, src.height);
  const method = getMethod(algorithm);
  const { indices, order } =
    method.kind === "ascii"
      ? {
          indices: asciiToPalette(
            src,
            palette,
            match,
            {
              ...(options.ascii ?? DEFAULT_SETTINGS.ascii),
              outline: method.outline,
            },
            !!options.linear,
            transparentMask(src),
            !!options.wrap,
          ),
          order: palette,
        }
      : match === "brightness"
        ? ditherRamp(src, method, palette, diffusion, screen, options)
        : {
            indices: ditherColor(
              src,
              method,
              palette,
              diffusion,
              screen,
              options,
            ),
            order: palette,
          };

  for (let p = 0, i = 0; p < indices.length; p++, i += 4) {
    const [r, g, b] = order[indices[p]];
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = b;
    out.data[i + 3] = src.data[i + 3];
  }
  return out;
}

/** Index into the ramp (`order`, dark to light) for every pixel. */
function ditherRamp(
  src: Pixels,
  method: Method,
  palette: Rgb[],
  diffusion: number,
  screen: ScreenSettings,
  {
    scan = "auto",
    seed = DEFAULT_SEED,
    linear = false,
    wrap = false,
  }: PaletteOptions,
): { indices: Uint8Array; order: Rgb[] } {
  const { width, height } = src;
  const count = palette.length;
  const out = new Uint8Array(width * height);
  const brightness = linear ? relativeLuminance : luma;
  const order = [...palette].sort((a, b) => brightness(a) - brightness(b));
  // A single color (e.g. extracted from a flat image) needs no dithering.
  if (count < 2) return { indices: out, order };

  // Evenly spread levels (null), or the colors' real luminances.
  const step = 255 / (count - 1);
  let levels: Float64Array | null = null;
  if (linear) {
    const light = order.map(relativeLuminance);
    const min = light[0];
    const range = light[count - 1] - min;
    if (range > 0) {
      levels = Float64Array.from(light, (y) => ((y - min) / range) * 255);
    }
  }
  const levelOf = (index: number) => (levels ? levels[index] : index * step);
  const quantize = (v: number) =>
    Math.min(count - 1, Math.max(0, Math.round(v / step)));
  /** The ramp step a value falls in: its lower level's index. */
  const lowerIndex = (v: number) => {
    if (!levels) return Math.min(count - 2, Math.max(0, Math.floor(v / step)));
    let lo = 0;
    let hi = count - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (levels[mid] <= v) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const nearestIndex = (v: number) => {
    if (!levels) return quantize(v);
    const lo = lowerIndex(v);
    return v - levels[lo] < levels[lo + 1] - v ? lo : lo + 1;
  };
  const gray = linear ? linearLuminance(src) : luminance(src);

  if (diffusesError(method)) {
    const transparent = transparentMask(src);
    // Ostromoukhov's weights follow where the pixel sits in its step.
    const original =
      method.kind === "diffusion" && method.variable && gray.slice();
    const q: Quantizer = {
      channels: 1,
      buffer: gray,
      pick(p, value, level) {
        // Clamped, as color matching is: error past the ends of the ramp
        // would only push further past them.
        const v = value[0] < 0 ? 0 : value[0] > 255 ? 255 : value[0];
        value[0] = v;
        const index = nearestIndex(v);
        out[p] = index;
        level[0] = levelOf(index);
      },
    };
    diffuseWith(method, q, width, height, {
      diffusion,
      scan,
      transparent,
      levelOf: (p) => {
        const v = original ? original[p] : 0;
        const lo = lowerIndex(v);
        const span = levelOf(lo + 1) - levelOf(lo);
        return span > 0 ? ((v - levelOf(lo)) / span) * 255 : 0;
      },
    });
    return { indices: out, order };
  }

  const offset = thresholdOffsets(method, src, screen, seed, wrap);
  if (!levels) {
    for (let p = 0; p < out.length; p++) {
      out[p] = quantize(gray[p] + offset(p) * step);
    }
    return { indices: out, order };
  }
  // Uneven levels: the share of the way to the next level against the
  // threshold.
  for (let p = 0; p < out.length; p++) {
    const v = gray[p];
    if (v <= levels[0]) continue;
    if (v >= levels[count - 1]) {
      out[p] = count - 1;
      continue;
    }
    const lo = lowerIndex(v);
    const share = (v - levels[lo]) / (levels[lo + 1] - levels[lo]);
    out[p] = share + offset(p) >= 0.5 ? lo + 1 : lo;
  }
  return { indices: out, order };
}

/** Index into the palette (original order) for every pixel. */
function ditherColor(
  src: Pixels,
  method: Method,
  palette: Rgb[],
  diffusion: number,
  screen: ScreenSettings,
  {
    scan = "auto",
    seed = DEFAULT_SEED,
    linear = false,
    wrap = false,
  }: PaletteOptions,
): Uint8Array {
  const { width, height, data } = src;
  const size = width * height;
  const out = new Uint8Array(size);
  const nearest = createNearest(palette, linear);
  // The palette, and every channel value, on the scale dithered on.
  const levels = linear ? palette.map(linearRgb) : palette;
  const channel = linear
    ? Float64Array.from(SRGB_TO_LINEAR, (light) => light * 255)
    : null;

  if (diffusesError(method)) {
    const buffer = new Float32Array(size * 3);
    for (let p = 0; p < size; p++) {
      for (let c = 0; c < 3; c++) {
        const v = data[p * 4 + c];
        buffer[p * 3 + c] = channel ? channel[v] : v;
      }
    }
    const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
    const q: Quantizer = {
      channels: 3,
      buffer,
      pick(p, value, level) {
        // Clamping before matching keeps accumulated error from running
        // away when the palette can't reach a color (e.g. no pure white).
        value[0] = clamp(value[0]);
        value[1] = clamp(value[1]);
        value[2] = clamp(value[2]);
        const index = nearest(value[0], value[1], value[2]);
        const color = levels[index];
        level[0] = color[0];
        level[1] = color[1];
        level[2] = color[2];
        out[p] = index;
      },
    };
    const gray =
      method.kind === "diffusion" && method.variable
        ? linear
          ? linearLuminance(src)
          : luminance(src)
        : null;
    diffuseWith(method, q, width, height, {
      diffusion,
      scan,
      transparent: transparentMask(src),
      levelOf: (p) => (gray ? gray[p] : 0),
    });
    return out;
  }

  if (method.kind === "ordered" && method.mix === "knoll") {
    return knoll(src, method.matrix().ranks, palette, levels, nearest, linear);
  }
  if (method.kind === "ordered" && method.mix === "yliluoma") {
    return yliluoma(src, method.matrix().ranks, palette, levels, linear);
  }

  // Threshold methods nudge every channel by the same amount; the spread
  // shrinks as the palette gets denser.
  const spread = 255 / Math.sqrt(palette.length);
  const offset = thresholdOffsets(method, src, screen, seed, wrap);
  for (let p = 0; p < size; p++) {
    const t = offset(p) * spread;
    const i = p * 4;
    out[p] = channel
      ? nearest(
          channel[data[i]] + t,
          channel[data[i + 1]] + t,
          channel[data[i + 2]] + t,
        )
      : nearest(data[i] + t, data[i + 1] + t, data[i + 2] + t);
  }
  return out;
}

/** Colors on a 6-bit-per-channel grid: what mixes are worked out for. */
const MIX_BINS = 64 * 64 * 64;
const mixBin = (data: Uint8ClampedArray, i: number) =>
  ((data[i] >> 2) << 12) | ((data[i + 1] >> 2) << 6) | (data[i + 2] >> 2);
/** The 8-bit sRGB color at the center of a bin. */
const binColor = (bin: number): Rgb => [
  ((bin >> 12) << 2) + 2,
  (((bin >> 6) & 63) << 2) + 2,
  ((bin & 63) << 2) + 2,
];

/** Colors in a Knoll mix: one per cell of its 4×4 matrix. */
const KNOLL_MIX = 16;

/**
 * Thomas Knoll's pattern dithering (Adobe, 1999): for each color, 16
 * palette colors whose average comes closest to it, picked one by one with
 * the error so far added in, then sorted dark to light. The matrix rank of
 * each pixel picks one of them. Mixes are worked out once per color (on a
 * 6-bit grid).
 */
function knoll(
  src: Pixels,
  ranks: Uint16Array,
  palette: Rgb[],
  levels: Rgb[],
  nearest: (r: number, g: number, b: number) => number,
  linear: boolean,
): Uint8Array {
  const { width, height, data } = src;
  const out = new Uint8Array(width * height);
  const brightness = linear ? relativeLuminance : luma;
  const rank = new Float64Array(palette.length);
  palette
    .map((color, index) => ({ index, key: brightness(color) }))
    .sort((a, b) => a.key - b.key)
    .forEach(({ index }, position) => (rank[index] = position));
  const mixes = new Uint8Array(MIX_BINS * KNOLL_MIX);
  const ready = new Uint8Array(MIX_BINS);
  const mix = new Uint8Array(KNOLL_MIX);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

  const plan = (bin: number) => {
    const [r, g, b] = binColor(bin);
    const goal = linear ? linearRgb([r, g, b]) : [r, g, b];
    let er = 0;
    let eg = 0;
    let eb = 0;
    for (let k = 0; k < KNOLL_MIX; k++) {
      const index = nearest(
        clamp(goal[0] + er),
        clamp(goal[1] + eg),
        clamp(goal[2] + eb),
      );
      mix[k] = index;
      const color = levels[index];
      er += goal[0] - color[0];
      eg += goal[1] - color[1];
      eb += goal[2] - color[2];
    }
    // Dark to light, so the matrix spreads the darker colors like a gray.
    mix.sort((a, b) => rank[a] - rank[b]);
    mixes.set(mix, bin * KNOLL_MIX);
    ready[bin] = 1;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const bin = mixBin(data, p * 4);
      if (!ready[bin]) plan(bin);
      out[p] = mixes[bin * KNOLL_MIX + ranks[(y & 3) * 4 + (x & 3)]];
    }
  }
  return out;
}

/** Steps of a Yliluoma mix: one per cell of its 8×8 matrix. */
const YLILUOMA_STEPS = 64;
/**
 * Palette colors (nearest first) a Yliluoma mix starts from; the other
 * color of the pair can be any.
 */
const YLILUOMA_CANDIDATES = 6;
/** How much a mix of far-apart colors is penalized (Yliluoma's 0.1). */
const YLILUOMA_SPREAD = 0.1;

/**
 * Joel Yliluoma's ordered dithering for arbitrary palettes (algorithm 1):
 * for each color, the two palette colors and the share of the second
 * (in 64ths) whose mix looks closest, with a penalty for mixing colors far
 * apart, which would read as noise. The 8×8 matrix rank of each pixel
 * decides which of the two it shows. Mixes are worked out once per color
 * (on a 6-bit grid), among the colors nearest to it.
 */
function yliluoma(
  src: Pixels,
  ranks: Uint16Array,
  palette: Rgb[],
  levels: Rgb[],
  linear: boolean,
): Uint8Array {
  const { width, height, data } = src;
  const out = new Uint8Array(width * height);
  const labs = palette.map(srgbToOklab);
  const first = new Uint8Array(MIX_BINS);
  const second = new Uint8Array(MIX_BINS);
  const share = new Uint8Array(MIX_BINS);
  const ready = new Uint8Array(MIX_BINS);
  const count = Math.min(palette.length, YLILUOMA_CANDIDATES);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  /** OKLab of a mix, given on the scale dithered on. */
  const mixLab = (r: number, g: number, b: number): Oklab =>
    linear
      ? linearToOklab(r / 255, g / 255, b / 255)
      : linearToOklab(
          SRGB_TO_LINEAR[clamp(r)],
          SRGB_TO_LINEAR[clamp(g)],
          SRGB_TO_LINEAR[clamp(b)],
        );
  // How different every two palette colors are.
  const size = palette.length;
  const apart = new Float64Array(size * size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      apart[i * size + j] = oklabDistance(labs[i], labs[j]);
    }
  }
  // The best two pairs found, and the nearest colors, nearest first.
  const pairs = { a: [0, 0], b: [0, 0], steps: [0, 0], score: [0, 0] };
  const near = new Int32Array(count);
  const nearDistance = new Float64Array(count);

  const plan = (bin: number) => {
    const color = binColor(bin);
    const target = srgbToOklab(color);
    const goal = linear ? linearRgb(color) : color;
    nearDistance.fill(Infinity);
    for (let index = 0; index < size; index++) {
      const distance = oklabDistance(target, labs[index]);
      if (distance >= nearDistance[count - 1]) continue;
      let k = count - 1;
      for (; k > 0 && nearDistance[k - 1] > distance; k--) {
        nearDistance[k] = nearDistance[k - 1];
        near[k] = near[k - 1];
      }
      nearDistance[k] = distance;
      near[k] = index;
    }
    const score = (i: number, j: number, s: number) => {
      const from = levels[i];
      const to = levels[j];
      const t = s / YLILUOMA_STEPS;
      return (
        oklabDistance(
          target,
          mixLab(
            from[0] + (to[0] - from[0]) * t,
            from[1] + (to[1] - from[1]) * t,
            from[2] + (to[2] - from[2]) * t,
          ),
        ) +
        YLILUOMA_SPREAD * (Math.abs(t - 0.5) + 0.5) * apart[i * size + j]
      );
    };
    // The nearest color alone, then every pair with one of the nearest
    // colors: the best partner can be far (a mid-gray between a dark and a
    // light gray, with nothing in between).
    pairs.a.fill(near[0]);
    pairs.b.fill(near[0]);
    pairs.steps.fill(0);
    pairs.score.fill(nearDistance[0]);
    for (const i of near) {
      const from = levels[i];
      for (let j = 0; j < size; j++) {
        // The penalty alone, at its smallest (an even mix), already loses.
        if (YLILUOMA_SPREAD * 0.5 * apart[i * size + j] >= pairs.score[1]) {
          continue;
        }
        const to = levels[j];
        const d0 = to[0] - from[0];
        const d1 = to[1] - from[1];
        const d2 = to[2] - from[2];
        const length = d0 * d0 + d1 * d1 + d2 * d2;
        if (length === 0) continue;
        // The share where the mix passes closest to the goal.
        const along =
          ((goal[0] - from[0]) * d0 +
            (goal[1] - from[1]) * d1 +
            (goal[2] - from[2]) * d2) /
          length;
        if (along <= 0) continue; // i alone does better
        const steps = Math.round(Math.min(1, along) * YLILUOMA_STEPS);
        if (steps === 0) continue;
        const value = score(i, j, steps);
        if (value < pairs.score[0]) {
          pairs.a[1] = pairs.a[0];
          pairs.b[1] = pairs.b[0];
          pairs.steps[1] = pairs.steps[0];
          pairs.score[1] = pairs.score[0];
          pairs.a[0] = i;
          pairs.b[0] = j;
          pairs.steps[0] = steps;
          pairs.score[0] = value;
        } else if (value < pairs.score[1]) {
          pairs.a[1] = i;
          pairs.b[1] = j;
          pairs.steps[1] = steps;
          pairs.score[1] = value;
        }
      }
    }
    // The color difference isn't straight along the line: the best two
    // pairs try a step either side.
    let best = pairs.score[0];
    let a = pairs.a[0];
    let b = pairs.b[0];
    let steps = pairs.steps[0];
    for (let k = 0; k < 2; k++) {
      if (pairs.a[k] === pairs.b[k]) continue;
      for (const s of [pairs.steps[k] - 1, pairs.steps[k] + 1]) {
        if (s < 1 || s > YLILUOMA_STEPS) continue;
        const value = score(pairs.a[k], pairs.b[k], s);
        if (value < best) {
          best = value;
          a = pairs.a[k];
          b = pairs.b[k];
          steps = s;
        }
      }
      if (k === 0 && pairs.score[0] < best) best = pairs.score[0];
    }
    first[bin] = a;
    second[bin] = b;
    share[bin] = steps;
    ready[bin] = 1;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const bin = mixBin(data, p * 4);
      if (!ready[bin]) plan(bin);
      out[p] =
        ranks[(y & 7) * 8 + (x & 7)] < share[bin] ? second[bin] : first[bin];
    }
  }
  return out;
}

/**
 * Per-pixel threshold offset in [-0.5, 0.5) for ordered, screen, random and
 * none.
 */
function thresholdOffsets(
  method: Method,
  src: Pixels,
  screen: ScreenSettings,
  seed: number,
  wrap: boolean,
): (p: number) => number {
  const { width, height } = src;
  if (method.kind === "ordered") {
    const { size, ranks } = method.matrix();
    const levels = size * size;
    return (p) => {
      const x = p % width;
      const y = (p / width) | 0;
      return (ranks[(y % size) * size + (x % size)] + 0.5) / levels - 0.5;
    };
  }
  if (method.kind === "screen") {
    const spot = screenSpot(method, screen.shape);
    // Ink dots: the cell center rounds to the darker color first.
    const threshold =
      spot === "line" && (screen.displace > 0 || screen.wave > 0)
        ? warpedScreenThreshold(
            screen,
            spot,
            false,
            { gray: luminance(src), width, height },
            wrap,
          )
        : screenThreshold(screen, spot, false, wrap ? { width, height } : null);
    return (p) => 0.5 - threshold(p % width, (p / width) | 0);
  }
  if (method.kind === "random") {
    const random = createRandom(seed);
    return () => random() - 0.5;
  }
  return () => 0;
}

/**
 * Nearest palette color in OKLab, where distances follow how different
 * colors look. Takes sRGB values, or linear ones (on the 0–255 scale) with
 * `linear`. Matches are cached on a 5-bit-per-channel sRGB grid, each one
 * made for the center of its cell (so it never depends on which color
 * reached the cell first), which is exact enough for matching and makes
 * large images fast.
 */
export function createNearest(palette: Rgb[], linear = false) {
  const labs = palette.map(srgbToOklab);
  const cache = new Int16Array(32 * 32 * 32).fill(-1);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

  return (r: number, g: number, b: number) => {
    const sr = linear ? srgb8(r) : clamp(r);
    const sg = linear ? srgb8(g) : clamp(g);
    const sb = linear ? srgb8(b) : clamp(b);
    const key = ((sr >> 3) << 10) | ((sg >> 3) << 5) | (sb >> 3);
    const cached = cache[key];
    if (cached >= 0) return cached;

    const center = linearToOklab(
      SRGB_TO_LINEAR[((sr >> 3) << 3) + 4],
      SRGB_TO_LINEAR[((sg >> 3) << 3) + 4],
      SRGB_TO_LINEAR[((sb >> 3) << 3) + 4],
    );
    let best = 0;
    let bestDistance = Infinity;
    for (let k = 0; k < labs.length; k++) {
      const distance = oklabDistance(center, labs[k]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = k;
      }
    }
    cache[key] = best;
    return best;
  };
}

/** Pixels the extraction looks at, at most. */
const EXTRACT_SAMPLES = 20_000;
/** Rounds of k-means refining the median cut, at most. */
const EXTRACT_ROUNDS = 8;

/**
 * Extracts a palette from an image: median cut (repeatedly split the box of
 * colors with the widest channel range at its median), refined by k-means
 * in OKLab, so every color is the perceptual center of the pixels it
 * stands for. Works on a sample of opaque pixels: one at a random place in
 * every run of pixels, which, unlike a fixed stride, can't fall into step
 * with a regular pattern (the same sample every time). Returns colors
 * sorted dark → light.
 */
export function extractPalette(src: Pixels, count: number): string[] {
  const total = src.width * src.height;
  const stride = Math.max(1, Math.floor(total / EXTRACT_SAMPLES));
  const random = createRandom(1);
  const samples: Rgb[] = [];
  for (let start = 0; start < total; start += stride) {
    const p = Math.min(total - 1, start + Math.floor(random() * stride));
    const i = p * 4;
    if (src.data[i + 3] >= 128) {
      samples.push([src.data[i], src.data[i + 1], src.data[i + 2]]);
    }
  }
  if (samples.length === 0) return ["#000000", "#ffffff"];

  let boxes: Rgb[][] = [samples];
  while (boxes.length < count) {
    let widest = -1;
    let widestRange = 0;
    let widestChannel = 0;
    boxes.forEach((box, i) => {
      if (box.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let min = 255;
        let max = 0;
        for (const color of box) {
          if (color[c] < min) min = color[c];
          if (color[c] > max) max = color[c];
        }
        if (max - min > widestRange) {
          widestRange = max - min;
          widest = i;
          widestChannel = c;
        }
      }
    });
    if (widest < 0) break; // every box is a single color
    const box = boxes[widest].sort(
      (a, b) => a[widestChannel] - b[widestChannel],
    );
    const half = box.length >> 1;
    boxes = [
      ...boxes.slice(0, widest),
      box.slice(0, half),
      box.slice(half),
      ...boxes.slice(widest + 1),
    ];
  }

  const centers = kMeans(boxes);
  const toHex = (v: number) => v.toString(16).padStart(2, "0");
  const colors = centers
    .map(oklabToSrgb)
    .sort((a, b) => luma(a) - luma(b))
    .map(([r, g, b]) => `#${toHex(r)}${toHex(g)}${toHex(b)}`);
  return [...new Set(colors)];
}

/**
 * Lloyd's k-means in OKLab, from the mean color of each box: every sample
 * goes to its nearest center, every center moves to the mean of its
 * samples, until nothing moves (or {@link EXTRACT_ROUNDS}).
 */
function kMeans(boxes: Rgb[][]): Oklab[] {
  const labs = boxes.map((box) => box.map(srgbToOklab));
  const points = labs.flat();
  const centers: Oklab[] = labs.map((box) => {
    const sum = box.reduce<Oklab>(
      (acc, [L, a, b]) => [acc[0] + L, acc[1] + a, acc[2] + b],
      [0, 0, 0],
    );
    return [sum[0] / box.length, sum[1] / box.length, sum[2] / box.length];
  });
  const owner = new Int32Array(points.length).fill(-1);

  for (let round = 0; round < EXTRACT_ROUNDS; round++) {
    let moved = false;
    const sums = centers.map(() => [0, 0, 0, 0]);
    points.forEach((point, n) => {
      let best = 0;
      let bestDistance = Infinity;
      for (let k = 0; k < centers.length; k++) {
        const distance = oklabDistance(point, centers[k]);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = k;
        }
      }
      if (owner[n] !== best) {
        owner[n] = best;
        moved = true;
      }
      const sum = sums[best];
      sum[0] += point[0];
      sum[1] += point[1];
      sum[2] += point[2];
      sum[3] += 1;
    });
    if (!moved) break;
    sums.forEach(([L, a, b, n], k) => {
      // A center left without samples keeps its place.
      if (n > 0) centers[k] = [L / n, a / n, b / n];
    });
  }
  return centers;
}
