import { createPixels, type Pixels } from "./pixels";

/*
 * A repeating tile: an image whose right edge meets its left one, and its
 * bottom its top, laid side by side without a seam. Whatever reads a
 * pixel's neighbors goes around the edges (filters, the gray a line screen
 * bends to, the edges of Edge ASCII), screens turn a little so their cells
 * close, and error diffusion, which can't go around (the first pixel would
 * need the error of the last), is run over the tile continued past its
 * edges and stitched back (see `stitchTile`).
 */

/**
 * How far past its edges a tile is continued for error diffusion: enough
 * rows and columns for the pattern to settle, and a multiple of the side of
 * dot diffusion's classes, so they stay where they are.
 */
export const TILE_MARGIN = 32;

/** An index brought back inside `count`, around its ends. */
export const wrapIndex = (index: number, count: number) =>
  ((index % count) + count) % count;

/**
 * The neighbor of a row or column at `index`: around the ends of a
 * repeating tile (`wrap`), the nearest one inside otherwise.
 */
export const edgeIndex = (index: number, count: number, wrap: boolean) =>
  wrap
    ? ((index % count) + count) % count
    : index < 0
      ? 0
      : index >= count
        ? count - 1
        : index;

/** An image's pixels as one number each, to move them whole. */
const words = ({ data, width, height }: Pixels) =>
  data.byteOffset % 4 === 0
    ? new Uint32Array(data.buffer, data.byteOffset, width * height)
    : new Uint32Array(data.slice().buffer);

/**
 * A tile continued `margin` pixels past every edge: what its neighbors in a
 * repeat show there.
 */
export function continueTile(pixels: Pixels, margin: number): Pixels {
  const { width, height } = pixels;
  const out = createPixels(width + 2 * margin, height + 2 * margin);
  const from = words(pixels);
  const to = new Uint32Array(out.data.buffer);
  for (let y = 0; y < out.height; y++) {
    const row = wrapIndex(y - margin, height) * width;
    for (let x = 0; x < out.width; x++) {
      to[y * out.width + x] = from[row + wrapIndex(x - margin, width)];
    }
  }
  return out;
}

/**
 * The tile back out of a plane computed over its continuation (see
 * {@link continueTile}): `width` × `height` values, `margin` in from every
 * edge of a plane `width + 2 × margin` wide.
 */
export function cutTile<
  T extends Uint8Array | Uint16Array | Uint32Array | Float32Array,
>(plane: T, width: number, height: number, margin: number): T {
  const stride = width + 2 * margin;
  const out = new (plane.constructor as new (length: number) => T)(
    width * height,
  );
  for (let y = 0; y < height; y++) {
    const start = (y + margin) * stride + margin;
    out.set(plane.subarray(start, start + width), y * width);
  }
  return out;
}

/**
 * Where to pass from one version of a strip to the other, line by line:
 * `differ(k, line)` says whether the two versions differ at place `k` (0 to
 * `span` - 1) of a line. The cut moves one place at most from a line to the
 * next and runs where the versions differ least, itself and its two
 * neighbors counted: the minimum-error boundary cut of image quilting
 * (Efros and Freeman, 2001). `closed`, the last line is followed by the
 * first, and the cut ends within a place of where it began.
 */
function boundaryCut(
  span: number,
  lines: number,
  differ: (k: number, line: number) => boolean,
  closed = false,
): Int32Array {
  // What passing at each place of each line costs.
  const price = new Uint8Array(span * lines);
  const row = new Uint8Array(span);
  for (let line = 0; line < lines; line++) {
    for (let k = 0; k < span; k++) row[k] = +differ(k, line);
    for (let k = 0; k < span; k++) {
      price[line * span + k] =
        row[k] * 2 + (k > 0 ? row[k - 1] : 0) + (k < span - 1 ? row[k + 1] : 0);
    }
  }

  const cost = new Float64Array(span * lines);
  const cut = new Int32Array(lines);
  const last = (lines - 1) * span;
  let best = Infinity;
  // A closed cut is the cheapest of those that begin at each place.
  for (let start = closed ? 0 : -1; start < (closed ? span : 0); start++) {
    for (let k = 0; k < span; k++) {
      cost[k] = start < 0 || k === start ? price[k] : Infinity;
    }
    for (let at = span; at < cost.length; at++) {
      const k = at % span;
      let before = cost[at - span];
      if (k > 0 && cost[at - span - 1] < before) before = cost[at - span - 1];
      if (k < span - 1 && cost[at - span + 1] < before) {
        before = cost[at - span + 1];
      }
      cost[at] = price[at] + before;
    }
    let end = -1;
    for (let k = 0; k < span; k++) {
      if (start >= 0 && Math.abs(k - start) > 1) continue;
      if (end < 0 || cost[last + k] < cost[last + end]) end = k;
    }
    if (cost[last + end] >= best) continue;
    best = cost[last + end];
    cut[lines - 1] = end;
    for (let line = lines - 2, at = end; line >= 0; line--) {
      const base = line * span;
      let next = at;
      if (at > 0 && cost[base + at - 1] < cost[base + next]) next = at - 1;
      if (at < span - 1 && cost[base + at + 1] < cost[base + next]) {
        next = at + 1;
      }
      cut[line] = at = next;
    }
  }
  return cut;
}

/**
 * The tile back out of a plane computed over its continuation (see
 * {@link continueTile}), its seams closed.
 *
 * Cut straight out ({@link cutTile}), a pattern that depends on what came
 * before it, as error diffusion's does, would still break where the tile's
 * right edge meets its left: the two were made a tile apart. But past the
 * right edge the continuation holds the tile's first columns again, made
 * as a sequel to that edge. So those columns exist twice, once in line with
 * the edge before them and once in line with what follows, and the tile
 * takes the first version up to a cut and its own from there, the cut
 * drawn where the two differ least (see {@link boundaryCut}). Then the
 * same for the rows, from the continuation past the bottom edge: the
 * columns' cut runs on through those rows, so it crosses the seam between
 * the last row and the first in one piece, and the rows' cut is closed, to
 * cross the seam between the last column and the first the same way.
 */
export function stitchTile<T extends Uint8Array | Uint32Array>(
  plane: T,
  width: number,
  height: number,
  margin: number,
): T {
  const stride = width + 2 * margin;
  // The edge a strip continues from is never part of it.
  const across = Math.min(margin, width - 1);
  const down = Math.min(margin, height - 1);
  if (across < 1 || down < 1) return cutTile(plane, width, height, margin);
  const make = (length: number) =>
    new (plane.constructor as new (length: number) => T)(length);

  // The tile and the rows continued past its bottom, the columns stitched.
  const lines = height + margin;
  const tall = make(width * lines);
  const corner = (line: number) => (line + margin) * stride + margin;
  const columns = boundaryCut(
    across,
    lines,
    (k, line) => plane[corner(line) + k] !== plane[corner(line) + width + k],
  );
  for (let line = 0; line < lines; line++) {
    const start = corner(line);
    tall.set(plane.subarray(start, start + width), line * width);
    const again = start + width;
    tall.set(plane.subarray(again, again + columns[line]), line * width);
  }

  // Then the rows, from what the continuation holds past the bottom edge.
  const out = make(width * height);
  out.set(tall.subarray(0, width * height));
  const rows = boundaryCut(
    down,
    width,
    (k, column) =>
      tall[k * width + column] !== tall[(height + k) * width + column],
    true,
  );
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < rows[x]; y++) {
      out[y * width + x] = tall[(height + y) * width + x];
    }
  }
  return out;
}

/** {@link stitchTile} for an image. */
export function stitchTilePixels(
  continued: Pixels,
  width: number,
  height: number,
  margin: number,
): Pixels {
  const stitched = stitchTile(words(continued), width, height, margin);
  return {
    data: new Uint8ClampedArray(stitched.buffer),
    width,
    height,
  };
}

/** The side of the quarter a mirrored tile of `length` pixels is made of. */
export const mirrorQuarter = (length: number) => Math.ceil(length / 2);

/**
 * A tile of `width` × `height` pixels out of four mirrored copies of
 * `quarter` (its top left one, {@link mirrorQuarter} on each side): every
 * edge meets its own reflection, so any image repeats. An odd side shares
 * the middle row or column between its two halves.
 */
export function mirrorTile(
  quarter: Pixels,
  width: number,
  height: number,
): Pixels {
  const out = createPixels(width, height);
  const from = words(quarter);
  const to = new Uint32Array(out.data.buffer);
  for (let y = 0; y < height; y++) {
    const row = (y < quarter.height ? y : height - 1 - y) * quarter.width;
    for (let x = 0; x < width; x++) {
      to[y * width + x] = from[row + (x < quarter.width ? x : width - 1 - x)];
    }
  }
  return out;
}
