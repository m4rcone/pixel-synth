import {
  createRandom,
  hexToRgb,
  luminance,
  transparentMask,
  type Pixels,
} from "./pixels";
import {
  DEFAULT_FILTERS,
  hasLevels,
  type Filters,
  type Knockout,
} from "./settings";
import { edgeIndex } from "./tile";

/** Blur radius (sigma, in pixels) of the unsharp mask behind "sharpen". */
const SHARPEN_SIGMA = 1;

/**
 * Applies levels → sharpen → contrast → brightness → saturation → noise →
 * blur → edges in place, in that order. Levels maps the black and white
 * points to 0 and 255 with a midtone gamma. Contrast pivots around mid-gray;
 * brightness is a multiplier (1 = neutral); saturation scales each color's
 * distance from its luma. Edges draws the contours of the image as it came,
 * whatever the other filters make of it: a picture washed out to white
 * keeps its lines. With `wrap` the image is a repeating tile: sharpen, blur
 * and edges read past an edge what comes in on the other side.
 */
export function applyFilters(
  pixels: Pixels,
  filters: Filters,
  seed = 1,
  wrap = false,
) {
  const { data } = pixels;
  const { contrast, brightness, saturation, noise, blur, sharpen } = filters;
  const lines =
    filters.edges > 0 ? edgeLines(pixels, filters.edges, wrap) : null;

  if (hasLevels(filters)) applyLevels(pixels, filters);
  if (sharpen > 0) unsharpMask(pixels, sharpen, wrap);

  if (
    contrast !== DEFAULT_FILTERS.contrast ||
    brightness !== DEFAULT_FILTERS.brightness ||
    saturation !== DEFAULT_FILTERS.saturation ||
    noise > 0
  ) {
    const gain = (1 + contrast) * brightness;
    const offset = -127.5 * contrast * brightness;
    const random = createRandom(seed);
    const noiseAmount = noise * 255;

    for (let i = 0; i < data.length; i += 4) {
      const n = noise > 0 ? (0.5 - random()) * noiseAmount : 0;
      const r = data[i] * gain + offset;
      const g = data[i + 1] * gain + offset;
      const b = data[i + 2] * gain + offset;
      if (saturation === 1) {
        data[i] = r + n;
        data[i + 1] = g + n;
        data[i + 2] = b + n;
      } else {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        data[i] = l + (r - l) * saturation + n;
        data[i + 1] = l + (g - l) * saturation + n;
        data[i + 2] = l + (b - l) * saturation + n;
      }
    }
  }

  if (blur > 0) gaussianBlur(pixels, blur * 0.65, wrap);

  if (lines) {
    for (let p = 0, i = 0; p < lines.length; p++, i += 4) {
      const kept = 1 - lines[p];
      if (kept === 1) continue;
      data[i] *= kept;
      data[i + 1] *= kept;
      data[i + 2] *= kept;
    }
  }
}

/**
 * A box blur: every pixel becomes the mean of the ones up to `radius` away
 * (the image's border repeated, or with `wrap` the other side, around a
 * repeating tile).
 */
function boxBlur(
  plane: Float32Array,
  width: number,
  height: number,
  radius: number,
  wrap: boolean,
): Float32Array {
  // Along the rows, then along the columns: a running sum each way.
  const pass = (
    from: Float32Array,
    count: number,
    lines: number,
    step: number,
    stride: number,
  ) => {
    const to = new Float32Array(from.length);
    const window = 2 * radius + 1;
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        sum += from[start + edgeIndex(k, count, wrap) * step];
      }
      for (let n = 0; n < count; n++) {
        to[start + n * step] = sum / window;
        sum +=
          from[start + edgeIndex(n + radius + 1, count, wrap) * step] -
          from[start + edgeIndex(n - radius, count, wrap) * step];
      }
    }
    return to;
  };
  return pass(pass(plane, width, height, 1, width), height, width, width, 1);
}

/**
 * The gray an edge is looked for in: blurred over `radius` pixels each way,
 * so a contour between two areas stays while the grain inside them goes.
 * Transparent pixels stay out of it: an opaque pixel's neighbors carry what
 * the opaque ones around them hold, so the cutout's own border is no edge.
 */
export function edgeGray(
  gray: Float32Array,
  width: number,
  height: number,
  radius: number,
  transparent: Uint8Array | null,
  wrap: boolean,
): Float32Array {
  if (!transparent) return boxBlur(gray, width, height, radius, wrap);
  const opaque = Float32Array.from(transparent, (mark) => +!mark);
  const held = gray.map((value, p) => value * opaque[p]);
  const sums = boxBlur(held, width, height, radius, wrap);
  const shares = boxBlur(opaque, width, height, radius, wrap);
  return sums.map((sum, p) => (shares[p] > 0 ? sum / shares[p] : 0));
}

/**
 * The step between two flat areas, in gray levels, that the Edges filter
 * draws as a solid line at its most.
 */
const EDGE_SOLID = 48;

/**
 * The share of the step that draws a solid line under which nothing is
 * drawn: the grain of a photo, the weave of a canvas.
 */
const EDGE_FLOOR = 0.25;

/**
 * Where an image's contours run: how much of a black line each pixel takes
 * (0–1), from the Sobel gradient of its gray, smoothed a pixel each way
 * first (see {@link edgeGray}). `amount` (0–1) sets how small a step
 * between two areas still draws a solid line ({@link EDGE_SOLID} at 1,
 * twice that at a half); smaller steps draw fainter ones, down to none
 * ({@link EDGE_FLOOR}). Past an edge the edge is read again, or with `wrap`
 * the other side.
 */
export function edgeLines(
  pixels: Pixels,
  amount: number,
  wrap = false,
): Float32Array {
  const { width, height } = pixels;
  const transparent = transparentMask(pixels);
  const gray = edgeGray(luminance(pixels), width, height, 1, transparent, wrap);
  const lines = new Float32Array(gray.length);
  // Across a step, the smoothed gray climbs two thirds of it over the two
  // pixels a Sobel sum looks at, which weighs them four times.
  const gain = (amount * 3) / (8 * EDGE_SOLID);
  for (let y = 0, p = 0; y < height; y++) {
    const row = y * width;
    const above = edgeIndex(y - 1, height, wrap) * width;
    const below = edgeIndex(y + 1, height, wrap) * width;
    for (let x = 0; x < width; x++, p++) {
      if (transparent?.[p]) continue;
      const left = edgeIndex(x - 1, width, wrap);
      const right = edgeIndex(x + 1, width, wrap);
      const a = gray[above + left];
      const c = gray[above + right];
      const g = gray[below + left];
      const k = gray[below + right];
      const across =
        c + 2 * gray[row + right] + k - a - 2 * gray[row + left] - g;
      const down = g + 2 * gray[below + x] + k - a - 2 * gray[above + x] - c;
      const line = Math.min(
        1,
        (Math.sqrt(across * across + down * down) * gain - EDGE_FLOOR) /
          (1 - EDGE_FLOOR),
      );
      // Eased, so a line's sides are neither a hard step nor a haze.
      if (line > 0) lines[p] = line * line * (3 - 2 * line);
    }
  }
  return lines;
}

/** The negative: every color turned around the middle. Alpha is kept. */
export function invertPixels({ data }: Pixels) {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
}

/** The distance from black to white, the scale of the knockout's ranges. */
const FULL_DISTANCE = Math.sqrt(3 * 255 * 255);

/**
 * Cuts a color out of an image, in place: pixels within `tolerance` of it
 * turn transparent, and over the `feather` past that they fade in (see
 * `Knockout`). A pixel that fades moves away from the color by as much as
 * it thins out, so that over a backing of that color (the garment the
 * print goes on) the two together still give the image's own color: the
 * backing does the part of the work that is its to do.
 */
export function knockOut(
  { data }: Pixels,
  { color, tolerance, feather }: Knockout,
) {
  const [red, green, blue] = hexToRgb(color);
  const near = (tolerance / 100) * FULL_DISTANCE;
  const fade = (feather / 100) * FULL_DISTANCE;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r = data[i] - red;
    const g = data[i + 1] - green;
    const b = data[i + 2] - blue;
    const distance = Math.sqrt(r * r + g * g + b * b);
    if (distance > near + fade) continue;
    const kept = fade > 0 ? (distance - near) / fade : 0;
    if (kept <= 0) {
      data[i + 3] = 0;
      continue;
    }
    data[i] = red + r / kept;
    data[i + 1] = green + g / kept;
    data[i + 2] = blue + b / kept;
    data[i + 3] *= kept;
  }
}

/** Levels on R, G and B alike, through a 256-entry lookup table. */
export function applyLevels(
  { data }: Pixels,
  { blackPoint, whitePoint, gamma }: Filters,
) {
  // Keep at least one step between the points, whatever the input.
  const black = Math.min(254, Math.max(0, blackPoint));
  const white = Math.max(black + 1, Math.min(255, whitePoint));
  const exponent = 1 / gamma;
  const table = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const t = Math.min(1, Math.max(0, (v - black) / (white - black)));
    table[v] = Math.round(255 * t ** exponent);
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = table[data[i]];
    data[i + 1] = table[data[i + 1]];
    data[i + 2] = table[data[i + 2]];
  }
}

/**
 * Unsharp mask: pushes every pixel away from its blurred neighborhood by
 * `amount` (1 doubles the local contrast of fine detail). Alpha is kept.
 */
export function unsharpMask(pixels: Pixels, amount: number, wrap = false) {
  const blurred = { ...pixels, data: new Uint8ClampedArray(pixels.data) };
  gaussianBlur(blurred, SHARPEN_SIGMA, wrap);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    for (let c = i; c < i + 3; c++) {
      data[c] = data[c] + (data[c] - blurred.data[c]) * amount;
    }
  }
}

/**
 * Below this sigma the blur uses an exact Gaussian kernel: three box blurs
 * all round down to radius 0 there (nothing happens below ~0.58), and the
 * kernel is still small.
 */
const EXACT_BLUR_MAX_SIGMA = 2;

/**
 * Gaussian blur, separable: an exact kernel for small sigmas, three
 * successive box blurs (O(n) regardless of radius) for larger ones.
 * Operates on RGB; alpha is left untouched. Past an edge it reads the edge
 * again, or with `wrap` the other side of the image (a repeating tile).
 */
export function gaussianBlur(pixels: Pixels, sigma: number, wrap = false) {
  if (sigma <= 0) return;
  if (sigma < EXACT_BLUR_MAX_SIGMA) return kernelBlur(pixels, sigma, wrap);
  const { width, height, data } = pixels;
  const size = width * height;
  const channels = [0, 1, 2].map((c) => {
    const channel = new Float32Array(size);
    for (let p = 0; p < size; p++) channel[p] = data[p * 4 + c];
    return channel;
  });
  const scratch = new Float32Array(size);

  for (const radius of boxRadii(sigma)) {
    for (const channel of channels) {
      boxBlurHorizontal(channel, scratch, width, height, radius, wrap);
      boxBlurVertical(scratch, channel, width, height, radius, wrap);
    }
  }

  for (let c = 0; c < 3; c++) {
    const channel = channels[c];
    for (let p = 0; p < size; p++) data[p * 4 + c] = channel[p];
  }
}

/** Separable blur with a sampled, normalized Gaussian kernel. */
function kernelBlur(pixels: Pixels, sigma: number, wrap: boolean) {
  const { width, height, data } = pixels;
  const radius = Math.ceil(sigma * 3);
  const kernel = new Float32Array(2 * radius + 1);
  let total = 0;
  for (let k = -radius; k <= radius; k++) {
    total += kernel[k + radius] = Math.exp(-(k * k) / (2 * sigma * sigma));
  }
  for (let k = 0; k < kernel.length; k++) kernel[k] /= total;

  const row = new Float32Array(width * height * 3);
  // Horizontal pass into `row`, vertical pass back into `data`.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0,
        g = 0,
        b = 0;
      for (let k = -radius; k <= radius; k++) {
        const i = (y * width + edgeIndex(x + k, width, wrap)) * 4;
        const w = kernel[k + radius];
        r += data[i] * w;
        g += data[i + 1] * w;
        b += data[i + 2] * w;
      }
      const o = (y * width + x) * 3;
      row[o] = r;
      row[o + 1] = g;
      row[o + 2] = b;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0,
        g = 0,
        b = 0;
      for (let k = -radius; k <= radius; k++) {
        const o = (edgeIndex(y + k, height, wrap) * width + x) * 3;
        const w = kernel[k + radius];
        r += row[o] * w;
        g += row[o + 1] * w;
        b += row[o + 2] * w;
      }
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  }
}

/**
 * Smooths one channel in place with two box blurs of `radius` (a tent
 * filter): cheap at any radius. Past an edge it reads the edge again, or
 * with `wrap` the other side.
 */
export function smoothChannel(
  channel: Float32Array,
  width: number,
  height: number,
  radius: number,
  wrap = false,
) {
  if (radius < 1) return;
  const scratch = new Float32Array(channel.length);
  for (let pass = 0; pass < 2; pass++) {
    boxBlurHorizontal(channel, scratch, width, height, radius, wrap);
    boxBlurVertical(scratch, channel, width, height, radius, wrap);
  }
}

/** Radii of 3 box blurs whose composition approximates a Gaussian of `sigma`. */
function boxRadii(sigma: number) {
  const n = 3;
  const ideal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let lower = Math.floor(ideal);
  if (lower % 2 === 0) lower--;
  const upper = lower + 2;
  const m = Math.round(
    (12 * sigma * sigma - n * lower * lower - 4 * n * lower - 3 * n) /
      (-4 * lower - 4),
  );
  return Array.from({ length: n }, (_, i) => ((i < m ? lower : upper) - 1) / 2);
}

function boxBlurHorizontal(
  src: Float32Array,
  dst: Float32Array,
  width: number,
  height: number,
  radius: number,
  wrap: boolean,
) {
  const scale = 1 / (2 * radius + 1);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      sum += src[row + edgeIndex(k, width, wrap)];
    }
    for (let x = 0; x < width; x++) {
      dst[row + x] = sum * scale;
      const add = edgeIndex(x + radius + 1, width, wrap);
      const remove = edgeIndex(x - radius, width, wrap);
      sum += src[row + add] - src[row + remove];
    }
  }
}

function boxBlurVertical(
  src: Float32Array,
  dst: Float32Array,
  width: number,
  height: number,
  radius: number,
  wrap: boolean,
) {
  const scale = 1 / (2 * radius + 1);
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      sum += src[edgeIndex(k, height, wrap) * width + x];
    }
    for (let y = 0; y < height; y++) {
      dst[y * width + x] = sum * scale;
      const add = edgeIndex(y + radius + 1, height, wrap);
      const remove = edgeIndex(y - radius, height, wrap);
      sum += src[add * width + x] - src[remove * width + x];
    }
  }
}
