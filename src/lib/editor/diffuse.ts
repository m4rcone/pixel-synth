import {
  DOT_CLASSES,
  hilbertOrder,
  kernelTaps,
  ostromoukhovWeights,
  OSTROMOUKHOV_TAPS,
  type ErrorKernel,
} from "./matrices";

/**
 * Error diffusion, whatever it dithers to: a 1-bit gray, a ramp of palette
 * colors by brightness, or palette colors in RGB. The quantizer holds the
 * values and decides each pixel; the functions here decide the order pixels
 * are visited in and where each one's error goes.
 *
 * Error that would land on a fully transparent pixel goes to the pixel's
 * other neighbors instead: those pixels are never drawn, so it would be
 * lost, and shapes on a transparent background would come out darker or
 * lighter along their edges. Error past the image's edges is dropped, as
 * the classic algorithms do.
 */
export type Quantizer = {
  channels: 1 | 3;
  /**
   * The values being dithered, `channels` per pixel. Diffusion adds the
   * error each pixel receives in place.
   */
  buffer: Float32Array;
  /**
   * Decides pixel `p` from `value` (one number per channel, which it may
   * clamp in place), stores the result and writes the level it chose into
   * `level`. The error passed on is `value − level`.
   */
  pick(p: number, value: Float64Array, level: Float64Array): void;
};

/** Error diffusion with a fixed kernel (Floyd–Steinberg and family). */
export function diffuseKernel(
  q: Quantizer,
  width: number,
  height: number,
  kernel: ErrorKernel,
  serpentine: boolean,
  diffusion: number,
  transparent: Uint8Array | null,
) {
  const { channels, buffer } = q;
  const taps = kernelTaps(kernel, width);
  const { divisor, count, dx, dy, weight, reach } = taps;
  let total = 0;
  for (let k = 0; k < count; k++) total += weight[k];
  const value = new Float64Array(channels);
  const level = new Float64Array(channels);
  const unit = new Float64Array(channels);

  for (let y = 0; y < height; y++) {
    const reverse = serpentine && y % 2 === 1;
    const dir = reverse ? -1 : 1;
    const offsets = reverse ? taps.backward : taps.forward;
    const inner = transparent === null && y + taps.depth < height;
    for (let step = 0; step < width; step++) {
      const x = reverse ? width - 1 - step : step;
      const p = y * width + x;
      if (transparent !== null && transparent[p]) continue;
      for (let c = 0; c < channels; c++) value[c] = buffer[p * channels + c];
      q.pick(p, value, level);
      for (let c = 0; c < channels; c++) {
        unit[c] = ((value[c] - level[c]) / divisor) * diffusion;
      }

      if (inner && x >= reach && x < width - reach) {
        if (channels === 1) {
          const u = unit[0];
          for (let k = 0; k < count; k++) {
            buffer[p + offsets[k]] += u * weight[k];
          }
        } else {
          for (let k = 0; k < count; k++) {
            const n = (p + offsets[k]) * 3;
            buffer[n] += unit[0] * weight[k];
            buffer[n + 1] += unit[1] * weight[k];
            buffer[n + 2] += unit[2] * weight[k];
          }
        }
        continue;
      }

      // Near the edges, or around transparent pixels: checked tap by tap.
      let lost = 0;
      if (transparent !== null) {
        for (let k = 0; k < count; k++) {
          const nx = x + dx[k] * dir;
          const ny = y + dy[k];
          if (
            nx >= 0 &&
            nx < width &&
            ny < height &&
            transparent[ny * width + nx]
          ) {
            lost += weight[k];
          }
        }
        if (lost >= total) continue;
      }
      const scale = lost === 0 ? 1 : total / (total - lost);
      for (let k = 0; k < count; k++) {
        const nx = x + dx[k] * dir;
        const ny = y + dy[k];
        if (nx < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (transparent !== null && transparent[n]) continue;
        const w = scale * weight[k];
        for (let c = 0; c < channels; c++) {
          buffer[n * channels + c] += unit[c] * w;
        }
      }
    }
  }
}

/**
 * Ostromoukhov's variable error diffusion: three neighbors, with weights
 * that change with the gray level being rendered (`levelOf`, 0–255),
 * chosen so every level comes out as blue noise. Serpentine by design.
 */
export function diffuseVariable(
  q: Quantizer,
  width: number,
  height: number,
  levelOf: (p: number) => number,
  serpentine: boolean,
  diffusion: number,
  transparent: Uint8Array | null,
) {
  const { channels, buffer } = q;
  const value = new Float64Array(channels);
  const level = new Float64Array(channels);
  const weights = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const dir = serpentine && y % 2 === 1 ? -1 : 1;
    for (let step = 0; step < width; step++) {
      const x = dir === 1 ? step : width - 1 - step;
      const p = y * width + x;
      if (transparent !== null && transparent[p]) continue;
      for (let c = 0; c < channels; c++) value[c] = buffer[p * channels + c];
      q.pick(p, value, level);

      const [right, downLeft, down] = ostromoukhovWeights(levelOf(p));
      weights[0] = right;
      weights[1] = downLeft;
      weights[2] = down;
      let total = 0;
      for (let k = 0; k < 3; k++) {
        const [tx, ty] = OSTROMOUKHOV_TAPS[k];
        const nx = x + tx * dir;
        const ny = y + ty;
        // Off the image: dropped. Transparent: shared out among the others.
        if (nx < 0 || nx >= width || ny >= height) {
          total += weights[k];
        } else if (transparent === null || !transparent[ny * width + nx]) {
          total += weights[k];
        }
      }
      if (total === 0) continue;
      for (let k = 0; k < 3; k++) {
        const [tx, ty] = OSTROMOUKHOV_TAPS[k];
        const nx = x + tx * dir;
        const ny = y + ty;
        if (nx < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (transparent !== null && transparent[n]) continue;
        const share = (weights[k] / total) * diffusion;
        for (let c = 0; c < channels; c++) {
          buffer[n * channels + c] += (value[c] - level[c]) * share;
        }
      }
    }
  }
}

/** Pixels Riemersma dithering remembers the error of. */
export const RIEMERSMA_QUEUE = 16;

/**
 * Weights of the remembered errors, oldest first: growing geometrically to
 * 16 times the oldest, rounded, as in Riemersma's code (1998).
 */
export const RIEMERSMA_WEIGHTS = Float64Array.from(
  { length: RIEMERSMA_QUEUE },
  (_, i) => Math.round(16 ** (i / (RIEMERSMA_QUEUE - 1))),
);

/**
 * Riemersma dithering: pixels visited along a Hilbert curve, each one
 * corrected by the weighted error of the last 16, newest weighing most.
 * The curve keeps the error local in every direction, without the
 * row-by-row streaks of a scanline. The error remembered is the original
 * value minus the level chosen.
 */
export function diffuseCurve(
  q: Quantizer,
  width: number,
  height: number,
  diffusion: number,
  transparent: Uint8Array | null,
) {
  const { channels, buffer } = q;
  const size = RIEMERSMA_QUEUE;
  const errors = new Float64Array(size * channels);
  const value = new Float64Array(channels);
  const level = new Float64Array(channels);
  const scale = diffusion / RIEMERSMA_WEIGHTS[size - 1];
  // The oldest entry sits at `head`.
  let head = 0;

  for (const p of hilbertOrder(width, height)) {
    if (transparent !== null && transparent[p]) continue;
    for (let c = 0; c < channels; c++) {
      let sum = 0;
      for (let i = 0; i < size; i++) {
        sum +=
          errors[((head + i) % size) * channels + c] * RIEMERSMA_WEIGHTS[i];
      }
      value[c] = buffer[p * channels + c] + sum * scale;
    }
    q.pick(p, value, level);
    // The newest error replaces the oldest.
    for (let c = 0; c < channels; c++) {
      errors[head * channels + c] = buffer[p * channels + c] - level[c];
    }
    head = (head + 1) % size;
  }
}

/** Dot diffusion's neighbors: 2 for the four sides, 1 for the corners. */
const DOT_NEIGHBORS = [
  [-1, -1, 1],
  [0, -1, 2],
  [1, -1, 1],
  [-1, 0, 2],
  [1, 0, 2],
  [-1, 1, 1],
  [0, 1, 2],
  [1, 1, 1],
] as const;

/**
 * Knuth's dot diffusion: pixels settled class by class, every tile at
 * once (see {@link DOT_CLASSES}), each passing its error to the neighbors
 * of a higher class, sides weighing twice the corners. A pixel with no
 * such neighbor keeps its error. The error travels a few pixels at most,
 * so the texture is even, without worms, and changes stay local.
 */
export function diffuseDots(
  q: Quantizer,
  width: number,
  height: number,
  diffusion: number,
  transparent: Uint8Array | null,
) {
  const { channels, buffer } = q;
  const { size, ranks } = DOT_CLASSES;
  const classes = size * size;
  const value = new Float64Array(channels);
  const level = new Float64Array(channels);
  const classAt = (x: number, y: number) =>
    ranks[(((y % size) + size) % size) * size + (((x % size) + size) % size)];

  for (let rank = 0; rank < classes; rank++) {
    const cell = ranks.indexOf(rank);
    const cx = cell % size;
    const cy = (cell - cx) / size;
    // The neighbors still to come, the same in every tile.
    const later = DOT_NEIGHBORS.filter(
      ([dx, dy]) => classAt(cx + dx, cy + dy) > rank,
    );
    for (let y = cy; y < height; y += size) {
      for (let x = cx; x < width; x += size) {
        const p = y * width + x;
        if (transparent !== null && transparent[p]) continue;
        for (let c = 0; c < channels; c++) {
          value[c] = buffer[p * channels + c];
        }
        q.pick(p, value, level);
        let total = 0;
        for (const [dx, dy, weight] of later) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          if (transparent !== null && transparent[ny * width + nx]) continue;
          total += weight;
        }
        if (total === 0) continue;
        for (const [dx, dy, weight] of later) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const n = ny * width + nx;
          if (transparent !== null && transparent[n]) continue;
          const share = (weight / total) * diffusion;
          for (let c = 0; c < channels; c++) {
            buffer[n * channels + c] += (value[c] - level[c]) * share;
          }
        }
      }
    }
  }
}
