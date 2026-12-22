import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readGifInfo } from "@/lib/editor/gif/decode";

/** Where a file the site serves is on disk. */
export const publicFile = (path: string) =>
  join(process.cwd(), "public", path.slice(1));

/** Every file straight inside a folder of public, by its address. */
export const filesIn = (folder: string) =>
  readdirSync(publicFile(folder), { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => `${folder}/${entry.name}`);

/** A picture's size, from its own header. */
export function imageSize(path: string, file = publicFile(path)) {
  const data = readFileSync(file);
  switch (path.slice(path.lastIndexOf("."))) {
    case ".png":
      return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    case ".gif":
      return { width: data.readUInt16LE(6), height: data.readUInt16LE(8) };
    case ".jpg":
      return jpegSize(data, path);
    case ".webp":
      return webpSize(data, path);
    default:
      throw new Error(`${path} is no picture`);
  }
}

export const gifInfo = (path: string) =>
  readGifInfo(new Uint8Array(readFileSync(publicFile(path))));

function jpegSize(data: Buffer, path: string) {
  for (let i = 2; i + 9 < data.length; i += 2 + data.readUInt16BE(i + 2)) {
    const marker = data[i + 1];
    const frame = marker >= 0xc0 && marker <= 0xcf;
    if (frame && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return {
        width: data.readUInt16BE(i + 7),
        height: data.readUInt16BE(i + 5),
      };
    }
  }
  throw new Error(`${path} has no frame header`);
}

function webpSize(data: Buffer, path: string) {
  const kind = data.toString("latin1", 12, 16);
  if (kind === "VP8 ") {
    return {
      width: data.readUInt16LE(26) & 0x3fff,
      height: data.readUInt16LE(28) & 0x3fff,
    };
  }
  if (kind === "VP8L") {
    const bits = data.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") {
    return {
      width: data.readUIntLE(24, 3) + 1,
      height: data.readUIntLE(27, 3) + 1,
    };
  }
  throw new Error(`${path} is a WebP of an unknown kind`);
}
