import { inflateSync } from "node:zlib";

/** Channels of each color type; an indexed pixel is one of its palette's. */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/**
 * The pixels of a PNG, for the pages that are images themselves (og-card.tsx),
 * at build time. It reads what the site's pictures are saved as: up to 8 bits
 * a channel, not interlaced.
 */
export function readPng(file: Buffer) {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const [depth, type, , , interlace] = file.subarray(24, 29);
  const channels = CHANNELS[type];
  if (depth > 8 || interlace || !channels) {
    throw new Error("A PNG this reader doesn’t know");
  }

  let palette: Uint8Array = new Uint8Array();
  let alpha: Uint8Array = new Uint8Array();
  const parts: Uint8Array[] = [];
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at);
    const name = file.toString("latin1", at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + length);
    if (name === "PLTE") palette = body;
    if (name === "tRNS") alpha = body;
    if (name === "IDAT") parts.push(body);
    at += length + 12;
  }

  const lines = inflateSync(Buffer.concat(parts));
  const stride = Math.ceil((width * channels * depth) / 8);
  const step = Math.max(1, (channels * depth) / 8);
  const data = new Uint8ClampedArray(width * height * 4);
  let above = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    const line = unfilter(
      lines[start],
      lines.subarray(start + 1, start + 1 + stride),
      above,
      step,
    );
    const sample = (n: number) =>
      depth === 8
        ? line[n]
        : (line[(n * depth) >> 3] >> (8 - depth - ((n * depth) & 7))) &
          ((1 << depth) - 1);
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * 4;
      if (type === 3) {
        const index = sample(x);
        data.set(palette.subarray(index * 3, index * 3 + 3), to);
        data[to + 3] = alpha[index] ?? 255;
      } else {
        const level = (n: number) =>
          (sample(x * channels + n) * 255) / ((1 << depth) - 1);
        const color = type === 2 || type === 6;
        for (let n = 0; n < 3; n++) data[to + n] = level(color ? n : 0);
        data[to + 3] = type >= 4 ? level(channels - 1) : 255;
      }
    }
    above = line;
  }
  return { width, height, data };
}

/** A line's bytes back from what its filter left of them. */
function unfilter(
  filter: number,
  line: Uint8Array,
  above: Uint8Array,
  step: number,
) {
  const out = new Uint8Array(line.length);
  for (let i = 0; i < line.length; i++) {
    const left = i < step ? 0 : out[i - step];
    const up = above[i];
    const corner = i < step ? 0 : above[i - step];
    out[i] = line[i] + predict(filter, left, up, corner);
  }
  return out;
}

function predict(filter: number, left: number, up: number, corner: number) {
  if (filter === 1) return left;
  if (filter === 2) return up;
  if (filter === 3) return (left + up) >> 1;
  if (filter !== 4) return 0;
  const guess = left + up - corner;
  const [a, b, c] = [left, up, corner].map((n) => Math.abs(guess - n));
  return a <= b && a <= c ? left : b <= c ? up : corner;
}
