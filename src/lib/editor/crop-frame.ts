import { turnedSize, type Crop } from "./crop";
import { sameValue } from "./history";

// What the crop tool does to its frame, as pure functions: a frame is a
// `Crop` of an image of `size` (as it came), always whole pixels inside it.

type Size = { width: number; height: number };

/** The shortest side a frame can have, in pixels of the image. */
export const MIN_CROP = 8;

/** The proportions the tool offers, width to height, lying then standing. */
export const RATIOS = [
  "free",
  "original",
  "1:1",
  "4:3",
  "3:2",
  "16:9",
  "3:4",
  "2:3",
  "9:16",
] as const;
export type Ratio = (typeof RATIOS)[number];

/** The sides a handle moves: -1 the left or top one, 1 the other, 0 none. */
export type Handle = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** All of an image, as it came. */
export function wholeImage({ width, height }: Size): Crop {
  return { turns: 0, mirrored: false, x: 0, y: 0, width, height };
}

/** Whether a crop leaves the image as it came. */
export function isWhole(crop: Crop, size: Size) {
  return sameValue(crop, wholeImage(size));
}

/** The same part of the image after a quarter turn, clockwise or not. */
export function turnCrop(crop: Crop, size: Size, clockwise: boolean): Crop {
  const turned = turnedSize(size, crop.turns);
  return {
    ...crop,
    turns: (crop.turns + (clockwise ? 1 : 3)) % 4,
    x: clockwise ? turned.height - crop.y - crop.height : crop.y,
    y: clockwise ? crop.x : turned.width - crop.x - crop.width,
    width: crop.height,
    height: crop.width,
  };
}

/** The same part of the image in a mirror: left to right, or top to bottom. */
export function flipCrop(crop: Crop, size: Size, sideways: boolean): Crop {
  const turned = turnedSize(size, crop.turns);
  return {
    ...crop,
    // A mirror after the turns is one before them, turning the other way;
    // top to bottom is left to right and half a turn.
    turns: ((sideways ? 4 : 6) - crop.turns) % 4,
    mirrored: !crop.mirrored,
    x: sideways ? turned.width - crop.x - crop.width : crop.x,
    y: sideways ? crop.y : turned.height - crop.y - crop.height,
  };
}

/** The frame moved, no farther than the image's edges. */
export function moveCrop(crop: Crop, size: Size, dx: number, dy: number): Crop {
  const turned = turnedSize(size, crop.turns);
  return {
    ...crop,
    x: clamp(Math.round(crop.x + dx), 0, turned.width - crop.width),
    y: clamp(Math.round(crop.y + dy), 0, turned.height - crop.height),
  };
}

/** Proportions as a number, width over height; null when any will do. */
export function ratioOf(ratio: Ratio, crop: Crop, size: Size): number | null {
  if (ratio === "free") return null;
  if (ratio === "original") {
    const turned = turnedSize(size, crop.turns);
    return turned.width / turned.height;
  }
  const [width, height] = ratio.split(":").map(Number);
  return width / height;
}

/** The proportions a quarter turn gives a frame: 4:3 lying is 3:4 standing. */
export function turnedRatio(ratio: Ratio): Ratio {
  const turned = ratio.split(":").reverse().join(":");
  return RATIOS.find((other) => other === turned) ?? ratio;
}

/**
 * The largest frame with those proportions, its middle as near as the edges
 * let it to where it was.
 */
export function fitRatio(crop: Crop, size: Size, ratio: number): Crop {
  const turned = turnedSize(size, crop.turns);
  const width = Math.round(Math.min(turned.width, turned.height * ratio));
  const height = Math.round(Math.min(turned.height, turned.width / ratio));
  const frame = {
    ...crop,
    width: Math.max(1, width),
    height: Math.max(1, height),
  };
  return moveCrop(
    frame,
    size,
    (crop.width - frame.width) / 2,
    (crop.height - frame.height) / 2,
  );
}

/**
 * The frame with a side or a corner dragged by a distance, in pixels of the
 * image: the opposite one stays. With proportions to keep, a corner follows
 * the drag along the frame's diagonal, and a side takes the two beside it
 * along, evenly. Never past the image's edges, nor below `least` on a side
 * (one shorter than that already stays as it is until it grows).
 */
export function resizeCrop(
  crop: Crop,
  size: Size,
  handle: Handle,
  [dx, dy]: [number, number],
  ratio: number | null,
  least = MIN_CROP,
): Crop {
  const turned = turnedSize(size, crop.turns);
  const right = crop.x + crop.width;
  const bottom = crop.y + crop.height;
  // The longest each side can get, from the edge that stays; a side nobody
  // drags can take all of the image.
  const room = {
    width: [right, turned.width, turned.width - crop.x][handle.x + 1],
    height: [bottom, turned.height, turned.height - crop.y][handle.y + 1],
  };
  const shortest = {
    width: Math.min(least, room.width, crop.width),
    height: Math.min(least, room.height, crop.height),
  };

  let width = crop.width + handle.x * dx;
  let height = crop.height + handle.y * dy;
  if (ratio === null) {
    width = Math.round(clamp(width, shortest.width, room.width));
    height = Math.round(clamp(height, shortest.height, room.height));
  } else {
    if (handle.x && handle.y) {
      const along = (handle.x * dx * ratio + handle.y * dy) / (ratio ** 2 + 1);
      width = crop.width + along * ratio;
    } else if (handle.y) {
      width = height * ratio;
    }
    const most = Math.min(room.width, room.height * ratio);
    const fewest = Math.min(
      crop.width,
      Math.max(shortest.width, shortest.height * ratio),
    );
    width = clamp(width, Math.min(fewest, most), most);
    height = Math.min(room.height, Math.max(1, Math.round(width / ratio)));
    width = Math.max(1, Math.round(width));
  }

  /** Where a side starts: at the edge that stays, or around its middle. */
  const start = (
    side: -1 | 0 | 1,
    at: number,
    before: number,
    after: number,
    length: number,
  ) =>
    side === 0
      ? clamp(Math.round(at + (before - after) / 2), 0, length - after)
      : side < 0
        ? at + before - after
        : at;
  return {
    ...crop,
    x: start(handle.x, crop.x, crop.width, width, turned.width),
    y: start(handle.y, crop.y, crop.height, height, turned.height),
    width,
    height,
  };
}
