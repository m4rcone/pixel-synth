import { resolve } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { encodeAnimation } from "../src/lib/editor/animation";
import { createPixels, type Rgb } from "../src/lib/editor/pixels";
import { encodePng } from "../src/lib/editor/png";

/** A PNG for a file input, each pixel's color given by `color`. */
export async function imageFile(
  name: string,
  width: number,
  height: number,
  color: (x: number, y: number) => Rgb,
) {
  const pixels = createPixels(width, height);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      pixels.data.set([...color(x, y), 255], i);
    }
  }
  const png = await encodePng(pixels);
  const buffer = Buffer.from(await png.arrayBuffer());
  return { name, mimeType: "image/png", buffer };
}

/** An animated GIF of `count` frames, for a file input. */
export function gifFile(
  name: string,
  width: number,
  height: number,
  count: number,
  color: (x: number, y: number, frame: number) => Rgb,
) {
  const frames = Array.from({ length: count }, (_, frame) => {
    const pixels = createPixels(width, height);
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        pixels.data.set([...color(x, y, frame), 255], i);
      }
    }
    return pixels;
  });
  const gif = encodeAnimation(frames, Array<number>(count).fill(100), 0);
  return { name, mimeType: "image/gif", buffer: Buffer.from(gif) };
}

/**
 * A settings link that changes nothing, `{"v":1}`, as links were before
 * images opened smaller: it opens an image whole.
 */
export const WHOLE_IMAGE = "s=eyJ2IjoxfQ";

/**
 * Opens one of the panel's folds, or closes it, by its title as it is read
 * ("More options for color").
 */
export function pressFold(page: Page, title: string) {
  return page.locator("summary", { hasText: title }).click();
}

/**
 * The editor's canvas, also behind an open list or dialog, which hide the
 * page from assistive technology.
 */
const editorCanvas = (page: Page) =>
  page.getByRole("application", { includeHidden: true }).locator("canvas");

/** A hash of what the editor's canvas shows. */
export function canvasPrint(page: Page) {
  return editorCanvas(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height);
    let hash = 0;
    for (let i = 0; i < data.length; i += 7) hash = (hash * 31 + data[i]) | 0;
    return hash;
  });
}

/**
 * The colors of the image on the editor's canvas ("#rrggbb"), the most
 * common first. Exact at 1:1 and above, where nothing is smoothed.
 */
export function canvasColors(page: Page) {
  return editorCanvas(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height);
    const counts = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
      // Around the image the canvas is clear.
      if (data[i + 3] === 0) continue;
      const color = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([color]) => `#${color.toString(16).padStart(6, "0")}`);
  });
}

/**
 * Drops a file on the middle of `target` the way the system hands it to the
 * browser: what the page doesn't take, the browser opens itself.
 */
export async function dropFile(page: Page, file: string, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const session = await page.context().newCDPSession(page);
  const data = { items: [], files: [resolve(file)], dragOperationsMask: 1 };
  for (const type of ["dragEnter", "dragOver", "drop"] as const) {
    await session.send("Input.dispatchDragEvent", { type, ...at, data });
  }
}
