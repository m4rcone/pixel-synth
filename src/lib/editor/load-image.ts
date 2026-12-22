import type { Animation } from "./animation";
import type { Crop } from "./crop";
import { GifLimitError } from "./gif/errors";
import type { Pixels } from "./pixels";
import { MAX_IMAGE_SIZE } from "./resize";
import type { ImageSize } from "./settings";

export { MAX_IMAGE_SIZE };

export type SourceImage = {
  /** Decoded image for display (the first frame of an animation). */
  bitmap: ImageBitmap;
  /** RGBA pixels handed to the render pipeline (the first frame of an animation). */
  pixels: Pixels & ImageSize;
  name: string;
  /** Every frame of an animated GIF, all the size of `pixels`. */
  animation?: Animation & { bitmaps: ImageBitmap[] };
  /** It opens at its own size, not at one made for the screen (a work). */
  whole?: boolean;
  /**
   * For what a crop left: the image as it was opened, and the crop. All but
   * the size in `pixels` is still that image's: it is drawn, and rendered,
   * through the crop.
   */
  part?: { of: SourceImage; crop: Crop };
};

/** The image as it was opened, whatever part of it this is. */
export const openedImage = (image: SourceImage) => image.part?.of ?? image;

/** Whether two images are one and the same, or parts of it. */
export const sameImage = (a: SourceImage | null, b: SourceImage | null) =>
  (a && openedImage(a)) === (b && openedImage(b));

/**
 * The part of an image a crop leaves (all of it, with none), as an image
 * that costs nothing: it shares the pixels of the one opened.
 */
export function partOf(image: SourceImage, crop: Crop | null): SourceImage {
  const of = openedImage(image);
  if (!crop) return of;
  const { width, height } = crop;
  const pixels = { data: new Uint8ClampedArray(0), width, height };
  return { ...of, pixels, part: { of, crop } };
}

/** Decodes animated GIFs off the main thread (see RenderClient). */
export type AnimationDecoder = {
  decodeAnimation(bytes: Uint8Array<ArrayBuffer>): Promise<Animation | null>;
};

/** Raster formats every current browser decodes with createImageBitmap. */
export const SUPPORTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
] as const;

/** Display names of the supported formats, in the order above. */
export const SUPPORTED_FORMAT_NAMES = [
  "PNG",
  "JPEG",
  "WebP",
  "GIF",
  "AVIF",
  "BMP",
];

/** The formats as prose: "PNG, JPEG, WebP, GIF, AVIF or BMP". */
const SUPPORTED_FORMATS_LABEL = `${SUPPORTED_FORMAT_NAMES.slice(0, -1).join(", ")} or ${SUPPORTED_FORMAT_NAMES.at(-1)}`;

/** The formats as a compact readout: "PNG · JPEG · … · BMP". */
export const SUPPORTED_FORMATS_SHORT = SUPPORTED_FORMAT_NAMES.join(" · ");

export class ImageLoadError extends Error {}

/**
 * What to tell the user when an image fails to load: an
 * {@link ImageLoadError}'s own message, else `fallback`. Unexpected errors
 * are logged, so they don't vanish behind the generic message.
 */
export function loadErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ImageLoadError) return error.message;
  console.error(error);
  return fallback;
}

type Size = { width: number; height: number };

/**
 * Pixels past which a failed decode is most likely this device running out
 * of memory, not a damaged file.
 */
export const LARGE_IMAGE_PIXELS = 40_000_000;

/** Longest side suggested for an image too large to open. */
const SUGGESTED_SIDE = 4000;

/**
 * The size an image of `size` is decoded at: the longest side at most
 * {@link MAX_IMAGE_SIZE}, the proportions kept. Null when it fits already.
 */
export function decodeSize(size: Size, max = MAX_IMAGE_SIZE): Size | null {
  const scale = max / Math.max(size.width, size.height);
  if (scale >= 1) return null;
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

const count = (n: number) => n.toLocaleString("en-US");

/** What to say when this device can't hold an image of `size`. */
export function tooLargeMessage(name: string, size: Size) {
  return `“${name}” is too large to open on this device (${count(size.width)} × ${count(size.height)} pixels). Reduce it to ${count(SUGGESTED_SIDE)} pixels on its longest side and try again.`;
}

/**
 * The image's size as shown (EXIF orientation applied), read by an image
 * element, which decodes no pixels until it's drawn. Null where it can't be
 * read that way.
 */
async function shownSize(file: File): Promise<Size | null> {
  if (typeof Image === "undefined") return null;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Unreadable image"));
      image.src = url;
    });
    const { naturalWidth: width, naturalHeight: height } = image;
    return width && height ? { width, height } : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Whether `bitmap` has the proportions of an image shown at `size`, give or
 * take the rounding of a resize.
 */
export function sameShape(bitmap: Size, size: Size) {
  const height = (bitmap.width * size.height) / size.width;
  return Math.abs(bitmap.height - height) <= 1;
}

/**
 * Decodes `file`, EXIF orientation applied: where the browser can, straight
 * at the working size, so a 48 MP photo never takes ~200 MB at full size.
 * Only the long side is asked for, so the browser keeps the proportions
 * whatever order it turns and resizes the image in. A full-size decode
 * otherwise, which the canvas scales down.
 */
async function decode(file: File, shown: Size | null) {
  const target = shown && decodeSize(shown);
  if (!shown || !target) return createImageBitmap(file);
  const bitmap = await createImageBitmap(
    file,
    shown.width >= shown.height
      ? { resizeWidth: target.width, resizeQuality: "high" }
      : { resizeHeight: target.height, resizeQuality: "high" },
  );
  if (sameShape(bitmap, shown)) return bitmap;
  bitmap.close();
  return createImageBitmap(file);
}

async function isGifFile(file: File) {
  if (file.type === "image/gif") return true;
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return String.fromCharCode(...magic) === "GIF8";
}

/**
 * Decodes an image file locally (EXIF orientation applied) and scales it down
 * so its longest edge is at most {@link MAX_IMAGE_SIZE}. An animated GIF is
 * decoded frame by frame with `decoder` (within the animation limits).
 * Throws an {@link ImageLoadError} with a user-facing message when the file
 * can't be used.
 */
export async function loadImageFile(
  file: File,
  decoder?: AnimationDecoder,
): Promise<SourceImage> {
  if (file.type === "image/svg+xml") {
    throw new ImageLoadError(
      `SVG files aren’t supported. Export “${file.name}” as PNG and try again.`,
    );
  }
  const gif = await isGifFile(file);
  // A file without a type (some apps paste images that way) gets a try:
  // the browser's decoder sniffs the format.
  if (file.type && !file.type.startsWith("image/") && !gif) {
    throw new ImageLoadError(
      `“${file.name}” is not an image. Choose a ${SUPPORTED_FORMATS_LABEL} file.`,
    );
  }

  if (decoder && gif) {
    const animated = await loadAnimation(file, decoder);
    if (animated) return animated;
  }

  const shown = await shownSize(file);
  // A failure with this much to hold is the device's memory, most likely.
  const large =
    !!shown && shown.width * shown.height > LARGE_IMAGE_PIXELS
      ? tooLargeMessage(file.name, shown)
      : null;

  let decoded: ImageBitmap;
  try {
    decoded = await decode(file, shown);
  } catch {
    throw new ImageLoadError(
      large ??
        `Your browser can’t read “${file.name}”. Convert it to PNG or JPEG and try again.`,
    );
  }

  const scale = Math.min(
    1,
    MAX_IMAGE_SIZE / Math.max(decoded.width, decoded.height),
  );
  const width = Math.max(1, Math.round(decoded.width * scale));
  const height = Math.max(1, Math.round(decoded.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    decoded.close();
    throw new ImageLoadError(large ?? "Couldn’t prepare the image.");
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(decoded, 0, 0, width, height);
  decoded.close();

  let data: Uint8ClampedArray<ArrayBuffer>;
  try {
    data = ctx.getImageData(0, 0, width, height).data;
  } catch (error) {
    // Out of memory while reading the pixels.
    if (error instanceof RangeError) {
      throw new ImageLoadError(large ?? "Couldn’t prepare the image.");
    }
    throw error;
  }
  const bitmap = await createImageBitmap(canvas);

  return { bitmap, pixels: { data, width, height }, name: file.name };
}

/**
 * Every frame of an animated GIF, or null for a single-frame GIF or one the
 * decoder can't read (the browser's own decoder gets a chance at it).
 */
async function loadAnimation(
  file: File,
  decoder: AnimationDecoder,
): Promise<SourceImage | null> {
  let animation: Animation | null;
  try {
    animation = await decoder.decodeAnimation(
      new Uint8Array(await file.arrayBuffer()),
    );
  } catch (error) {
    if (!(error instanceof GifLimitError)) return null;
    const millions = error.max / 1_000_000;
    throw new ImageLoadError(
      error.limit === "frames"
        ? `“${file.name}” has more than ${error.max} frames, the most an animation can have here. Trim the GIF and try again.`
        : error.limit === "screen"
          ? `“${file.name}” is too large to animate here: ${millions} million pixels per frame at most. Reduce its size and try again.`
          : `“${file.name}” is too large to animate here: ${millions} million pixels across all frames at most. Trim frames or reduce its size and try again.`,
    );
  }
  if (!animation) return null;

  // A frame that fails (out of memory) must not leave the others open.
  const settled = await Promise.allSettled(
    animation.frames.map(({ data, width, height }) =>
      createImageBitmap(new ImageData(data, width, height)),
    ),
  );
  const bitmaps = settled.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  try {
    const failure = settled.find((r) => r.status === "rejected");
    if (failure) throw failure.reason;
    return {
      bitmap: await createImageBitmap(bitmaps[0]),
      pixels: animation.frames[0],
      name: file.name,
      animation: { ...animation, bitmaps },
    };
  } catch (error) {
    bitmaps.forEach((bitmap) => bitmap.close());
    throw error;
  }
}
