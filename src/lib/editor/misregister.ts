import type { InkBlend } from "./inks";
import { createPixels, createRandom, type Pixels, type Rgb } from "./pixels";
import { wrapIndex } from "./tile";

/*
 * Misregistration: on a press every ink is printed from its own plate, and
 * no two land exactly on each other. The plates here are moved by whole
 * pixels and printed again, straight from what the dither gives (a band or
 * a palette color per pixel, or CMYK's bit masks), so a render doesn't
 * have to build a mask per ink the way the plates export does. A unit test
 * checks that the two agree, pixel for pixel.
 */

/** How far a plate sits from its place, in pixels. */
export type Offset = { x: number; y: number };

/**
 * The turn from one ink's direction to the next: the golden angle, which
 * spreads any number of inks around without two going the same way.
 */
const TURN = Math.PI * (3 - Math.sqrt(5));

/**
 * Where each of `count` inks sits with plates off by `amount` pixels: every
 * one that far from its place in a direction of its own, the first one's
 * drawn from the seed. Whole pixels, so at 1 each ink moves to one of the
 * eight pixels around. Nothing to move with less than two inks, or in
 * register.
 */
export function inkOffsets(
  count: number,
  amount: number,
  seed: number,
): Offset[] {
  if (count < 2 || amount <= 0) return [];
  const start = createRandom(seed)() * 2 * Math.PI;
  return Array.from({ length: count }, (_, n) => {
    const angle = start + n * TURN;
    return {
      x: Math.round(Math.cos(angle) * amount),
      y: Math.round(Math.sin(angle) * amount),
    };
  });
}

/**
 * Bit masks of the inks on each pixel (bit n: the n-th ink), every ink
 * moved by its offset. Past the edge a moved ink prints nothing, or with
 * `wrap` comes back in on the other side (a repeating tile).
 */
export function shiftMasks(
  masks: Uint8Array,
  width: number,
  height: number,
  offsets: readonly Offset[],
  wrap: boolean,
): Uint8Array {
  const out = new Uint8Array(masks.length);
  offsets.forEach((offset, n) => {
    const bit = 1 << n;
    for (let y = 0; y < height; y++) {
      let from = y - offset.y;
      if (wrap) from = wrapIndex(from, height);
      else if (from < 0 || from >= height) continue;
      const row = from * width;
      for (let x = 0; x < width; x++) {
        let column = x - offset.x;
        if (wrap) column = wrapIndex(column, width);
        else if (column < 0 || column >= width) continue;
        if (masks[row + column] & bit) out[y * width + x] |= bit;
      }
    }
  });
  return out;
}

/**
 * Prints inks that share no pixel in register, each moved by its offset.
 * `plate` holds, per pixel, 1 + the ink that prints it (0: none). Where no
 * ink lands the paper shows (nothing at all without one); where one does,
 * its own color; where several meet they combine by `blend`: transparent
 * inks darkening each other on the paper (white, without one), or the last
 * one covering. Pixels marked in `cutout` hold no ink and take none.
 */
export function printShifted(
  plate: Uint8Array | Uint16Array,
  width: number,
  height: number,
  inks: readonly Rgb[],
  paper: Rgb | null,
  blend: InkBlend,
  offsets: readonly Offset[],
  wrap: boolean,
  cutout: Uint8Array | null,
): Pixels {
  const out = createPixels(width, height);
  const base: Rgb = paper ?? [255, 255, 255];
  // The moves the inks make, and which one each makes: inks that move
  // together are looked up together.
  const moves: Offset[] = [];
  const moveOf = inks.map((_, n) => {
    const { x = 0, y = 0 } = offsets[n] ?? {};
    const known = moves.findIndex((move) => move.x === x && move.y === y);
    return known < 0 ? moves.push({ x, y }) - 1 : known;
  });
  const covering: number[] = [];

  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      if (cutout?.[p]) continue;
      covering.length = 0;
      for (let k = 0; k < moves.length; k++) {
        let column = x - moves[k].x;
        let row = y - moves[k].y;
        if (wrap) {
          column = wrapIndex(column, width);
          row = wrapIndex(row, height);
        } else if (column < 0 || row < 0 || column >= width || row >= height) {
          continue;
        }
        const from = row * width + column;
        const ink = plate[from] - 1;
        if (ink >= 0 && moveOf[ink] === k && !cutout?.[from]) {
          covering.push(ink);
        }
      }
      const i = p * 4;
      if (covering.length === 0) {
        if (!paper) continue;
        out.data[i] = paper[0];
        out.data[i + 1] = paper[1];
        out.data[i + 2] = paper[2];
      } else if (covering.length === 1) {
        const color = inks[covering[0]];
        out.data[i] = color[0];
        out.data[i + 1] = color[1];
        out.data[i + 2] = color[2];
      } else {
        // In printing order, whatever order the moves found them in.
        covering.sort((a, b) => a - b);
        for (let c = 0; c < 3; c++) {
          let value: number;
          if (blend === "opaque") {
            value = inks[covering[covering.length - 1]][c];
          } else if (blend === "add") {
            value = paper?.[c] ?? 0;
            for (const n of covering) value += inks[n][c];
            value = Math.min(255, value);
          } else {
            // Each ink keeps the share of the light under it that it lets
            // through on the bare paper.
            value = base[c];
            if (value > 0) {
              for (const n of covering) {
                value = Math.min(value, (value * inks[n][c]) / base[c]);
              }
            }
            value = Math.round(value);
          }
          out.data[i + c] = value;
        }
      }
      out.data[i + 3] = 255;
    }
  }
  return out;
}
