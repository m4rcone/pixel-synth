import { createRandom } from "./pixels";

/**
 * Error-diffusion kernel as published: integer weights over a divisor, at
 * offsets (dx, dy) from the current pixel. Kept in this form so the site can
 * display it exactly as the engine uses it.
 */
export type ErrorKernel = {
  divisor: number;
  taps: readonly (readonly [dx: number, dy: number, weight: number])[];
};

const kernel = (
  divisor: number,
  taps: [number, number, number][],
): ErrorKernel => ({ divisor, taps });

export const ERROR_KERNELS = {
  floydSteinberg: kernel(16, [
    [1, 0, 7],
    [-1, 1, 3],
    [0, 1, 5],
    [1, 1, 1],
  ]),
  jarvisJudiceNinke: kernel(48, [
    [1, 0, 7],
    [2, 0, 5],
    [-2, 1, 3],
    [-1, 1, 5],
    [0, 1, 7],
    [1, 1, 5],
    [2, 1, 3],
    [-2, 2, 1],
    [-1, 2, 3],
    [0, 2, 5],
    [1, 2, 3],
    [2, 2, 1],
  ]),
  stucki: kernel(42, [
    [1, 0, 8],
    [2, 0, 4],
    [-2, 1, 2],
    [-1, 1, 4],
    [0, 1, 8],
    [1, 1, 4],
    [2, 1, 2],
    [-2, 2, 1],
    [-1, 2, 2],
    [0, 2, 4],
    [1, 2, 2],
    [2, 2, 1],
  ]),
  burkes: kernel(32, [
    [1, 0, 8],
    [2, 0, 4],
    [-2, 1, 2],
    [-1, 1, 4],
    [0, 1, 8],
    [1, 1, 4],
    [2, 1, 2],
  ]),
  sierra: kernel(32, [
    [1, 0, 5],
    [2, 0, 3],
    [-2, 1, 2],
    [-1, 1, 4],
    [0, 1, 5],
    [1, 1, 4],
    [2, 1, 2],
    [-1, 2, 2],
    [0, 2, 3],
    [1, 2, 2],
  ]),
  twoRowSierra: kernel(16, [
    [1, 0, 4],
    [2, 0, 3],
    [-2, 1, 1],
    [-1, 1, 2],
    [0, 1, 3],
    [1, 1, 2],
    [2, 1, 1],
  ]),
  // Sierra's "Filter Lite": 2 to the right, 1 below-left and 1 below.
  sierraLite: kernel(4, [
    [1, 0, 2],
    [-1, 1, 1],
    [0, 1, 1],
  ]),
  // Atkinson intentionally diffuses only 6/8 of the error (crisper highlights).
  atkinson: kernel(8, [
    [1, 0, 1],
    [2, 0, 1],
    [-1, 1, 1],
    [0, 1, 1],
    [1, 1, 1],
    [0, 2, 1],
  ]),
  // Ostromoukhov's three taps, weighted as at mid-gray: his weights change
  // with the gray level (see OSTROMOUKHOV).
  ostromoukhov: kernel(6, [
    [1, 0, 4],
    [-1, 1, 1],
    [0, 1, 1],
  ]),
} satisfies Record<string, ErrorKernel>;

/**
 * A kernel laid out for the diffusion loops, which read taps by index
 * instead of destructuring a tuple per tap and pixel. `forward` and
 * `backward` hold each tap's offset in a row-major buffer `width` pixels
 * wide, for rows scanned left to right and right to left. They are valid
 * for pixels at least `reach` columns from both sides and `depth` rows above
 * the bottom; nearer the edges, use `dx` and `dy` and check the bounds.
 */
export type KernelTaps = {
  divisor: number;
  count: number;
  dx: Int32Array;
  dy: Int32Array;
  weight: Float64Array;
  forward: Int32Array;
  backward: Int32Array;
  reach: number;
  depth: number;
};

export function kernelTaps(
  { divisor, taps }: ErrorKernel,
  width: number,
): KernelTaps {
  return {
    divisor,
    count: taps.length,
    dx: Int32Array.from(taps, ([dx]) => dx),
    dy: Int32Array.from(taps, ([, dy]) => dy),
    weight: Float64Array.from(taps, ([, , weight]) => weight),
    forward: Int32Array.from(taps, ([dx, dy]) => dy * width + dx),
    backward: Int32Array.from(taps, ([dx, dy]) => dy * width - dx),
    reach: Math.max(...taps.map(([dx]) => Math.abs(dx))),
    depth: Math.max(...taps.map(([, dy]) => dy)),
  };
}

/** Threshold matrix: `size`×`size` ranks 0…size²−1, row-major. */
export type ThresholdMatrix = { size: number; ranks: Uint16Array };

const matrix = (rows: number[][]): ThresholdMatrix => ({
  size: rows.length,
  ranks: Uint16Array.from(rows.flat()),
});

/** Recursive Bayer index matrix of size 2ⁿ. */
export function bayerMatrix(size: number): ThresholdMatrix {
  let m = [[0]];
  while (m.length < size) {
    const n = m.length;
    m = Array.from({ length: n * 2 }, (_, y) =>
      Array.from({ length: n * 2 }, (_, x) => {
        const quadrant = [0, 2, 3, 1][(y >= n ? 2 : 0) + (x >= n ? 1 : 0)];
        return 4 * m[y % n][x % n] + quadrant;
      }),
    );
  }
  return matrix(m);
}

export const CLUSTERED_DOT_4 = matrix([
  [14, 10, 11, 15],
  [9, 4, 5, 12],
  [8, 3, 0, 6],
  [13, 7, 2, 1],
]);

/**
 * Void-and-cluster dither array (Ulichney, 1993). Produces a blue-noise
 * threshold matrix: ranks spread so every threshold level is as evenly
 * distributed as possible, without the grid artifacts of Bayer matrices.
 *
 * Energy of a pixel = Gaussian-weighted count of nearby minority pixels on a
 * torus. The tightest cluster is the minority pixel with the most energy; the
 * largest void is the majority pixel with the least.
 */
export function voidAndCluster(
  size: number,
  sigma = 1.5,
  seed = 7,
): ThresholdMatrix {
  const n = size * size;
  // Toroidal Gaussian lookup by (dx, dy).
  const gauss = new Float64Array(n);
  for (let dy = 0; dy < size; dy++) {
    for (let dx = 0; dx < size; dx++) {
      const wx = Math.min(dx, size - dx);
      const wy = Math.min(dy, size - dy);
      gauss[dy * size + dx] = Math.exp(
        -(wx * wx + wy * wy) / (2 * sigma * sigma),
      );
    }
  }

  const bits = new Uint8Array(n);
  const energy = new Float64Array(n);
  const toggle = (
    bitsArr: Uint8Array,
    energyArr: Float64Array,
    p: number,
    on: boolean,
  ) => {
    bitsArr[p] = on ? 1 : 0;
    const px = p % size;
    const py = (p / size) | 0;
    const sign = on ? 1 : -1;
    for (let y = 0; y < size; y++) {
      const dy = (y - py + size) % size;
      for (let x = 0; x < size; x++) {
        energyArr[y * size + x] +=
          sign * gauss[dy * size + ((x - px + size) % size)];
      }
    }
  };
  const tightestCluster = (bitsArr: Uint8Array, energyArr: Float64Array) => {
    let best = -1;
    for (let p = 0; p < n; p++) {
      if (bitsArr[p] && (best < 0 || energyArr[p] > energyArr[best])) best = p;
    }
    return best;
  };
  const largestVoid = (bitsArr: Uint8Array, energyArr: Float64Array) => {
    let best = -1;
    for (let p = 0; p < n; p++) {
      if (!bitsArr[p] && (best < 0 || energyArr[p] < energyArr[best])) best = p;
    }
    return best;
  };

  // Initial binary pattern: ~10% random minority pixels, then relaxed until
  // moving the tightest cluster into the largest void changes nothing.
  const random = createRandom(seed);
  const initialOnes = Math.max(1, Math.round(n / 10));
  let placed = 0;
  while (placed < initialOnes) {
    const p = Math.floor(random() * n);
    if (!bits[p]) {
      toggle(bits, energy, p, true);
      placed++;
    }
  }
  for (;;) {
    const cluster = tightestCluster(bits, energy);
    toggle(bits, energy, cluster, false);
    const voidPixel = largestVoid(bits, energy);
    toggle(bits, energy, voidPixel, true);
    if (voidPixel === cluster) break;
  }

  const ranks = new Uint16Array(n);

  // Phase 1: remove clusters from a copy of the prototype, ranking downward.
  const bits1 = bits.slice();
  const energy1 = energy.slice();
  for (let rank = placed - 1; rank >= 0; rank--) {
    const p = tightestCluster(bits1, energy1);
    toggle(bits1, energy1, p, false);
    ranks[p] = rank;
  }

  // Phases 2 and 3: fill voids, ranking upward. On a torus the "tightest
  // cluster of zeros" is exactly the largest void of ones, so one rule covers
  // both halves.
  for (let rank = placed; rank < n; rank++) {
    const p = largestVoid(bits, energy);
    toggle(bits, energy, p, true);
    ranks[p] = rank;
  }

  return { size, ranks };
}

/**
 * Ostromoukhov's variable error diffusion coefficients (SIGGRAPH 2001), as
 * published: for input levels 0–127 (128–255 mirror them), the weights of
 * the pixel ahead in the row, the one below and behind, and the one below,
 * then their sum.
 */
// prettier-ignore
export const OSTROMOUKHOV: readonly (readonly [
  right: number,
  downLeft: number,
  down: number,
  sum: number,
])[] = [
  [13, 0, 5, 18], [13, 0, 5, 18], [21, 0, 10, 31], [7, 0, 4, 11],
  [8, 0, 5, 13], [47, 3, 28, 78], [23, 3, 13, 39], [15, 3, 8, 26],
  [22, 6, 11, 39], [43, 15, 20, 78], [7, 3, 3, 13], [501, 224, 211, 936],
  [249, 116, 103, 468], [165, 80, 67, 312], [123, 62, 49, 234],
  [489, 256, 191, 936], [81, 44, 31, 156], [483, 272, 181, 936],
  [60, 35, 22, 117], [53, 32, 19, 104], [237, 148, 83, 468],
  [471, 304, 161, 936], [3, 2, 1, 6], [481, 314, 185, 980],
  [354, 226, 155, 735], [1389, 866, 685, 2940], [227, 138, 125, 490],
  [267, 158, 163, 588], [327, 188, 220, 735], [61, 34, 45, 140],
  [627, 338, 505, 1470], [1227, 638, 1075, 2940], [20, 10, 19, 49],
  [1937, 1000, 1767, 4704], [977, 520, 855, 2352], [657, 360, 551, 1568],
  [71, 40, 57, 168], [2005, 1160, 1539, 4704], [337, 200, 247, 784],
  [2039, 1240, 1425, 4704], [257, 160, 171, 588], [691, 440, 437, 1568],
  [1045, 680, 627, 2352], [301, 200, 171, 672], [177, 120, 95, 392],
  [2141, 1480, 1083, 4704], [1079, 760, 513, 2352], [725, 520, 323, 1568],
  [137, 100, 57, 294], [2209, 1640, 855, 4704], [53, 40, 19, 112],
  [2243, 1720, 741, 4704], [565, 440, 171, 1176], [759, 600, 209, 1568],
  [1147, 920, 285, 2352], [2311, 1880, 513, 4704], [97, 80, 19, 196],
  [335, 280, 57, 672], [1181, 1000, 171, 2352], [793, 680, 95, 1568],
  [599, 520, 57, 1176], [2413, 2120, 171, 4704], [405, 360, 19, 784],
  [2447, 2200, 57, 4704], [11, 10, 0, 21], [158, 151, 3, 312],
  [178, 179, 7, 364], [1030, 1091, 63, 2184], [248, 277, 21, 546],
  [318, 375, 35, 728], [458, 571, 63, 1092], [878, 1159, 147, 2184],
  [5, 7, 1, 13], [172, 181, 37, 390], [97, 76, 22, 195], [72, 41, 17, 130],
  [119, 47, 29, 195], [4, 1, 1, 6], [4, 1, 1, 6], [4, 1, 1, 6],
  [4, 1, 1, 6], [4, 1, 1, 6], [4, 1, 1, 6], [4, 1, 1, 6], [4, 1, 1, 6],
  [4, 1, 1, 6], [65, 18, 17, 100], [95, 29, 26, 150], [185, 62, 53, 300],
  [30, 11, 9, 50], [35, 14, 11, 60], [85, 37, 28, 150], [55, 26, 19, 100],
  [80, 41, 29, 150], [155, 86, 59, 300], [5, 3, 2, 10], [5, 3, 2, 10],
  [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10],
  [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10], [5, 3, 2, 10],
  [5, 3, 2, 10], [305, 176, 119, 600], [155, 86, 59, 300],
  [105, 56, 39, 200], [80, 41, 29, 150], [65, 32, 23, 120],
  [55, 26, 19, 100], [335, 152, 113, 600], [85, 37, 28, 150],
  [115, 48, 37, 200], [35, 14, 11, 60], [355, 136, 109, 600],
  [30, 11, 9, 50], [365, 128, 107, 600], [185, 62, 53, 300], [25, 8, 7, 40],
  [95, 29, 26, 150], [385, 112, 103, 600], [65, 18, 17, 100],
  [395, 104, 101, 600], [4, 1, 1, 6],
];

/** Where Ostromoukhov's three weights go, as (dx, dy) in the scan direction. */
export const OSTROMOUKHOV_TAPS = [
  [1, 0],
  [-1, 1],
  [0, 1],
] as const;

/** Ostromoukhov's weights for a gray level (0–255; the table mirrors at 128). */
export function ostromoukhovWeights(level: number) {
  const l = level < 0 ? 0 : level > 255 ? 255 : Math.round(level);
  return OSTROMOUKHOV[l < 128 ? l : 255 - l];
}

/**
 * Knuth's 8×8 class matrix for dot diffusion (1987): the order pixels are
 * settled in within every tile. A pixel passes its error only to neighbors
 * of a higher class, still to come.
 */
export const DOT_CLASSES = matrix([
  [34, 48, 40, 32, 29, 15, 23, 31],
  [42, 58, 56, 53, 21, 5, 7, 10],
  [50, 62, 61, 45, 13, 1, 2, 18],
  [38, 46, 54, 37, 25, 17, 9, 26],
  [28, 14, 22, 30, 35, 49, 41, 33],
  [20, 4, 6, 11, 43, 59, 57, 52],
  [12, 0, 3, 19, 51, 63, 60, 44],
  [24, 16, 8, 27, 39, 47, 55, 36],
]);

/**
 * Pixel offsets, in visiting order, of a Hilbert curve over a `width` ×
 * `height` image: the curve of the smallest power-of-two square that
 * covers it, without the points outside. Neighbors on the curve are always
 * neighbors in the image, which is what Riemersma dithering diffuses along.
 */
export function hilbertOrder(width: number, height: number): Uint32Array {
  let side = 1;
  while (side < width || side < height) side *= 2;
  const order = new Uint32Array(width * height);
  let n = 0;
  for (let d = 0; d < side * side; d++) {
    // d → (x, y), the classic iterative conversion.
    let x = 0;
    let y = 0;
    let t = d;
    for (let s = 1; s < side; s *= 2) {
      const rx = 1 & (t >> 1);
      const ry = 1 & (t ^ rx);
      if (ry === 0) {
        if (rx === 1) {
          x = s - 1 - x;
          y = s - 1 - y;
        }
        const swap = x;
        x = y;
        y = swap;
      }
      x += s * rx;
      y += s * ry;
      t >>= 2;
    }
    if (x < width && y < height) order[n++] = y * width + x;
  }
  return order;
}
