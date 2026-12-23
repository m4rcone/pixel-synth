import { describe, expect, it } from "vitest";
import { applyFilters, edgeLines, invertPixels, knockOut } from "../filters";
import { createStageCache, prepare, renderPixels } from "../pipeline";
import { clonePixels, createPixels, type Pixels, type Rgb } from "../pixels";
import {
  DEFAULT_FILTERS,
  DEFAULT_SETTINGS,
  FILTER_LIMITS,
  hasActiveFilters,
  type EditorSettings,
  type Knockout,
} from "../settings";

/** An image from a color (and an alpha, opaque without one) per pixel. */
function paint(
  width: number,
  height: number,
  at: (x: number, y: number) => number[],
): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = at(x, y);
      pixels.data.set([r, g, b, a], (y * width + x) * 4);
    }
  }
  return pixels;
}

const gray = (value: number) => [value, value, value];

/** Two flat areas side by side, `step` gray levels apart. */
const halves = (step: number, width = 16, height = 8) =>
  paint(width, height, (x) => gray(x < width / 2 ? 100 : 100 + step));

/** The lines of a row, to three decimals. */
const row = (lines: Float32Array, width: number, y = 3) =>
  [...lines.subarray(y * width, (y + 1) * width)].map(
    (line) => Math.round(line * 1000) / 1000,
  );

const settings = (patch: Partial<EditorSettings> = {}): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  ...patch,
});

const filters = (patch: Partial<typeof DEFAULT_FILTERS>) => ({
  ...DEFAULT_FILTERS,
  ...patch,
});

const color = (patch: Partial<EditorSettings["color"]>) => ({
  ...DEFAULT_SETTINGS.color,
  ...patch,
});

describe("edges", () => {
  it("finds none in a flat image", () => {
    const lines = edgeLines(
      paint(12, 9, () => [90, 140, 30]),
      1,
    );
    expect([...lines].every((line) => line === 0)).toBe(true);
  });

  it("draws a solid line two pixels wide along a large enough step", () => {
    // 48 levels: what the filter at its most draws solid.
    const lines = row(edgeLines(halves(48), 1), 16);
    expect(lines.slice(7, 9)).toEqual([1, 1]);
    // A pixel of skirt each side, and nothing beyond.
    expect(lines[6]).toBeGreaterThan(0);
    expect(lines[6]).toBeLessThan(0.5);
    expect(lines[9]).toBe(lines[6]);
    expect([...lines.slice(0, 6), ...lines.slice(10)]).toEqual(
      new Array(12).fill(0),
    );
    // The same on every row, the first and the last too.
    const all = edgeLines(halves(48), 1);
    expect(row(all, 16, 0)).toEqual(lines);
    expect(row(all, 16, 7)).toEqual(lines);
  });

  it("draws fainter lines for smaller steps, down to none", () => {
    const peak = (step: number, amount: number) =>
      Math.max(...edgeLines(halves(step), amount));
    expect(peak(48, 1)).toBe(1);
    expect(peak(30, 1)).toBeGreaterThan(0.2);
    expect(peak(30, 1)).toBeLessThan(0.8);
    // Under a quarter of that step: grain, not a contour.
    expect(peak(10, 1)).toBe(0);
    // Set lower, it takes a larger step for the same line.
    expect(peak(48, 0.5)).toBeGreaterThan(0);
    expect(peak(48, 0.5)).toBeLessThan(peak(48, 1));
    expect(peak(96, 0.5)).toBe(1);
    expect(peak(20, 0.5)).toBe(0);
    // Dark to light or light to dark, and along either axis.
    expect(peak(-48, 1)).toBe(1);
    const stacked = paint(8, 16, (_, y) => gray(y < 8 ? 100 : 148));
    expect(Math.max(...edgeLines(stacked, 1))).toBe(1);
  });

  it("finds no contour in a cutout's border", () => {
    // A flat subject on nothing: the black under the transparency isn't
    // part of the picture.
    const subject = (alpha: number) =>
      paint(16, 12, (x, y) =>
        x > 4 && x < 11 && y > 3 && y < 9 ? gray(210) : [0, 0, 0, alpha],
      );
    expect(Math.max(...edgeLines(subject(0), 1))).toBe(0);
    // On black, the same subject has one all around.
    expect(Math.max(...edgeLines(subject(255), 1))).toBe(1);
  });

  it("goes around a tile's edges", () => {
    // The step in the middle comes back where the right edge meets the
    // left one.
    const tile = row(edgeLines(halves(48), 1, true), 16);
    expect([tile[0], tile[15]]).toEqual([1, 1]);
    expect(tile.slice(7, 9)).toEqual([1, 1]);
    const image = row(edgeLines(halves(48), 1, false), 16);
    expect([image[0], image[15]]).toEqual([0, 0]);
  });

  it("draws the contours of the image as it came, over what the filters make of it", () => {
    const source = halves(48);
    // Washed out: 100 and 148 at twice the brightness.
    const bright = clonePixels(source);
    applyFilters(bright, filters({ brightness: 2, edges: 1 }));
    const reds = (pixels: Pixels, y = 3) =>
      Array.from({ length: 16 }, (_, x) => pixels.data[(y * 16 + x) * 4]);
    expect(reds(bright).slice(0, 6)).toEqual(new Array(6).fill(200));
    expect(reds(bright).slice(7, 9)).toEqual([0, 0]);
    expect(reds(bright).slice(10)).toEqual(new Array(6).fill(255));
    // Blurred: the lines stay as sharp as without the blur.
    const blurred = clonePixels(source);
    applyFilters(blurred, filters({ blur: 3, edges: 1 }));
    expect(reds(blurred).slice(7, 9)).toEqual([0, 0]);
    expect(reds(blurred)[4]).toBeGreaterThan(100);
    // Alpha is no business of a filter.
    expect(bright.data[3]).toBe(255);
  });

  it("darkens every color alike under a line", () => {
    const source = paint(16, 8, (x) => (x < 8 ? [200, 120, 40] : [40, 20, 8]));
    const lines = edgeLines(source, 0.4);
    const drawn = clonePixels(source);
    applyFilters(drawn, filters({ edges: 0.4 }));
    for (let p = 0; p < lines.length; p++) {
      for (let c = 0; c < 3; c++) {
        expect(
          Math.abs(
            drawn.data[p * 4 + c] - source.data[p * 4 + c] * (1 - lines[p]),
          ),
        ).toBeLessThanOrEqual(0.5);
      }
    }
    expect(Math.max(...lines)).toBeGreaterThan(0);
    expect(Math.max(...lines)).toBeLessThan(1);
  });

  it("is a filter like the others: off by default, within its range", () => {
    expect(DEFAULT_FILTERS.edges).toBe(0);
    expect(FILTER_LIMITS.edges).toEqual({ min: 0, max: 1 });
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters(filters({ edges: 0.01 }))).toBe(true);
    // Off, the image is left as it is.
    const source = halves(120);
    const untouched = clonePixels(source);
    applyFilters(untouched, DEFAULT_FILTERS);
    expect(untouched.data).toEqual(source.data);
  });

  it("shows in the render", () => {
    const source = halves(48, 48, 32);
    // No dither, and a threshold under both halves: all is lit but the line.
    const look = settings({ algorithm: "none", threshold: 90 });
    const lit = ({ pixels }: { pixels: Pixels }) =>
      [4, 23, 24, 44].map((x) => pixels.data[(10 * 48 + x) * 4]);
    expect(lit(renderPixels(source, look, { dither: true }))).toEqual([
      255, 255, 255, 255,
    ]);
    expect(
      lit(
        renderPixels(
          source,
          { ...look, filters: filters({ edges: 1 }) },
          { dither: true },
        ),
      ),
    ).toEqual([255, 0, 0, 255]);
  });
});

describe("the negative", () => {
  it("turns every color around the middle and keeps alpha", () => {
    const pixels = paint(2, 1, (x) =>
      x ? [0, 128, 255, 0] : [10, 200, 255, 77],
    );
    invertPixels(pixels);
    expect([...pixels.data]).toEqual([245, 55, 0, 77, 255, 127, 0, 0]);
    invertPixels(pixels);
    expect([...pixels.data]).toEqual([10, 200, 255, 77, 0, 128, 255, 0]);
  });

  /** Every tone and hue, with a translucent band. */
  const picture = () =>
    paint(40, 30, (x, y) => [
      (x * 255) / 39,
      (y * 255) / 29,
      ((x + y) * 255) / 68,
      x > 30 ? 120 : 255,
    ]);

  it.each([
    ["1-bit", settings()],
    ["1-bit on a screen", settings({ algorithm: "halftone" })],
    [
      "a palette",
      settings({ algorithm: "bayer-4-4", color: color({ mode: "palette" }) }),
    ],
    ["CMYK", settings({ color: color({ mode: "cmyk" }) })],
    ["RGB", settings({ color: color({ mode: "rgb" }) })],
  ])("%s: the render is the render of the negative", (_, look) => {
    const source = picture();
    const negative = clonePixels(source);
    invertPixels(negative);
    expect(
      renderPixels(source, { ...look, invert: true }, { dither: true }).pixels
        .data,
    ).toEqual(renderPixels(negative, look, { dither: true }).pixels.data);
    // And not the image's own.
    expect(
      renderPixels(source, { ...look, invert: true }, { dither: true }).pixels
        .data,
    ).not.toEqual(renderPixels(source, look, { dither: true }).pixels.data);
  });

  it("is taken after the filters", () => {
    const source = picture();
    const adjusted = filters({
      contrast: 0.5,
      blackPoint: 30,
      blur: 1,
      edges: 1,
    });
    const filtered = prepare(source, settings({ filters: adjusted }), false);
    invertPixels(filtered);
    expect(
      prepare(source, settings({ filters: adjusted, invert: true }), false)
        .data,
    ).toEqual(filtered.data);
  });

  it("leaves the source alone, with a stage cache or without", () => {
    const source = picture();
    const before = new Uint8ClampedArray(source.data);
    const stages = createStageCache(2 ** 24);
    const look = settings({ invert: true });
    const cached = renderPixels(source, look, { dither: true, stages });
    expect(
      renderPixels(source, look, { dither: true, stages }).pixels.data,
    ).toEqual(cached.pixels.data);
    expect(renderPixels(source, look, { dither: true }).pixels.data).toEqual(
      cached.pixels.data,
    );
    // Turned off again, the cache doesn't hand back the negative.
    expect(
      renderPixels(source, settings(), { dither: true, stages }).pixels.data,
    ).toEqual(renderPixels(source, settings(), { dither: true }).pixels.data);
    expect(source.data).toEqual(before);
  });
});

describe("the knockout", () => {
  const knockout = (patch: Partial<Knockout> = {}): Knockout => ({
    enabled: true,
    color: "#000000",
    tolerance: 0,
    feather: 0,
    ...patch,
  });

  /** One pixel through the knockout. */
  const cut = (pixel: number[], options: Knockout) => {
    const pixels = paint(1, 1, () => pixel);
    knockOut(pixels, options);
    return [...pixels.data];
  };

  it("takes the color itself, and what is within the tolerance", () => {
    expect(cut([0, 0, 0], knockout())).toEqual([0, 0, 0, 0]);
    expect(cut([1, 0, 0], knockout())).toEqual([1, 0, 0, 255]);
    // 10% of the way from black to white is a gray of 25.5.
    const near = knockout({ tolerance: 10 });
    expect(cut([25, 25, 25], near)[3]).toBe(0);
    expect(cut([26, 26, 26], near)).toEqual([26, 26, 26, 255]);
    // In every direction: 44 levels of one channel alone are as far.
    expect(cut([44, 0, 0], near)[3]).toBe(0);
    expect(cut([45, 0, 0], near)).toEqual([45, 0, 0, 255]);
    // Any color can go.
    const orange = knockout({ color: "#ff8800", tolerance: 5 });
    expect(cut([255, 136, 0], orange)[3]).toBe(0);
    expect(cut([250, 130, 10], orange)[3]).toBe(0);
    expect(cut([255, 255, 255], orange)).toEqual([255, 255, 255, 255]);
    // At their most, everything does.
    expect(cut([255, 255, 255], knockout({ tolerance: 100 }))[3]).toBe(0);
  });

  it("fades over the feather, and leaves the rest alone", () => {
    const soft = knockout({ tolerance: 10, feather: 20 });
    // A gray of 25.5 is where the fade starts, of 76.5 where it ends.
    expect(cut(gray(25), soft)[3]).toBe(0);
    const alphas = [30, 40, 51, 60, 70].map(
      (value) => cut(gray(value), soft)[3],
    );
    expect(alphas).toEqual([...alphas].sort((a, b) => a - b));
    expect(alphas[0]).toBeGreaterThan(0);
    expect(alphas[2]).toBe(128);
    expect(alphas[4]).toBeLessThan(255);
    expect(cut(gray(77), soft)).toEqual([77, 77, 77, 255]);
    expect(cut([200, 30, 90], soft)).toEqual([200, 30, 90, 255]);
  });

  it("moves what fades away from the color, so that over it the image is the same", () => {
    const over = ([r, g, b, a]: number[], key: Rgb) =>
      [r, g, b].map((value, c) => key[c] + ((value - key[c]) * a) / 255);
    const cases: [number[], Knockout, Rgb][] = [
      [gray(64), knockout({ feather: 50 }), [0, 0, 0]],
      [[90, 40, 20], knockout({ tolerance: 5, feather: 40 }), [0, 0, 0]],
      [
        [230, 215, 200],
        knockout({ color: "#ffffff", feather: 30 }),
        [255, 255, 255],
      ],
      [
        [60, 90, 200],
        knockout({ color: "#2040c0", tolerance: 2, feather: 30 }),
        [32, 64, 192],
      ],
    ];
    for (const [pixel, options, key] of cases) {
      const [r, g, b, a] = cut(pixel, options);
      expect(a).toBeGreaterThan(0);
      expect(a).toBeLessThan(255);
      // Further from the color than it was.
      const far = (color: number[]) =>
        Math.hypot(...color.slice(0, 3).map((value, c) => value - key[c]));
      expect(far([r, g, b])).toBeGreaterThan(far(pixel));
      // Rounded to whole levels twice: a level or two at most.
      over([r, g, b, a], key).forEach((value, c) =>
        expect(Math.abs(value - pixel[c])).toBeLessThan(2.5),
      );
    }
  });

  it("keeps what is transparent so, and thins what is partly", () => {
    const soft = knockout({ feather: 50 });
    expect(cut([64, 64, 64, 0], soft)).toEqual([64, 64, 64, 0]);
    const whole = cut(gray(64), soft)[3];
    expect(cut([64, 64, 64, 128], soft)[3]).toBe(
      Math.round((whole * 128) / 255),
    );
    // Past the feather, alpha is as it was.
    expect(cut([200, 200, 200, 40], soft)).toEqual([200, 200, 200, 40]);
  });

  /** A red disc on black, soft at its rim. */
  const disc = () =>
    paint(48, 48, (x, y) => {
      const lit = Math.min(
        1,
        Math.max(0, (20 - Math.hypot(x - 24, y - 24)) / 8),
      );
      return [230 * lit, 40 * lit, 30 * lit];
    });

  const palette = settings({
    color: color({ mode: "palette", palette: "pico8" }),
  });
  const alphaAt = (pixels: Pixels, x: number, y: number) =>
    pixels.data[(y * pixels.width + x) * 4 + 3];

  it("cuts the color out of the render, its soft edge as dots", () => {
    const whole = renderPixels(disc(), palette, { dither: true }).pixels;
    expect(alphaAt(whole, 1, 1)).toBe(255);
    const { pixels } = renderPixels(
      disc(),
      { ...palette, knockout: knockout({ tolerance: 5, feather: 60 }) },
      { dither: true },
    );
    // The black around the disc is gone, the disc is there.
    expect(alphaAt(pixels, 1, 1)).toBe(0);
    expect(alphaAt(pixels, 24, 24)).toBe(255);
    // In between, whole pixels: more of them the nearer the disc.
    const ring = (from: number, to: number) => {
      let opaque = 0;
      let count = 0;
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 48; x++) {
          const radius = Math.hypot(x - 24, y - 24);
          if (radius < from || radius >= to) continue;
          expect([0, 255]).toContain(alphaAt(pixels, x, y));
          opaque += +(alphaAt(pixels, x, y) === 255);
          count++;
        }
      }
      return opaque / count;
    };
    const [inner, middle, outer] = [ring(13, 15), ring(15, 17), ring(17, 19)];
    expect(inner).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(outer);
    expect(outer).toBeGreaterThan(0);
    expect(inner).toBeLessThanOrEqual(1);
  });

  it("does nothing until it is turned on", () => {
    const off = {
      ...palette,
      knockout: knockout({ enabled: false, tolerance: 50 }),
    };
    expect(renderPixels(disc(), off, { dither: true }).pixels.data).toEqual(
      renderPixels(disc(), palette, { dither: true }).pixels.data,
    );
  });

  it("cuts a hard edge without a dither, and keeps its fade without a render", () => {
    const soft = knockout({ tolerance: 5, feather: 60 });
    const hard = renderPixels(
      disc(),
      { ...palette, algorithm: "none", knockout: soft },
      { dither: true },
    ).pixels;
    // Every row is transparent, then opaque, then transparent: no dots.
    for (let y = 0; y < 48; y++) {
      let changes = 0;
      for (let x = 1; x < 48; x++) {
        changes += +(alphaAt(hard, x, y) !== alphaAt(hard, x - 1, y));
      }
      expect([0, 2]).toContain(changes);
    }
    const prepared = prepare(disc(), settings({ knockout: soft }), false);
    const partial = [...prepared.data].filter(
      (value, i) => i % 4 === 3 && value > 0 && value < 255,
    );
    expect(partial.length).toBeGreaterThan(100);
  });

  it("looks for the color in the image as adjusted", () => {
    const white = paint(8, 8, () => [255, 255, 255]);
    const black = knockout({ tolerance: 5 });
    // White is kept; its negative is the color that goes.
    expect(
      alphaAt(
        renderPixels(white, settings({ knockout: black }), { dither: true })
          .pixels,
        3,
        3,
      ),
    ).toBe(255);
    expect(
      alphaAt(
        renderPixels(white, settings({ knockout: black, invert: true }), {
          dither: true,
        }).pixels,
        3,
        3,
      ),
    ).toBe(0);
    // Levels that crush a dark gray to black take it out too.
    const dark = paint(8, 8, () => gray(40));
    const crushed = settings({
      knockout: black,
      filters: filters({ blackPoint: 60 }),
    });
    expect(
      alphaAt(renderPixels(dark, crushed, { dither: true }).pixels, 3, 3),
    ).toBe(0);
    expect(
      alphaAt(
        renderPixels(dark, settings({ knockout: black }), { dither: true })
          .pixels,
        3,
        3,
      ),
    ).toBe(255);
  });

  it("renders the same with a stage cache, whatever changes", () => {
    const source = disc();
    const before = new Uint8ClampedArray(source.data);
    const stages = createStageCache(2 ** 24);
    const runs = [
      palette,
      { ...palette, knockout: knockout({ tolerance: 5, feather: 60 }) },
      { ...palette, knockout: knockout({ tolerance: 5, feather: 20 }) },
      { ...palette, knockout: knockout({ color: "#e62820", tolerance: 20 }) },
      { ...palette, knockout: knockout({ enabled: false, tolerance: 5 }) },
      palette,
    ];
    for (const look of [...runs, ...runs]) {
      expect(
        renderPixels(source, look, { dither: true, stages }).pixels.data,
      ).toEqual(renderPixels(source, look, { dither: true }).pixels.data);
    }
    expect(source.data).toEqual(before);
  });
});
