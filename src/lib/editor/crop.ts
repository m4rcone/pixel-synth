import { createPixels, type Pixels } from "./pixels";

type Size = { width: number; height: number };

/**
 * A part of an image, turned: what a crop leaves. The image is mirrored left
 * to right first, if at all, then turned; the rectangle is in pixels of the
 * image as turned. Nothing is resampled: every pixel left is one of the
 * image's own.
 */
export type Crop = {
  /** Quarter turns clockwise, 0 to 3. */
  turns: number;
  mirrored: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** The size of an image after so many quarter turns. */
export function turnedSize({ width, height }: Size, turns: number): Size {
  return turns % 2 ? { width: height, height: width } : { width, height };
}

/**
 * From a point of an image of `size` to the same point of the image as
 * turned, as a canvas takes it: (x, y) goes to (ax + cy + e, bx + dy + f).
 */
export function turnMatrix(
  { turns, mirrored }: Pick<Crop, "turns" | "mirrored">,
  { width, height }: Size,
): [number, number, number, number, number, number] {
  const side = mirrored ? -1 : 1;
  const start = mirrored ? width : 0;
  switch (turns) {
    case 1:
      return [0, side, -1, 0, height, start];
    case 2:
      return [-side, 0, 0, -1, width - start, height];
    case 3:
      return [0, -side, 1, 0, 0, width - start];
    default:
      return [side, 0, 0, 1, start, 0];
  }
}

/** Where the part a crop leaves is in the image of `size` as it came. */
export function cropOrigin(crop: Crop, size: Size) {
  const [a, b, c, d, e, f] = turnMatrix(crop, size);
  // A turn's inverse is its transpose.
  const back = (x: number, y: number) => ({
    x: a * (x - e) + b * (y - f),
    y: c * (x - e) + d * (y - f),
  });
  const one = back(crop.x, crop.y);
  const other = back(crop.x + crop.width, crop.y + crop.height);
  return {
    x: Math.min(one.x, other.x),
    y: Math.min(one.y, other.y),
    ...turnedSize(crop, crop.turns),
  };
}

/** The part of an image a crop leaves, turned: the image's own pixels. */
export function cropPixels(source: Pixels, crop: Crop): Pixels {
  const out = createPixels(crop.width, crop.height);
  // Four bytes at a time: a pixel is one number.
  const { buffer, byteOffset } = source.data;
  const from = new Uint32Array(
    buffer,
    byteOffset,
    source.width * source.height,
  );
  const to = new Uint32Array(out.data.buffer);
  const [a, b, c, d, e, f] = turnMatrix(crop, source);
  // How far apart in the image two neighbors of a row, and of a column, are.
  const across = a + c * source.width;
  const down = b + d * source.width;
  // The first pixel left, by its middle.
  const x = crop.x + 0.5 - e;
  const y = crop.y + 0.5 - f;
  let row =
    Math.floor(a * x + b * y) + Math.floor(c * x + d * y) * source.width;
  for (let i = 0; i < to.length; row += down) {
    for (let n = 0, at = row; n < crop.width; n++, at += across) {
      to[i++] = from[at];
    }
  }
  return out;
}
