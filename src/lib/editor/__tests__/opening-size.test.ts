import { describe, expect, it } from "vitest";
import { MAX_IMAGE_SIZE } from "@/lib/editor/resize";
import { renderPixels } from "@/lib/editor/pipeline";
import { OPENING_BOX, openingScale } from "@/lib/editor/opening";
import { createPixels } from "@/lib/editor/pixels";
import {
  DEFAULT_SETTINGS,
  MIN_SCALE,
  processedSize,
  renderSize,
  resolveScale,
} from "@/lib/editor/settings";
import { fitZoom } from "@/lib/editor/zoom";

describe("the size an image opens at", () => {
  it.each([
    // A photo, on its side and upright; a screenshot; a panorama.
    [1800, 1200, 840, 560],
    [2000, 1500, 747, 560],
    [1500, 2000, 420, 560],
    [2000, 1125, 900, 506],
    [2000, 300, 900, 135],
    [2000, 2000, 560, 560],
    // Never enlarged.
    [900, 560, 900, 560],
    [250, 250, 250, 250],
    [4, 4, 4, 4],
  ])("%i × %i opens at %i × %i", (width, height, ...expected) => {
    const size = processedSize({ width, height }, null);
    expect([size.width, size.height]).toEqual(expected);
    expect(renderSize({ width, height }, DEFAULT_SETTINGS)).toEqual(size);
  });

  it("gives way to a scale someone sets", () => {
    const image = { width: 1800, height: 1200 };
    expect(resolveScale(null, image)).toBeCloseTo(7 / 15);
    expect(resolveScale(1, image)).toBe(1);
    expect(processedSize(image, 1)).toEqual(image);
    expect(processedSize(image, 0.1)).toEqual({ width: 180, height: 120 });
  });

  it("is the one the image was opened with, where it has its own", () => {
    const image = { width: 1800, height: 1200, opening: 0.25 };
    expect(resolveScale(null, image)).toBe(0.25);
    expect(resolveScale(0.5, image)).toBe(0.5);
    expect(processedSize({ ...image, opening: 1 }, null)).toEqual({
      width: 1800,
      height: 1200,
    });
  });

  it.each([
    // Width and height of the canvas in the page's pixels, and the density.
    ["an iPhone", 393, 244, 3, 2],
    ["a large iPhone", 440, 244, 3, 2],
    ["an older iPhone", 375, 244, 2, 1],
    ["a Pixel", 412, 244, 2.625, 2],
    ["a Galaxy", 360, 244, 3, 2],
    ["an iPhone on its side", 852, 207, 3, 2],
    ["an iPad held upright", 820, 500, 2, 2],
    ["an iPad mini on its side", 773, 538, 2, 2],
    ["an iPad Air on its side", 820, 614, 2, 2],
    ["a 1366 × 768 laptop", 1006, 509, 1, 1],
  ])(
    "fills the canvas of %s, in whole steps",
    (_, width, height, density, dot) => {
      const canvas = { width, height, density };
      const image = { width: 1800, height: 1200 };
      const opening = openingScale(image, canvas);
      const size = processedSize({ ...image, opening }, null);
      // No more pixels than on a large screen.
      expect(size.width).toBeLessThanOrEqual(OPENING_BOX.width);
      expect(size.height).toBeLessThanOrEqual(OPENING_BOX.height);
      expect(fitZoom(canvas, size, density)).toBe(dot);
      const share = Math.max(
        (size.width * dot) / (width * density),
        (size.height * dot) / (height * density),
      );
      expect(share).toBeGreaterThan(0.95);
      expect(share).toBeLessThan(0.97);
      // An image that fits already is not enlarged.
      expect(openingScale({ width: 200, height: 100 }, canvas)).toBe(1);
    },
  );

  it.each([
    ["a 1080p screen", 1560, 836, 1],
    ["a laptop's", 1080, 767, 1],
    ["a sharper laptop's", 1152, 720, 2],
    ["one at 125%", 1176, 600, 1.25],
    ["a 5K screen", 2200, 1171, 2],
  ])("is the box's on %s", (_, width, height, density) => {
    const canvas = { width, height, density };
    for (const image of [
      { width: 1800, height: 1200 },
      { width: 2000, height: 1125 },
      { width: 1500, height: 2000 },
    ]) {
      expect(openingScale(image, canvas)).toBe(openingScale(image));
    }
  });

  it("is within the sizes the editor allows, whatever the image", () => {
    for (const other of [1, 40, 700, MAX_IMAGE_SIZE]) {
      for (const image of [
        { width: MAX_IMAGE_SIZE, height: other },
        { width: other, height: MAX_IMAGE_SIZE },
      ]) {
        const scale = resolveScale(null, image);
        expect(scale).toBeGreaterThan(MIN_SCALE);
        const { width, height } = processedSize(image, null);
        expect(width).toBeLessThanOrEqual(OPENING_BOX.width);
        expect(height).toBeLessThanOrEqual(OPENING_BOX.height);
      }
    }
  });

  it("is what the engine renders at", () => {
    const image = createPixels(1000, 1000);
    for (let i = 0; i < image.data.length; i += 4) {
      image.data.fill((i >> 4) & 255, i, i + 3);
      image.data[i + 3] = 255;
    }
    const render = (scale: number | null) =>
      renderPixels(image, { ...DEFAULT_SETTINGS, scale }, { dither: true })
        .pixels;
    const opened = render(null);
    expect([opened.width, opened.height]).toEqual([560, 560]);
    expect(opened.data).toEqual(render(0.56).data);
    expect(render(1).width).toBe(1000);
  });
});
