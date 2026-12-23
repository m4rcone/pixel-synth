import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { encodePng } from "@/lib/editor/png";
import { readPng } from "@/lib/read-png";
import { imageSize, publicFile } from "./public-files";

const WIDTH = 37;
const HEIGHT = 11;

/** Pixels in `count` colors, the last of them transparent if asked to. */
function picture(count: number, transparent = false) {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let p = 0; p < WIDTH * HEIGHT; p++) {
    const n = (p * 7) % count;
    const clear = transparent && n === count - 1;
    data.set(
      clear ? [0, 0, 0, 0] : [(n * 53) % 256, n % 256, (n * 17) % 256, 255],
      p * 4,
    );
  }
  return { width: WIDTH, height: HEIGHT, data };
}

describe("readPng", () => {
  // The editor's encoder writes 1, 2, 4 and 8 bits a pixel, and full color.
  it.each([2, 4, 16, 200, 400])(
    "reads back %d colors as the editor saves them",
    async (count) => {
      const pixels = picture(count);
      const blob = await encodePng(pixels);
      expect(readPng(Buffer.from(await blob.arrayBuffer()))).toEqual(pixels);
    },
  );

  it("reads back transparent pixels", async () => {
    const pixels = picture(5, true);
    const blob = await encodePng(pixels);
    const { data } = readPng(Buffer.from(await blob.arrayBuffer()));
    const alpha = (bytes: Uint8ClampedArray) =>
      bytes.filter((_, n) => n % 4 === 3);
    expect(alpha(data)).toEqual(alpha(pixels.data));
  });

  it("undoes every filter a line can have", () => {
    const width = 4;
    const rows = Array.from({ length: 5 }, (_, y) =>
      Array.from({ length: width * 3 }, (_, i) => (y * 41 + i * 29) % 256),
    );
    const paeth = (a: number, b: number, c: number) => {
      const p = a + b - c;
      const [pa, pb, pc] = [a, b, c].map((n) => Math.abs(p - n));
      return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    };
    // Row n is written with filter n: none, sub, up, average, Paeth.
    const lines = rows.flatMap((row, y) => [
      y,
      ...row.map((value, i) => {
        const left = i < 3 ? 0 : row[i - 3];
        const up = y ? rows[y - 1][i] : 0;
        const corner = y && i >= 3 ? rows[y - 1][i - 3] : 0;
        const guess = [0, left, up, (left + up) >> 1, paeth(left, up, corner)];
        return (value - guess[y]) & 255;
      }),
    ]);
    const chunk = (name: string, body: Buffer) => {
      const head = Buffer.alloc(8);
      head.writeUInt32BE(body.length);
      head.write(name, 4, "latin1");
      return Buffer.concat([head, body, Buffer.alloc(4)]);
    };
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(rows.length, 4);
    header.set([8, 2, 0, 0, 0], 8);
    const { data } = readPng(
      Buffer.concat([
        Buffer.alloc(8),
        chunk("IHDR", header),
        chunk("IDAT", deflateSync(Buffer.from(lines))),
        chunk("IEND", Buffer.alloc(0)),
      ]),
    );
    const expected = rows.flatMap((row) =>
      row.flatMap((value, i) => (i % 3 === 2 ? [value, 255] : [value])),
    );
    expect([...data]).toEqual(expected);
  });

  it("reads the site's own pictures", () => {
    for (const src of ["/stage/ink.png", "/bust/knoll.png"]) {
      const { width, height, data } = readPng(readFileSync(publicFile(src)));
      expect({ width, height }).toEqual(imageSize(src));
      expect(new Set(data.filter((_, n) => n % 4 === 3))).toEqual(
        new Set([255]),
      );
    }
  });
});
