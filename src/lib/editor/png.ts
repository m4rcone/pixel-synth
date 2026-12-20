import type { Pixels } from "./pixels";

/**
 * PNG encoder for exports, off the page in the render worker. Dithered
 * images use few colors, so a palette PNG at 1, 2, 4 or 8 bits per pixel is
 * much smaller than the RGBA PNG a canvas writes, with identical pixels.
 * Enlargement happens row by row, streamed into the browser's own deflate
 * (CompressionStream): no huge canvas, low memory even at ×8.
 */

const MAX_COLORS = 256;
/** Batch compressed input in ~1 MB writes. */
const WRITE_CHUNK = 1 << 20;

type Palette = { rgba: Uint8Array; count: number };

/** Palette and per-pixel indices, or null past 256 distinct RGBA colors. */
export function indexColors(
  pixels: Pixels,
): { palette: Palette; indices: Uint8Array } | null {
  const { data, width, height } = pixels;
  const indices = new Uint8Array(width * height);
  const lookup = new Map<number, number>();
  const rgba = new Uint8Array(MAX_COLORS * 4);

  for (let p = 0, i = 0; p < indices.length; p++, i += 4) {
    // Fully transparent pixels are all the same color.
    const alpha = data[i + 3];
    const key =
      alpha === 0
        ? 0
        : ((data[i] << 24) |
            (data[i + 1] << 16) |
            (data[i + 2] << 8) |
            alpha) >>>
          0;
    let index = lookup.get(key);
    if (index === undefined) {
      if (lookup.size === MAX_COLORS) return null;
      index = lookup.size;
      lookup.set(key, index);
      rgba.set(alpha === 0 ? [0, 0, 0, 0] : data.subarray(i, i + 4), index * 4);
    }
    indices[p] = index;
  }
  return { palette: { rgba, count: lookup.size }, indices };
}

export function bitDepthFor(colors: number): 1 | 2 | 4 | 8 {
  return colors <= 2 ? 1 : colors <= 4 ? 2 : colors <= 16 ? 4 : 8;
}

export type PngOptions = {
  /**
   * The density the file says it prints at, in pixels per meter (a pHYs
   * chunk): programs that lay out for print open it at that physical size.
   */
  pixelsPerMeter?: number;
};

/**
 * Encodes `pixels` enlarged `factor` times (nearest-neighbor) as a PNG:
 * indexed when it has at most 256 colors (any dither), else RGB or RGBA.
 */
export async function encodePng(
  pixels: Pixels,
  factor = 1,
  options: PngOptions = {},
): Promise<Blob> {
  return (
    (await encodeIndexedPng(pixels, factor, options)) ??
    (await encodeTruecolorPng(pixels, factor, options))
  );
}

/**
 * Encodes `pixels` enlarged `factor` times (nearest-neighbor) as an indexed
 * PNG. Returns null when the image has more than 256 colors.
 */
export async function encodeIndexedPng(
  pixels: Pixels,
  factor = 1,
  options: PngOptions = {},
): Promise<Blob | null> {
  const indexed = indexColors(pixels);
  if (!indexed) return null;
  return encodeIndices(
    indexed.indices,
    pixels.width,
    pixels.height,
    indexed.palette,
    factor,
    options,
  );
}

/**
 * Encodes a mask (1 where it is set, one value per pixel) enlarged `factor`
 * times as a 1-bit PNG: `set` where the mask is, `clear` elsewhere, or
 * nothing (transparent) without one. A plate of a separation.
 */
export function encodeMaskPng(
  mask: Uint8Array,
  width: number,
  height: number,
  colors: {
    set: readonly [number, number, number];
    clear: readonly [number, number, number] | null;
  },
  factor = 1,
  options: PngOptions = {},
): Promise<Blob> {
  const rgba = new Uint8Array(8);
  rgba.set(colors.clear ? [...colors.clear, 255] : [0, 0, 0, 0], 0);
  rgba.set([...colors.set, 255], 4);
  return encodeIndices(
    mask,
    width,
    height,
    { rgba, count: 2 },
    factor,
    options,
  );
}

/** An indexed PNG from one palette index per pixel. */
async function encodeIndices(
  indices: Uint8Array,
  sourceWidth: number,
  sourceHeight: number,
  palette: Palette,
  factor: number,
  options: PngOptions,
): Promise<Blob> {
  const pixels = { width: sourceWidth, height: sourceHeight };
  const width = pixels.width * factor;
  const depth = bitDepthFor(palette.count);
  const perByte = 8 / depth;

  const idat = await compressRows(
    pixels.height,
    factor,
    1 + Math.ceil((width * depth) / 8),
    (y, row) => {
      row.fill(0);
      const source = y * pixels.width;
      for (let x = 0; x < width; x++) {
        const index = indices[source + Math.floor(x / factor)];
        const byte = 1 + Math.floor(x / perByte);
        const shift = 8 - depth * ((x % perByte) + 1);
        row[byte] |= index << shift;
      }
    },
  );

  const plte = new Uint8Array(palette.count * 3);
  let lastTranslucent = -1;
  for (let c = 0; c < palette.count; c++) {
    plte.set(palette.rgba.subarray(c * 4, c * 4 + 3), c * 3);
    if (palette.rgba[c * 4 + 3] < 255) lastTranslucent = c;
  }
  const trns = new Uint8Array(lastTranslucent + 1);
  for (let c = 0; c < trns.length; c++) trns[c] = palette.rgba[c * 4 + 3];

  return pngBlob(
    header(width, pixels.height * factor, depth, COLOR_INDEXED),
    [
      ...density(options),
      ["PLTE", plte],
      ...(trns.length ? [["tRNS", trns] as const] : []),
    ],
    idat,
  );
}

/**
 * Encodes `pixels` enlarged `factor` times as an 8-bit RGB PNG, or RGBA
 * when any pixel isn't opaque: for images past 256 colors.
 */
export async function encodeTruecolorPng(
  pixels: Pixels,
  factor = 1,
  options: PngOptions = {},
): Promise<Blob> {
  const { data } = pixels;
  let opaque = true;
  for (let i = 3; i < data.length && opaque; i += 4) opaque = data[i] === 255;
  const channels = opaque ? 3 : 4;
  const width = pixels.width * factor;

  const idat = await compressRows(
    pixels.height,
    factor,
    1 + width * channels,
    (y, row) => {
      // row[0] stays 0: filter "None".
      let out = 1;
      for (let x = 0; x < pixels.width; x++) {
        const i = (y * pixels.width + x) * 4;
        for (let k = 0; k < factor; k++) {
          row[out++] = data[i];
          row[out++] = data[i + 1];
          row[out++] = data[i + 2];
          if (channels === 4) row[out++] = data[i + 3];
        }
      }
    },
  );

  return pngBlob(
    header(width, pixels.height * factor, 8, opaque ? COLOR_RGB : COLOR_RGBA),
    density(options),
    idat,
  );
}

/** The pHYs chunk of a density: the same on both axes, per meter. */
function density({ pixelsPerMeter }: PngOptions) {
  if (!pixelsPerMeter) return [];
  const data = new Uint8Array(9);
  const view = new DataView(data.buffer);
  const perMeter = Math.max(1, Math.round(pixelsPerMeter));
  view.setUint32(0, perMeter);
  view.setUint32(4, perMeter);
  data[8] = 1;
  return [["pHYs", data] as const];
}

const COLOR_RGB = 2;
const COLOR_INDEXED = 3;
const COLOR_RGBA = 6;

function header(width: number, height: number, depth: number, color: number) {
  const data = new Uint8Array(13);
  const view = new DataView(data.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  data[8] = depth;
  data[9] = color;
  // Compression, filter and interlace methods stay 0.
  return data;
}

/**
 * Deflates the image's scanlines: `fill` writes source row `y` (its filter
 * byte first) into `row`, which is repeated `factor` times. Streamed into
 * the browser's own deflate (CompressionStream): no huge buffer, low memory
 * even at ×8.
 */
async function compressRows(
  height: number,
  factor: number,
  rowLength: number,
  fill: (y: number, row: Uint8Array) => void,
) {
  const deflate = new CompressionStream("deflate");
  const writer = deflate.writable.getWriter();
  // Read while writing, or the stream's backpressure would stall the writes.
  const compressed = new Response(deflate.readable).arrayBuffer();

  const row = new Uint8Array(rowLength);
  let batch = new Uint8Array(Math.max(WRITE_CHUNK, row.length));
  let used = 0;
  for (let y = 0; y < height; y++) {
    fill(y, row);
    for (let k = 0; k < factor; k++) {
      if (used + row.length > batch.length) {
        await writer.write(batch.subarray(0, used));
        batch = new Uint8Array(batch.length);
        used = 0;
      }
      batch.set(row, used);
      used += row.length;
    }
  }
  if (used) await writer.write(batch.subarray(0, used));
  await writer.close();
  return new Uint8Array(await compressed);
}

/** A PNG file: signature, IHDR, the chunks given, IDAT and IEND. */
function pngBlob(
  ihdr: Uint8Array<ArrayBuffer>,
  chunks: (readonly [string, Uint8Array<ArrayBuffer>])[],
  idat: Uint8Array<ArrayBuffer>,
) {
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      ...chunk("IHDR", ihdr),
      ...chunks.flatMap(([type, data]) => chunk(type, data)),
      ...chunk("IDAT", idat),
      ...chunk("IEND", new Uint8Array(0)),
    ],
    { type: "image/png" },
  );
}

/** A PNG chunk as blob parts: length, type + data, CRC of type + data. */
function chunk(type: string, data: Uint8Array<ArrayBuffer>) {
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, data.length);
  const name = new Uint8Array([...type].map((c) => c.charCodeAt(0)));
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(data, crc32(name)) >>> 0);
  return [length, name, data, crc];
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/**
 * CRC-32 as PNG and ZIP use it; pass a previous result to continue it. The
 * result is a signed 32-bit integer (`>>> 0` gives the usual unsigned one).
 */
export function crc32(data: Uint8Array, previous?: number) {
  let c = previous === undefined ? 0xffffffff : ~previous;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return ~c;
}
