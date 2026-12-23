import { describe, expect, it } from "vitest";
import { ALGORITHMS, type AlgorithmId } from "@/lib/algorithms";
import { PALETTE_PRESETS } from "@/lib/palettes";
import {
  diffusesError,
  dither,
  getMethod,
  type ScreenOptions,
} from "../dither";
import { applyFilters } from "../filters";
import {
  bayerMatrix,
  ERROR_KERNELS,
  voidAndCluster,
  type ErrorKernel,
} from "../matrices";
import {
  createNearest,
  ditherToPalette,
  extractPalette,
} from "../palette-dither";
import { createStageCache, renderPixels } from "../pipeline";
import {
  createPixels,
  hexToRgb,
  luma,
  luminance,
  transparentMask,
  type Pixels,
} from "../pixels";
import { resizeArea } from "../resize";
import { BAND_BLEND } from "../tone-mapping";
import {
  DEFAULT_FILTERS,
  DEFAULT_SETTINGS,
  dotsAreInk,
  orderedTones,
  SCAN_DEFAULTS,
  SCREEN_SHAPES,
  type EditorSettings,
} from "../settings";

function gradient(width: number, height: number): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const v = (x / (width - 1)) * 255;
      pixels.data.set([v, v, v, 255], i);
    }
  }
  return pixels;
}

function flat(value: number, size: number) {
  return new Float32Array(size * size).fill(value);
}

const mean = (bits: Uint8Array) =>
  bits.reduce((sum, v) => sum + v, 0) / bits.length;

describe("threshold matrices", () => {
  it.each([2, 4, 8])("Bayer %i×%i is a permutation of 0…n²−1", (size) => {
    const { ranks } = bayerMatrix(size);
    expect([...ranks].sort((a, b) => a - b)).toEqual(
      Array.from({ length: size * size }, (_, i) => i),
    );
  });

  it("Bayer 4×4 matches the canonical matrix", () => {
    expect([...bayerMatrix(4).ranks]).toEqual([
      0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
    ]);
  });

  it("void-and-cluster produces a deterministic permutation", () => {
    const a = voidAndCluster(16);
    const b = voidAndCluster(16);
    expect([...a.ranks]).toEqual([...b.ranks]);
    expect(new Set(a.ranks).size).toBe(256);
    expect(Math.max(...a.ranks)).toBe(255);
  });

  it("void-and-cluster spreads the first levels evenly (blue noise)", () => {
    // The 16 lowest ranks of a 16×16 array should land one per 4×4 block
    // far more often than a random placement would.
    const { ranks, size } = voidAndCluster(16);
    const blocks = new Set<number>();
    ranks.forEach((rank, p) => {
      if (rank < 16) {
        const bx = Math.floor((p % size) / 4);
        const by = Math.floor(Math.floor(p / size) / 4);
        blocks.add(by * 4 + bx);
      }
    });
    expect(blocks.size).toBeGreaterThanOrEqual(13);
  });
});

describe("error kernels", () => {
  it.each(Object.entries(ERROR_KERNELS))(
    "%s weights sum correctly",
    (name, kernel) => {
      const total =
        kernel.taps.reduce((sum, [, , w]) => sum + w, 0) / kernel.divisor;
      expect(total).toBeCloseTo(name === "atkinson" ? 6 / 8 : 1, 10);
    },
  );
});

describe("dither", () => {
  // Characters stand for a tone by their weight; the heaviest inks under
  // half its cell (see ascii.test.ts).
  it.each(ALGORITHMS.filter((a) => a.category !== "ascii").map((a) => a.slug))(
    "%s outputs only 0/255 and preserves average tone",
    (slug) => {
      const size = 64;
      const bits = dither(flat(64, size), size, size, slug);
      expect(bits.every((v) => v === 0 || v === 255)).toBe(true);
      // 25% gray → roughly 25% white pixels. Atkinson discards 1/4 of the
      // error by design, which darkens shadows a little.
      expect(mean(bits) / 255).toBeGreaterThan(
        slug === "atkinson" ? 0.15 : 0.18,
      );
      expect(mean(bits) / 255).toBeLessThan(0.32);
    },
  );

  it("error diffusion does not lose error to clipping", () => {
    // A near-white field must stay near-white. With 8-bit clipped error
    // buffers, negative error is lost and bright fields drift.
    const size = 64;
    const bits = dither(flat(250, size), size, size, "floyd-steinberg");
    expect(mean(bits) / 255).toBeCloseTo(250 / 255, 1);
  });

  it("is deterministic, including random dither", () => {
    const g = flat(100, 32);
    expect(dither(g, 32, 32, "random-dither")).toEqual(
      dither(g, 32, 32, "random-dither"),
    );
  });

  it.each(ALGORITHMS.map((a) => a.slug).filter(fixedKernel))(
    "%s diffuses exactly like a plain bounds-checked loop",
    (slug) => {
      const method = getMethod(slug);
      if (method.kind !== "diffusion") throw new Error("not diffusion");
      // The loop skips bounds checks away from the edges; sizes below, at and
      // past the kernel's reach cover both paths.
      for (const [width, height] of [
        [1, 1],
        [2, 5],
        [5, 2],
        [6, 6],
        [33, 17],
      ]) {
        const gray = Float32Array.from(
          { length: width * height },
          (_, p) => (p * 97) % 256,
        );
        const holes = Uint8Array.from(gray, (_, p) => (p % 7 === 3 ? 1 : 0));
        for (const transparent of [null, holes]) {
          for (const diffusion of [1, 0.6]) {
            expect(
              dither(
                gray,
                width,
                height,
                slug,
                diffusion,
                undefined,
                0,
                transparent,
              ),
            ).toEqual(
              plainDiffusion(
                gray,
                width,
                height,
                method,
                diffusion,
                transparent,
              ),
            );
          }
        }
      }
    },
  );
});

describe("palette diffusion", () => {
  it.each(ALGORITHMS.map((a) => a.slug).filter(fixedKernel))(
    "%s matches a plain bounds-checked loop in both modes",
    (slug) => {
      const colors = ["#000000", "#5f574f", "#ff004d", "#29adff", "#fff1e8"];
      for (const [width, height] of [
        [1, 1],
        [2, 5],
        [5, 2],
        [6, 6],
        [33, 17],
      ]) {
        const src = createPixels(width, height);
        for (let p = 0; p < width * height; p++) {
          src.data.set(
            [(p * 97) % 256, (p * 57) % 256, (p * 31) % 256, 255],
            p * 4,
          );
        }
        const holes = createPixels(width, height);
        holes.data.set(src.data);
        for (let p = 3; p < width * height; p += 7) holes.data[p * 4 + 3] = 0;
        for (const image of [src, holes]) {
          for (const match of ["color", "brightness"] as const) {
            for (const diffusion of [1, 0.6]) {
              expect(
                ditherToPalette(image, slug, colors, match, diffusion).data,
              ).toEqual(
                plainPalette(image, slug, colors, match, diffusion).data,
              );
            }
          }
        }
      }
    },
  );
});

/** Error diffusion with a fixed kernel (not Ostromoukhov's variable one). */
function fixedKernel(slug: AlgorithmId) {
  const method = getMethod(slug);
  return method.kind === "diffusion" && !method.variable;
}

/**
 * Where a pixel's error goes, written the obvious way: every tap inside the
 * image, with the share of transparent ones handed to the others (`add`
 * gets the scaled weight).
 */
function spreadPlain(
  kernel: ErrorKernel,
  x: number,
  y: number,
  dir: number,
  width: number,
  height: number,
  transparent: Uint8Array | null,
  add: (q: number, weight: number) => void,
) {
  const total = kernel.taps.reduce((sum, [, , weight]) => sum + weight, 0);
  const inside = kernel.taps.filter(([dx, dy]) => {
    const nx = x + dx * dir;
    return nx >= 0 && nx < width && y + dy < height;
  });
  const at = ([dx, dy]: readonly number[]) => (y + dy) * width + x + dx * dir;
  const lost = inside
    .filter((tap) => transparent?.[at(tap)])
    .reduce((sum, [, , weight]) => sum + weight, 0);
  if (lost >= total) return;
  const scale = lost === 0 ? 1 : total / (total - lost);
  for (const tap of inside) {
    if (!transparent?.[at(tap)]) add(at(tap), scale * tap[2]);
  }
}

/**
 * Palette error diffusion written the obvious way (per tap, bounds-checked),
 * to check the fast loops against.
 */
function plainPalette(
  src: Pixels,
  slug: AlgorithmId,
  colors: string[],
  match: "color" | "brightness",
  diffusion: number,
): Pixels {
  const method = getMethod(slug);
  if (method.kind !== "diffusion") throw new Error("not diffusion");
  const { kernel, serpentine } = method;
  const { width, height, data } = src;
  const palette = colors.map(hexToRgb);
  const transparent = transparentMask(src);
  const indices = new Uint8Array(width * height);
  const spread = (
    x: number,
    y: number,
    dir: number,
    add: (q: number, weight: number) => void,
  ) => spreadPlain(kernel, x, y, dir, width, height, transparent, add);
  let ramp = palette;

  if (match === "brightness") {
    const levels = palette.length;
    const step = 255 / (levels - 1);
    const gray = luminance(src);
    for (let y = 0; y < height; y++) {
      const dir = serpentine && y % 2 === 1 ? -1 : 1;
      for (let s = 0; s < width; s++) {
        const x = dir === 1 ? s : width - 1 - s;
        const p = y * width + x;
        if (transparent?.[p]) continue;
        const v = Math.min(255, Math.max(0, gray[p]));
        const index = Math.min(levels - 1, Math.max(0, Math.round(v / step)));
        const unit = ((v - index * step) / kernel.divisor) * diffusion;
        indices[p] = index;
        spread(x, y, dir, (q, weight) => (gray[q] += unit * weight));
      }
    }
    ramp = [...palette].sort((a, b) => luma(a) - luma(b));
  } else {
    const nearest = createNearest(palette);
    const buffer = new Float32Array(width * height * 3);
    for (let p = 0; p < width * height; p++) {
      buffer.set(data.subarray(p * 4, p * 4 + 3), p * 3);
    }
    const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
    for (let y = 0; y < height; y++) {
      const dir = serpentine && y % 2 === 1 ? -1 : 1;
      for (let s = 0; s < width; s++) {
        const x = dir === 1 ? s : width - 1 - s;
        const p = y * width + x;
        if (transparent?.[p]) continue;
        const r = clamp(buffer[p * 3]);
        const g = clamp(buffer[p * 3 + 1]);
        const b = clamp(buffer[p * 3 + 2]);
        const index = nearest(r, g, b);
        const [pr, pg, pb] = palette[index];
        indices[p] = index;
        const er = ((r - pr) / kernel.divisor) * diffusion;
        const eg = ((g - pg) / kernel.divisor) * diffusion;
        const eb = ((b - pb) / kernel.divisor) * diffusion;
        spread(x, y, dir, (q, weight) => {
          buffer[q * 3] += er * weight;
          buffer[q * 3 + 1] += eg * weight;
          buffer[q * 3 + 2] += eb * weight;
        });
      }
    }
  }

  const out = createPixels(width, height);
  indices.forEach((index, p) =>
    out.data.set([...ramp[index], data[p * 4 + 3]], p * 4),
  );
  return out;
}

/** Error diffusion written the obvious way, to check the fast loop against. */
function plainDiffusion(
  gray: Float32Array,
  width: number,
  height: number,
  { kernel, serpentine }: { kernel: ErrorKernel; serpentine: boolean },
  diffusion: number,
  transparent: Uint8Array | null,
) {
  const buffer = Float32Array.from(gray);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const dir = serpentine && y % 2 === 1 ? -1 : 1;
    for (let step = 0; step < width; step++) {
      const x = dir === 1 ? step : width - 1 - step;
      const p = y * width + x;
      if (transparent?.[p]) continue;
      const value = buffer[p] < 128 ? 0 : 255;
      const unit = ((buffer[p] - value) / kernel.divisor) * diffusion;
      out[p] = value;
      spreadPlain(
        kernel,
        x,
        y,
        dir,
        width,
        height,
        transparent,
        (q, weight) => (buffer[q] += unit * weight),
      );
    }
  }
  return out;
}

describe("resize", () => {
  it("area downscale averages blocks", () => {
    const src = createPixels(2, 2);
    src.data.set([
      0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255,
    ]);
    const out = resizeArea(src, 1, 1);
    expect(out.data[0]).toBe(128);
  });

  it("takes each output pixel from its own rows and columns", () => {
    // 4×6 → 2×2: every output pixel is the mean of its 2×3 block.
    const src = createPixels(4, 6);
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 4; x++) {
        src.data.set([x * 40, y * 20, x * 10 + y, 255], (y * 4 + x) * 4);
      }
    }
    expect([...resizeArea(src, 2, 2).data]).toEqual([
      ...[20, 20, 6, 255],
      ...[100, 20, 26, 255],
      ...[20, 80, 9, 255],
      ...[100, 80, 29, 255],
    ]);
  });

  it("weighs a pixel that two share by how much of it each covers", () => {
    // Three to two, across and down: the middle one goes half to each side.
    for (const [width, height] of [
      [3, 1],
      [1, 3],
    ]) {
      const src = createPixels(width, height);
      src.data.set([0, 0, 0, 255, 90, 90, 90, 255, 240, 240, 240, 255]);
      const { data } = resizeArea(src, Math.min(width, 2), Math.min(height, 2));
      expect([data[0], data[4]]).toEqual([30, 190]);
    }
  });

  it("area downscale ignores the color of transparent pixels", () => {
    const src = createPixels(2, 1);
    src.data.set([255, 255, 255, 255, 0, 0, 0, 0]);
    const out = resizeArea(src, 1, 1);
    expect([...out.data]).toEqual([255, 255, 255, 128]);
  });

  it("area downscale of fully transparent pixels stays transparent", () => {
    const src = createPixels(2, 1);
    const out = resizeArea(src, 1, 1);
    expect([...out.data]).toEqual([0, 0, 0, 0]);
  });
});

describe("filters", () => {
  it("brightness scales, contrast pivots around mid-gray", () => {
    const px = createPixels(1, 1);
    px.data.set([100, 100, 100, 255]);
    applyFilters(px, {
      ...DEFAULT_FILTERS,
      brightness: 1.5,
      contrast: 0,
      blur: 0,
    });
    expect(px.data[0]).toBe(150);

    const mid = createPixels(1, 1);
    mid.data.set([127.5, 200, 55, 255]);
    applyFilters(mid, {
      ...DEFAULT_FILTERS,
      brightness: 1,
      contrast: 1,
      blur: 0,
    });
    // The middle stays, and the rest goes twice as far from it.
    expect(mid.data[0]).toBe(128);
    expect(mid.data[1]).toBe(255);
    expect(mid.data[2]).toBe(0);
    const near = createPixels(1, 1);
    near.data.set([137.5, 157.5, 97.5, 255]);
    const before = [...near.data];
    applyFilters(near, { ...DEFAULT_FILTERS, contrast: 1 });
    before.slice(0, 3).forEach((value, c) => {
      expect(Math.abs(near.data[c] - (2 * value - 127.5))).toBeLessThan(1);
    });
  });

  it("blur keeps a flat field flat and softens an edge", () => {
    const px = createPixels(32, 4);
    px.data.fill(90);
    const edge = createPixels(8, 1);
    edge.data.set([
      0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255,
      255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255,
    ]);
    applyFilters(edge, {
      ...DEFAULT_FILTERS,
      brightness: 1,
      contrast: 0,
      blur: 2,
    });
    expect(edge.data[3 * 4]).toBeGreaterThan(0);
    expect(edge.data[4 * 4]).toBeLessThan(255);
    // Along the borders too, for a small blur and a large one.
    for (const blur of [2, 12]) {
      applyFilters(px, { ...DEFAULT_FILTERS, blur });
      expect(new Set(px.data), `blur ${blur}`).toEqual(new Set([90]));
    }
  });
});

describe("blur strength", () => {
  // A hard edge; how far the blur spreads it into the white side.
  const spread = (blur: number) => {
    const edge = createPixels(32, 1);
    for (let x = 0; x < 32; x++) {
      const v = x < 16 ? 0 : 255;
      edge.data.set([v, v, v, 255], x * 4);
    }
    applyFilters(edge, { ...DEFAULT_FILTERS, blur });
    return 255 - edge.data[16 * 4];
  };

  it("acts from low values (not only past ~0.9) and grows with it", () => {
    // Below ~0.4 a Gaussian that narrow barely touches the neighbors.
    const values = [0.5, 0.8, 1, 2, 3.5, 5].map(spread);
    expect(values[0]).toBeGreaterThan(0);
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });
});

describe("levels", () => {
  const gray = (...values: number[]) => {
    const px = createPixels(values.length, 1);
    values.forEach((v, i) => px.data.set([v, v, v, 255], i * 4));
    return px;
  };
  const reds = (px: Pixels) => [...px.data].filter((_, i) => i % 4 === 0);

  it("maps the black and white points to 0 and 255", () => {
    const px = gray(10, 40, 140, 240, 250);
    applyFilters(px, { ...DEFAULT_FILTERS, blackPoint: 40, whitePoint: 240 });
    expect(reds(px)).toEqual([0, 0, 128, 255, 255]);
  });

  it("gamma above 1 lightens the midtones, below 1 darkens them", () => {
    const light = gray(0, 128, 255);
    applyFilters(light, { ...DEFAULT_FILTERS, gamma: 2 });
    expect(reds(light)).toEqual([0, Math.round(255 * (128 / 255) ** 0.5), 255]);
    const dark = gray(128);
    applyFilters(dark, { ...DEFAULT_FILTERS, gamma: 0.5 });
    expect(dark.data[0]).toBeLessThan(128);
  });

  it("keeps a step between crossed points", () => {
    const px = gray(99, 100, 101);
    applyFilters(px, { ...DEFAULT_FILTERS, blackPoint: 100, whitePoint: 20 });
    expect(reds(px)).toEqual([0, 0, 255]);
  });
});

describe("sharpen", () => {
  it("leaves a flat field alone and steepens an edge", () => {
    const flatField = createPixels(8, 8);
    flatField.data.fill(90);
    applyFilters(flatField, { ...DEFAULT_FILTERS, sharpen: 2 });
    expect(new Set(flatField.data.filter((_, i) => i % 4 !== 3))).toEqual(
      new Set([90]),
    );

    const edge = createPixels(8, 1);
    for (let x = 0; x < 8; x++) {
      const v = x < 4 ? 60 : 180;
      edge.data.set([v, v, v, 255], x * 4);
    }
    applyFilters(edge, { ...DEFAULT_FILTERS, sharpen: 1 });
    expect(edge.data[3 * 4]).toBeLessThan(60);
    expect(edge.data[4 * 4]).toBeGreaterThan(180);
    expect(edge.data[4 * 4 + 3]).toBe(255);
  });

  it("pushes an edge as far as asked", () => {
    // Beside a step, a Gaussian of sigma 1 takes 30% of it from the other
    // side: that much of the step, times the amount.
    for (const sharpen of [0.5, 1, 2]) {
      const edge = createPixels(16, 1);
      for (let x = 0; x < 16; x++) {
        const v = x < 8 ? 100 : 140;
        edge.data.set([v, v, v, 255], x * 4);
      }
      applyFilters(edge, { ...DEFAULT_FILTERS, sharpen });
      const push = 0.3 * 40 * sharpen;
      expect(Math.abs(100 - edge.data[7 * 4] - push)).toBeLessThanOrEqual(1);
      expect(Math.abs(edge.data[8 * 4] - 140 - push)).toBeLessThanOrEqual(1);
      expect(edge.data[0]).toBe(100);
    }
  });
});

describe("dots as ink", () => {
  // Left third dark, middle gray, right third light.
  const thirds = () => {
    const px = createPixels(90, 30);
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 90; x++) {
        const v = x < 30 ? 30 : x < 60 ? 128 : 225;
        px.data.set([v, v, v, 255], (y * 90 + x) * 4);
      }
    }
    return px;
  };
  const withDots = (color: string, background: string | null) => ({
    ...DEFAULT_SETTINGS,
    algorithm: "bayer-4-4" as const,
    background,
    tones: {
      ...DEFAULT_SETTINGS.tones,
      highlights: { color, range: 255 },
    },
  });
  // Share of each third that reads as dark (red channel below 128).
  const darkness = (settings: EditorSettings) => {
    const { pixels } = renderPixels(thirds(), settings, { dither: true });
    return [0, 30, 60].map((x0) => {
      let dark = 0;
      for (let y = 0; y < 30; y++) {
        for (let x = x0; x < x0 + 30; x++) {
          if (pixels.data[(y * 90 + x) * 4] < 128) dark++;
        }
      }
      return dark / 900;
    });
  };

  it("keeps a dark image dark on a light background", () => {
    const [dark, gray, light] = darkness(withDots("#000000", "#ffffff"));
    expect(dark).toBeGreaterThan(0.8);
    expect(gray).toBeCloseTo(0.5, 1);
    expect(light).toBeLessThan(0.2);
    // Same reading as light dots on black.
    expect(darkness(withDots("#ffffff", "#000000"))).toEqual(
      darkness(withDots("#000000", "#ffffff")),
    );
  });

  it("follows the dots against the background, or alone when transparent", () => {
    const at = (color: string, background: string | null) =>
      dotsAreInk(withDots(color, background));
    expect(at("#ffffff", "#000000")).toBe(false);
    expect(at("#000000", "#ffffff")).toBe(true);
    expect(at("#1e88e5", "#f4efe6")).toBe(true);
    expect(at("#ffd54f", "#263238")).toBe(false);
    expect(at("#000000", null)).toBe(true);
    expect(at("#ffffff", null)).toBe(false);
    expect(dotsAreInk(DEFAULT_SETTINGS)).toBe(false);
  });
});

describe("1-bit background", () => {
  const render = (background: string | null) =>
    renderPixels(
      gradient(16, 2),
      { ...DEFAULT_SETTINGS, algorithm: "bayer-4-4", background },
      { dither: true },
    ).pixels.data;
  const offPixels = (data: Uint8ClampedArray) =>
    [...Array(data.length / 4).keys()]
      .map((p) => [...data.subarray(p * 4, p * 4 + 4)])
      .filter(([r, g, b]) => !(r === 255 && g === 255 && b === 255));

  it("paints off pixels with the background color", () => {
    const off = offPixels(render("#1e88e5"));
    expect(off.length).toBeGreaterThan(0);
    for (const pixel of off) expect(pixel).toEqual([30, 136, 229, 255]);
  });

  it("leaves them transparent without one, and black by default", () => {
    const transparent = render(null);
    const black = render(DEFAULT_SETTINGS.background);
    for (let i = 0; i < black.length; i += 4) {
      const on = black[i] === 255;
      expect(transparent[i + 3]).toBe(on ? 255 : 0);
      if (!on) expect([...black.subarray(i, i + 4)]).toEqual([0, 0, 0, 255]);
    }
  });
});

describe("saturation", () => {
  const color = () => {
    const px = createPixels(1, 1);
    px.data.set([200, 100, 50, 255]);
    return px;
  };

  it("0 turns colors into their gray", () => {
    const px = color();
    applyFilters(px, { ...DEFAULT_FILTERS, saturation: 0 });
    const luma = Math.round(0.299 * 200 + 0.587 * 100 + 0.114 * 50);
    expect([...px.data.slice(0, 3)]).toEqual([luma, luma, luma]);
  });

  it("above 1 pushes channels away from the gray", () => {
    const px = color();
    applyFilters(px, { ...DEFAULT_FILTERS, saturation: 1.5 });
    expect(px.data[0]).toBeGreaterThan(200);
    expect(px.data[2]).toBeLessThan(50);
  });
});

describe("diffusion strength", () => {
  // A flat 25% gray: classic diffusion lights about a quarter of the pixels.
  const flat = (value: number) => new Float32Array(64 * 64).fill(value);
  const lit = (bits: Uint8Array) => bits.filter((b) => b === 255).length;

  it("the catalog's error diffusion family is what the engine diffuses", () => {
    // The editor shows the strength control from the catalog category.
    for (const algorithm of ALGORITHMS) {
      expect(diffusesError(getMethod(algorithm.slug)), algorithm.slug).toBe(
        algorithm.category === "error-diffusion",
      );
    }
  });

  /**
   * The weights as published, row by row from the pixel itself (*): what
   * each neighbor gets, over the divisor.
   */
  const PUBLISHED: Partial<Record<AlgorithmId, [number, string[]]>> = {
    "floyd-steinberg": [16, ["- - * 7 -", "- 3 5 1 -"]],
    "jarvis-judice-and-ninke-jjn": [
      48,
      ["- - * 7 5", "3 5 7 5 3", "1 3 5 3 1"],
    ],
    stucki: [42, ["- - * 8 4", "2 4 8 4 2", "1 2 4 2 1"]],
    burkes: [32, ["- - * 8 4", "2 4 8 4 2"]],
    sierra: [32, ["- - * 5 3", "2 4 5 4 2", "- 2 3 2 -"]],
    "two-row-sierra": [16, ["- - * 4 3", "1 2 3 2 1"]],
    "sierra-lite": [4, ["- - * 2 -", "- 1 1 - -"]],
    atkinson: [8, ["- - * 1 1", "- 1 1 1 -", "- - 1 - -"]],
  };

  /** Error diffusion the plain way: a row at a time, back and forth or not. */
  function published(
    gray: Float32Array,
    size: number,
    [divisor, rows]: [number, string[]],
    serpentine: boolean,
  ) {
    const values = Float32Array.from(gray);
    const bits = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) {
      const way = serpentine && y % 2 === 1 ? -1 : 1;
      for (let step = 0; step < size; step++) {
        const x = way === 1 ? step : size - 1 - step;
        const value = values[y * size + x];
        const bit = value < 128 ? 0 : 255;
        bits[y * size + x] = bit;
        rows.forEach((row, dy) =>
          row.split(" ").forEach((weight, column) => {
            const nx = x + (column - 2) * way;
            const ny = y + dy;
            if (!Number(weight) || nx < 0 || nx >= size || ny >= size) return;
            values[ny * size + nx] +=
              ((value - bit) * Number(weight)) / divisor;
          }),
        );
      }
    }
    return bits;
  }

  it.each(Object.entries(PUBLISHED))(
    "1 is %s as published, pixel by pixel",
    (slug, weights) => {
      const size = 48;
      const gray = Float32Array.from({ length: size * size }, (_, p) => {
        const x = p % size;
        const y = Math.floor(p / size);
        return 128 + 90 * Math.sin(x / 9) * Math.cos(y / 7) + ((p * 37) % 23);
      });
      const algorithm = slug as AlgorithmId;
      const bits = dither(gray, size, size, algorithm, 1);
      const expected = published(
        gray,
        size,
        weights,
        SCAN_DEFAULTS[algorithm] === "serpentine",
      );
      const different = bits.filter((bit, p) => bit !== expected[p]).length;
      expect(different).toBe(0);
    },
  );

  it("scales the error passed on, down to a plain threshold at 0", () => {
    const full = lit(dither(flat(64), 64, 64, "floyd-steinberg", 1));
    const half = lit(dither(flat(64), 64, 64, "floyd-steinberg", 0.5));
    const none = dither(flat(64), 64, 64, "floyd-steinberg", 0);
    expect(full / (64 * 64)).toBeCloseTo(0.25, 1);
    expect(half).toBeLessThan(full);
    expect(none).toEqual(dither(flat(64), 64, 64, "none"));
  });

  it("applies to palette dithering too", () => {
    const src = gradient(48, 8);
    const colors = ["#000000", "#ffffff"];
    expect(
      ditherToPalette(src, "floyd-steinberg", colors, "color", 0).data,
    ).toEqual(ditherToPalette(src, "none", colors, "color").data);
    expect(
      ditherToPalette(src, "floyd-steinberg", colors, "brightness", 0).data,
    ).toEqual(ditherToPalette(src, "none", colors, "brightness").data);
  });
});

describe("halftone screens", () => {
  const SIZE = 96;
  const field = (value: number) => new Float32Array(SIZE * SIZE).fill(value);
  const screen = (
    algorithm: "halftone" | "line-screen" | "cross-hatch",
    value: number,
    options: Partial<ScreenOptions> = {},
  ) =>
    dither(field(value), SIZE, SIZE, algorithm, 1, {
      ...DEFAULT_SETTINGS.screen,
      light: false,
      ...options,
    });
  const litShare = (bits: Uint8Array) =>
    bits.filter((b) => b === 255).length / bits.length;
  const cases = [
    ...SCREEN_SHAPES.map((shape) => ["halftone", shape] as const),
    ["line-screen", "round"] as const,
    ["cross-hatch", "round"] as const,
  ];

  it("the catalog's screen family is what the engine screens", () => {
    for (const algorithm of ALGORITHMS) {
      expect(getMethod(algorithm.slug).kind === "screen", algorithm.slug).toBe(
        algorithm.category === "screen",
      );
    }
  });

  it.each(cases)("%s (%s) reproduces the tone at any angle", (slug, shape) => {
    for (const angle of [0, 22.5, 45, 75, 105]) {
      for (const value of [32, 128, 200]) {
        for (const light of [false, true]) {
          const bits = screen(slug, value, { shape, angle, light });
          expect(litShare(bits), `${angle}° ${value} ${light}`).toBeCloseTo(
            value / 255,
            1,
          );
        }
      }
    }
  });

  it.each(cases)("%s (%s) keeps black and white solid", (slug, shape) => {
    for (const light of [false, true]) {
      expect(litShare(screen(slug, 0, { shape, light }))).toBe(0);
      expect(litShare(screen(slug, 255, { shape, light }))).toBe(1);
    }
  });

  it("gains a gray level with every pixel of the cell", () => {
    // Mirrored pixels don't tie: an 8 px cell has 64 thresholds, 65 levels.
    const levels = new Set<number>();
    for (let value = 0; value <= 255; value++) {
      levels.add(litShare(screen("halftone", value, { angle: 0 })));
    }
    expect(levels.size).toBe(65);
  });

  // Distance of each marked pixel to the nearest cell center, at 0°.
  const spread = (bits: Uint8Array, mark: number, size: number) => {
    let farthest = 0;
    bits.forEach((b, p) => {
      if (b !== mark) return;
      const dx = ((((p % SIZE) + 0.5) % size) - size / 2) ** 2;
      const dy = (((((p / SIZE) | 0) + 0.5) % size) - size / 2) ** 2;
      farthest = Math.max(farthest, Math.sqrt(dx + dy));
    });
    return farthest;
  };

  it("grows the dots from the cell center, as ink or as light", () => {
    const options = { angle: 0, size: 12, shape: "square" as const };
    // 10% ink: small dark squares on light.
    const ink = screen("halftone", 230, options);
    expect(spread(ink, 0, 12)).toBeLessThan(3);
    // 10% light: small lit squares on dark.
    const light = screen("halftone", 25, { ...options, light: true });
    expect(spread(light, 255, 12)).toBeLessThan(3);
    // Without the flip, those lit pixels would sit on the cell edges.
    expect(spread(screen("halftone", 25, options), 255, 12)).toBeGreaterThan(5);
  });

  /** Whether every pixel of a row (or column) of the field is ink. */
  const inked = (bits: Uint8Array, at: number, along: "row" | "column") =>
    Array.from({ length: SIZE }, (_, k) =>
      along === "row" ? bits[at * SIZE + k] : bits[k * SIZE + at],
    ).every((b) => b === 0);
  const lines = (bits: Uint8Array, along: "row" | "column") =>
    Array.from({ length: SIZE }, (_, at) => inked(bits, at, along)).filter(
      Boolean,
    ).length;

  it("chains elliptical dots along the screen before they meet across it", () => {
    const options = { angle: 0, size: 16, shape: "ellipse" as const };
    // 25% ink: separate dots, wider than tall (16 px cells, centers at 8).
    const dots = screen("halftone", 191, options);
    expect(lines(dots, "row")).toBe(0);
    const width = Array.from({ length: 16 }, (_, x) => dots[7 * SIZE + x]);
    const height = Array.from({ length: 16 }, (_, y) => dots[y * SIZE + 7]);
    const ink = (run: number[]) => run.filter((b) => b === 0).length;
    expect(ink(width)).toBeGreaterThan(ink(height));
    // 45% ink: the dots have joined into chains along the rows only.
    const chains = screen("halftone", 140, options);
    expect(lines(chains, "row")).toBeGreaterThan(0);
    expect(lines(chains, "column")).toBe(0);
    // 75% ink: joined both ways, with holes of paper left between.
    const holes = screen("halftone", 64, options);
    expect(lines(holes, "row")).toBeGreaterThan(0);
    expect(lines(holes, "column")).toBeGreaterThan(0);
  });

  it("draws the cross as a plus sign", () => {
    // 20% ink in 12 px cells: arms 8 px long and 2 px thick, 28 pixels.
    const bits = screen("halftone", 204, {
      angle: 0,
      size: 12,
      shape: "cross",
    });
    const cell = (x: number, y: number) => bits[y * SIZE + x] === 0;
    expect(cell(5, 5) && cell(6, 6)).toBe(true);
    // The arms reach farther than the corners between them.
    for (const [x, y] of [
      [2, 5],
      [9, 6],
      [5, 2],
      [6, 9],
    ]) {
      expect(cell(x, y), `arm ${x},${y}`).toBe(true);
    }
    for (const [x, y] of [
      [3, 3],
      [8, 3],
      [3, 8],
      [8, 8],
    ]) {
      expect(cell(x, y), `corner ${x},${y}`).toBe(false);
    }
  });

  it("hatches with one set of lines, then a second across them", () => {
    const options = { angle: 0, size: 12 };
    // 20% ink: only the first set, along the rows.
    const light = screen("cross-hatch", 204, options);
    for (let y = 0; y < SIZE; y++) {
      const row = light.subarray(y * SIZE, (y + 1) * SIZE);
      expect(row.every((b) => b === row[0])).toBe(true);
    }
    expect(lines(light, "row")).toBeGreaterThan(0);
    expect(lines(light, "column")).toBe(0);
    // 40% ink: the second set comes in, thinner than the first.
    const crossed = screen("cross-hatch", 153, options);
    expect(lines(crossed, "row")).toBe(lines(light, "row") * 2);
    expect(lines(crossed, "column")).toBeGreaterThan(0);
    expect(lines(crossed, "column")).toBeLessThan(lines(crossed, "row"));
    // 75% ink: a mesh, both sets as thick.
    const mesh = screen("cross-hatch", 64, options);
    expect(lines(mesh, "column")).toBe(lines(mesh, "row"));
    expect(lines(mesh, "row")).toBeGreaterThan(lines(crossed, "row"));
    // Turned a quarter, the sets swap.
    const turned = screen("cross-hatch", 204, { ...options, angle: 90 });
    expect(lines(turned, "column")).toBe(lines(light, "row"));
    expect(lines(turned, "row")).toBe(0);
  });

  it("keeps a hatch straight: bending is for Line Screen", () => {
    const warp = { displace: 2, wave: 1 };
    expect(screen("cross-hatch", 90, warp)).toEqual(screen("cross-hatch", 90));
  });

  it("draws lines along the angle", () => {
    const flat = screen("line-screen", 100, { angle: 0 });
    for (let y = 0; y < SIZE; y++) {
      const row = flat.subarray(y * SIZE, (y + 1) * SIZE);
      expect(row.every((b) => b === row[0])).toBe(true);
    }
    const upright = screen("line-screen", 100, { angle: 90 });
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        expect(upright[y * SIZE + x]).toBe(flat[x * SIZE + y]);
      }
    }
  });

  it("lifts the lines by the brightness", () => {
    // 40% gray, 8 px lines, displacement 1.25: 1.25 × 0.4 × 8 = 4 px up.
    const lifted = screen("line-screen", 102, { angle: 0, displace: 1.25 });
    const straight = screen("line-screen", 102, { angle: 0, displace: 1e-6 });
    for (let y = 0; y < SIZE - 4; y++) {
      expect(lifted[y * SIZE], `row ${y}`).toBe(straight[(y + 4) * SIZE]);
    }
    // Where the image is brighter, the lines sit higher.
    const gray = new Float32Array(SIZE * SIZE).map((_, p) =>
      p % SIZE < SIZE / 2 ? 40 : 200,
    );
    const bits = dither(gray, SIZE, SIZE, "line-screen", 1, {
      ...DEFAULT_SETTINGS.screen,
      angle: 0,
      displace: 1,
      light: false,
    });
    const column = (x: number) =>
      Array.from({ length: SIZE }, (_, y) => bits[y * SIZE + x]).join();
    expect(column(8)).not.toBe(column(SIZE - 8));
  });

  it("waves the lines along their length", () => {
    const bits = screen("line-screen", 100, {
      angle: 0,
      wave: 0.5,
      wavelength: 6,
    });
    const rows = Array.from({ length: SIZE }, (_, y) =>
      bits.subarray(y * SIZE, (y + 1) * SIZE),
    );
    expect(rows.some((row) => row.some((b) => b !== row[0]))).toBe(true);
  });

  it("keeps the tone when the lines bend", () => {
    for (const angle of [0, 30]) {
      for (const value of [40, 128, 210]) {
        const bits = screen("line-screen", value, {
          angle,
          displace: 2,
          wave: 0.6,
          wavelength: 5,
        });
        expect(litShare(bits), `${angle}° ${value}`).toBeCloseTo(
          value / 255,
          1,
        );
      }
    }
  });

  it("leaves dots alone: bending is for lines", () => {
    const warp = { displace: 2, wave: 1 };
    expect(screen("halftone", 90, warp)).toEqual(screen("halftone", 90));
  });

  it("gives palettes darker dots between neighboring colors", () => {
    const run = (value: number, match: "color" | "brightness") => {
      const gray = createPixels(SIZE, SIZE);
      for (let i = 0; i < gray.data.length; i += 4)
        gray.data.set([value, value, value, 255], i);
      const out = ditherToPalette(
        gray,
        "halftone",
        ["#000000", "#ffffff"],
        match,
        1,
        { ...DEFAULT_SETTINGS.screen, angle: 0, size: 12, shape: "square" },
      );
      return new Uint8Array(SIZE * SIZE).map((_, p) => out.data[p * 4]);
    };
    const ramp = run(230, "brightness");
    expect(litShare(ramp)).toBeCloseTo(230 / 255, 1);
    expect(spread(ramp, 0, 12)).toBeLessThan(3);
    // Color matching nudges less, like every threshold method.
    expect(spread(run(200, "color"), 0, 12)).toBeLessThan(3);
  });

  it("follows the dots of the tone map", () => {
    // Dark dots on paper and light dots on black are both centered dots.
    const src = createPixels(SIZE, SIZE);
    const settings = {
      ...DEFAULT_SETTINGS,
      algorithm: "halftone" as const,
      screen: {
        ...DEFAULT_SETTINGS.screen,
        size: 12,
        angle: 0,
        shape: "square" as const,
      },
    };
    const dots = (value: number, overrides: Partial<EditorSettings>) => {
      for (let i = 0; i < src.data.length; i += 4)
        src.data.set([value, value, value, 255], i);
      const { pixels } = renderPixels(
        src,
        { ...settings, ...overrides },
        { dither: true },
      );
      const bits = new Uint8Array(SIZE * SIZE).map((_, p) =>
        pixels.data[p * 4] < 128 ? 0 : 255,
      );
      return bits;
    };
    const paper = dots(230, {
      background: "#ffffff",
      tones: {
        ...DEFAULT_SETTINGS.tones,
        highlights: { color: "#000000", range: 255 },
      },
    });
    expect(spread(paper, 0, 12)).toBeLessThan(3);
    expect(spread(dots(25, {}), 255, 12)).toBeLessThan(3);
  });
});

describe("renderPixels", () => {
  const alphas = ({ data }: Pixels) => data.filter((_, i) => i % 4 === 3);

  it.each([
    ["1-bit", DEFAULT_SETTINGS.color],
    ["palette", { ...DEFAULT_SETTINGS.color, mode: "palette" as const }],
    ["CMYK", { ...DEFAULT_SETTINGS.color, mode: "cmyk" as const }],
  ])(
    "dithers partial alpha into opaque pixels covering its share (%s)",
    (_, color) => {
      // A uniform 40% layer, as from a translucent overlay.
      const layer = gradient(64, 64);
      for (let i = 3; i < layer.data.length; i += 4) layer.data[i] = 100;
      for (const scale of [1, 0.5]) {
        const { pixels } = renderPixels(
          layer,
          { ...DEFAULT_SETTINGS, color, scale },
          { dither: true },
        );
        const alpha = alphas(pixels);
        expect(new Set(alpha)).toEqual(new Set([0, 255]));
        const opaque = alpha.filter((a) => a === 255).length / alpha.length;
        expect(opaque).toBeCloseTo(100 / 255, 1);
      }
      // Fully transparent and fully opaque pixels keep their alpha.
      const ramp = gradient(16, 4);
      for (let p = 0; p < 64; p++) ramp.data[p * 4 + 3] = (p % 16) * 17;
      const alpha = alphas(
        renderPixels(ramp, { ...DEFAULT_SETTINGS, color }, { dither: true })
          .pixels,
      );
      for (let p = 0; p < 64; p += 16) {
        expect(alpha[p]).toBe(0);
        expect(alpha[p + 15]).toBe(255);
      }
    },
  );

  it("keeps strokes thinner than the downscale's box", () => {
    // 1 px opaque lines every 8 px on transparency, at a quarter scale:
    // each line averages to a quarter alpha, which a cut at half would erase.
    const lines = gradient(64, 64);
    for (let p = 0; p < 64 * 64; p++) {
      lines.data[p * 4 + 3] = p % 8 === 0 ? 255 : 0;
    }
    const { pixels } = renderPixels(
      lines,
      { ...DEFAULT_SETTINGS, scale: 0.25 },
      { dither: true },
    );
    const alpha = alphas(pixels);
    const opaque = alpha.filter((a) => a === 255).length;
    // Half of the 16 columns carry a line, at about a quarter coverage.
    expect(opaque).toBeGreaterThan(16);
    alpha.forEach((a, p) => {
      if (a === 255) expect(p % 2).toBe(0);
    });
  });

  it("cuts partial alpha at half when nothing is dithered", () => {
    const ramp = gradient(16, 4);
    for (let p = 0; p < 64; p++) ramp.data[p * 4 + 3] = (p % 16) * 17;
    const { pixels } = renderPixels(
      ramp,
      { ...DEFAULT_SETTINGS, algorithm: "none" },
      { dither: true },
    );
    alphas(pixels).forEach((a, p) =>
      expect(a).toBe(ramp.data[p * 4 + 3] >= 128 ? 255 : 0),
    );
  });

  it("returns the native processing resolution", () => {
    const src = gradient(40, 20);
    const { pixels } = renderPixels(
      src,
      { ...DEFAULT_SETTINGS, scale: 0.25 },
      { dither: true },
    );
    expect([pixels.width, pixels.height]).toEqual([10, 5]);
  });

  it("maps tones by luminance band", () => {
    const src = gradient(256, 1);
    const { pixels: out } = renderPixels(
      src,
      { ...DEFAULT_SETTINGS, algorithm: "bayer-2-2", colorCount: 3 },
      { dither: true },
    );
    const colors = new Set<string>();
    for (let i = 0; i < out.data.length; i += 4) {
      colors.add(`${out.data[i]},${out.data[i + 1]},${out.data[i + 2]}`);
    }
    // black + the three default tone colors
    expect(colors).toEqual(
      new Set(["0,0,0", "255,255,255", "229,57,53", "30,136,229"]),
    );
  });

  it("each band covers the luminance up to its bound, blended at the edge", () => {
    // A pure ramp, 1 pixel per level; Bayer lights some pixels in each band.
    const src = gradient(256, 4);
    const tones = (shadows: number, midtones: number) => ({
      ...DEFAULT_SETTINGS.tones,
      shadows: { ...DEFAULT_SETTINGS.tones.shadows, range: shadows },
      midtones: { ...DEFAULT_SETTINGS.tones.midtones, range: midtones },
    });
    const bandOf = (settings: EditorSettings) => {
      const { pixels } = renderPixels(
        src,
        { ...settings, algorithm: "bayer-2-2" },
        { dither: true },
      );
      // Highest input level each color was used for, across the ramp.
      const top = new Map<string, number>();
      for (let x = 0; x < 256; x++) {
        for (let y = 0; y < 4; y++) {
          const i = (y * 256 + x) * 4;
          const key = `${pixels.data[i]},${pixels.data[i + 1]},${pixels.data[i + 2]}`;
          if (key !== "0,0,0") top.set(key, x);
        }
      }
      return top;
    };

    const bands = bandOf({
      ...DEFAULT_SETTINGS,
      colorCount: 3,
      tones: tones(60, 150),
    });
    const blend = BAND_BLEND / 2;
    expect(bands.get("30,136,229")).toBeLessThanOrEqual(60 + blend);
    expect(bands.get("229,57,53")).toBeLessThanOrEqual(150 + blend);
    expect(bands.get("229,57,53")).toBeGreaterThan(60 + blend);
    expect(bands.get("255,255,255")).toBe(255);

    // Crossed ranges (e.g. from a shared link): shadows stop at the
    // midtones bound instead of taking over the highlights.
    const crossed = bandOf({
      ...DEFAULT_SETTINGS,
      colorCount: 3,
      tones: tones(200, 150),
    });
    expect(crossed.get("30,136,229")).toBeLessThanOrEqual(150 + blend);
    expect(crossed.get("255,255,255")).toBe(255);
  });

  it("mixes two bands only near their boundary", () => {
    // Flat columns of luminance 0–255; which dot colors each column uses.
    const src = gradient(256, 64);
    const { pixels } = renderPixels(
      src,
      {
        ...DEFAULT_SETTINGS,
        algorithm: "bayer-4-4",
        colorCount: 2,
        tones: {
          ...DEFAULT_SETTINGS.tones,
          midtones: { ...DEFAULT_SETTINGS.tones.midtones, range: 128 },
        },
      },
      { dither: true },
    );
    const colorsAt = (x: number) => {
      const found = new Set<string>();
      for (let y = 0; y < 64; y++) {
        const i = (y * 256 + x) * 4;
        const key = `${pixels.data[i]},${pixels.data[i + 1]},${pixels.data[i + 2]}`;
        if (key !== "0,0,0") found.add(key);
      }
      return found;
    };
    const mid = "229,57,53";
    const high = "255,255,255";
    const blend = BAND_BLEND / 2;
    expect(colorsAt(128 - blend - 4)).toEqual(new Set([mid]));
    expect(colorsAt(128 + blend + 4)).toEqual(new Set([high]));
    for (const x of [124, 128, 132]) {
      expect(colorsAt(x)).toEqual(new Set([mid, high]));
    }
  });

  it("orders crossed tone bands", () => {
    const at = (shadows: number, midtones: number) =>
      orderedTones({
        ...DEFAULT_SETTINGS.tones,
        shadows: { ...DEFAULT_SETTINGS.tones.shadows, range: shadows },
        midtones: { ...DEFAULT_SETTINGS.tones.midtones, range: midtones },
      });
    const ranges = (t: EditorSettings["tones"]) => [
      t.shadows.range,
      t.midtones.range,
    ];
    expect(ranges(at(85, 170))).toEqual([85, 170]);
    expect(ranges(at(200, 150))).toEqual([149, 150]);
    expect(ranges(at(0, 0))).toEqual([0, 1]);
  });

  it("does not mutate the source", () => {
    const src = gradient(16, 16);
    const copy = new Uint8ClampedArray(src.data);
    renderPixels(
      src,
      {
        ...DEFAULT_SETTINGS,
        filters: { ...DEFAULT_SETTINGS.filters, contrast: 0.5 },
      },
      { dither: true },
    );
    expect(src.data).toEqual(copy);
  });
});

function colorGradient(width: number, height: number): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      const v = y / (height - 1);
      pixels.data.set(
        [u * 255, v * 255, (1 - u) * 200, 255],
        (y * width + x) * 4,
      );
    }
  }
  return pixels;
}

function usedColors({ data }: Pixels) {
  const set = new Set<string>();
  for (let i = 0; i < data.length; i += 4) {
    set.add(
      "#" +
        [data[i], data[i + 1], data[i + 2]]
          .map((v) => v.toString(16).padStart(2, "0"))
          .join(""),
    );
  }
  return set;
}

describe("palette dithering", () => {
  const methods = [
    "floyd-steinberg",
    "bayer-4-4",
    "random-dither",
    "none",
  ] as const;

  it.each(
    PALETTE_PRESETS.flatMap((p) => methods.map((m) => [p.id, m] as const)),
  )("%s with %s outputs only palette colors", (id, method) => {
    const preset = PALETTE_PRESETS.find((p) => p.id === id)!;
    const out = ditherToPalette(
      colorGradient(48, 32),
      method,
      preset.colors,
      preset.match,
    );
    for (const color of usedColors(out)) {
      expect(preset.colors).toContain(color);
    }
  });

  it.each(["brightness", "color"] as const)(
    "a one-color palette fills the image with it (%s)",
    (match) => {
      const out = ditherToPalette(
        gradient(8, 4),
        "floyd-steinberg",
        ["#336699"],
        match,
      );
      expect([...usedColors(out)]).toEqual(["#336699"]);
    },
  );

  it("error diffusion ignores what transparent pixels store", () => {
    // Left half transparent, right half a gray ramp. What the transparent
    // pixels hold must not change a single visible pixel.
    const cutout = (hidden: number[]) => {
      const px = createPixels(16, 16);
      for (let p = 0; p < 256; p++) {
        const v = (p % 16) * 16;
        px.data.set(p % 16 >= 8 ? [v, v, v, 255] : hidden, p * 4);
      }
      return px;
    };
    const visible = ({ data }: Pixels) =>
      [...data].filter((_, i) => (i >> 2) % 16 >= 8);
    const colors = ["#000000", "#555555", "#aaaaaa", "#ffffff"];
    for (const match of ["color", "brightness"] as const) {
      const [a, b] = [
        [0, 0, 0, 0],
        [200, 60, 90, 0],
      ].map((hidden) =>
        ditherToPalette(cutout(hidden), "floyd-steinberg", colors, match),
      );
      expect(visible(a)).toEqual(visible(b));
    }
    const [a, b] = [
      [0, 0, 0, 0],
      [200, 60, 90, 0],
    ].map(
      (hidden) =>
        renderPixels(
          cutout(hidden),
          { ...DEFAULT_SETTINGS, algorithm: "floyd-steinberg" },
          { dither: true },
        ).pixels,
    );
    expect(visible(a)).toEqual(visible(b));
  });

  it("brightness matching spans the whole ramp, even for one-hue palettes", () => {
    const gameboy = PALETTE_PRESETS.find((p) => p.id === "gameboy")!;
    const out = ditherToPalette(
      gradient(64, 8),
      "none",
      gameboy.colors,
      "brightness",
    );
    expect(usedColors(out).size).toBe(4);
  });

  it("color matching keeps saturated colors", () => {
    const red = createPixels(4, 4);
    for (let i = 0; i < red.data.length; i += 4)
      red.data.set([250, 10, 20, 255], i);
    const pico = PALETTE_PRESETS.find((p) => p.id === "pico8")!;
    const out = ditherToPalette(red, "none", pico.colors, "color");
    expect([...usedColors(out)]).toEqual(["#ff004d"]);
  });

  it("error diffusion reproduces the average color", () => {
    const gray = createPixels(64, 64);
    for (let i = 0; i < gray.data.length; i += 4)
      gray.data.set([128, 128, 128, 255], i);
    const out = ditherToPalette(
      gray,
      "floyd-steinberg",
      ["#000000", "#ffffff"],
      "color",
    );
    let sum = 0;
    for (let i = 0; i < out.data.length; i += 4) sum += out.data[i];
    expect(sum / (out.data.length / 4) / 255).toBeCloseTo(0.5, 1);
  });

  it("copies alpha from the source", () => {
    const src = colorGradient(8, 8);
    src.data[3] = 0;
    const out = ditherToPalette(
      src,
      "floyd-steinberg",
      ["#000000", "#ffffff"],
      "color",
    );
    expect(out.data[3]).toBe(0);
    expect(out.data[7]).toBe(255);
  });

  it("extracts the requested number of colors, dark to light", () => {
    const colors = extractPalette(colorGradient(64, 64), 8);
    expect(colors).toHaveLength(8);
    expect(new Set(colors).size).toBe(8);
    const luma = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    };
    for (let i = 1; i < colors.length; i++) {
      expect(luma(colors[i])).toBeGreaterThanOrEqual(luma(colors[i - 1]));
    }
  });

  it("stops early when the image has fewer colors than requested", () => {
    const flat = createPixels(8, 8);
    for (let i = 0; i < flat.data.length; i += 4)
      flat.data.set([10, 20, 30, 255], i);
    expect(extractPalette(flat, 8)).toEqual(["#0a141e"]);
  });

  it("renderPixels uses the extracted palette and reports it", () => {
    const { pixels, palette } = renderPixels(
      colorGradient(32, 32),
      {
        ...DEFAULT_SETTINGS,
        color: {
          ...DEFAULT_SETTINGS.color,
          mode: "palette",
          palette: "extracted",
          extractCount: 4,
        },
      },
      { dither: true },
    );
    expect(palette).toHaveLength(4);
    for (const color of usedColors(pixels)) expect(palette).toContain(color);
  });
});

describe("no dithering", () => {
  it("mono 'none' is a plain threshold at mid-gray", () => {
    const g = new Float32Array([0, 127, 128, 255]);
    expect([...dither(g, 4, 1, "none")]).toEqual([0, 0, 255, 255]);
  });
});

describe("stage cache", () => {
  /** A photo-like test image: a gradient with a translucent band. */
  function photo() {
    const pixels = gradient(96, 64);
    for (let p = 0; p < 96 * 64; p++) {
      pixels.data[p * 4 + 1] = (p * 37) % 256;
      if (p % 96 < 12) pixels.data[p * 4 + 3] = 90;
    }
    return pixels;
  }

  // Runs that only change the dither, then the filters, then the scale, and
  // back: every stage is hit and missed.
  const runs: EditorSettings[] = [
    { ...DEFAULT_SETTINGS, scale: 0.5 },
    { ...DEFAULT_SETTINGS, scale: 0.5, algorithm: "atkinson" },
    {
      ...DEFAULT_SETTINGS,
      scale: 0.5,
      algorithm: "atkinson",
      filters: { ...DEFAULT_FILTERS, contrast: 1.4, blur: 1 },
    },
    {
      ...DEFAULT_SETTINGS,
      scale: 0.5,
      algorithm: "bayer-4-4",
      color: { ...DEFAULT_SETTINGS.color, mode: "palette", palette: "pico8" },
      filters: { ...DEFAULT_FILTERS, contrast: 1.4, blur: 1 },
    },
    {
      ...DEFAULT_SETTINGS,
      algorithm: "halftone",
      color: { ...DEFAULT_SETTINGS.color, mode: "cmyk" },
    },
    { ...DEFAULT_SETTINGS, algorithm: "none" },
    {
      ...DEFAULT_SETTINGS,
      scale: 0.5,
      algorithm: "halftone",
      color: { ...DEFAULT_SETTINGS.color, mode: "rgb" },
      filters: { ...DEFAULT_FILTERS, edges: 0.8 },
    },
    {
      ...DEFAULT_SETTINGS,
      scale: 0.5,
      invert: true,
      filters: { ...DEFAULT_FILTERS, edges: 0.8 },
    },
    {
      ...DEFAULT_SETTINGS,
      scale: 0.5,
      invert: true,
      filters: { ...DEFAULT_FILTERS, edges: 0.8 },
      knockout: { enabled: true, color: "#ffffff", tolerance: 20, feather: 20 },
    },
    { ...DEFAULT_SETTINGS, scale: 0.5 },
  ];

  it("renders exactly what a render without it does", () => {
    const source = photo();
    const before = new Uint8ClampedArray(source.data);
    const stages = createStageCache(64 * 2 ** 20);
    for (const settings of [...runs, ...runs]) {
      const cached = renderPixels(source, settings, { dither: true, stages });
      const fresh = renderPixels(source, settings, { dither: true });
      expect(cached.pixels.data).toEqual(fresh.pixels.data);
      expect(cached.palette).toEqual(fresh.palette);
    }
    // Undithered results belong to the caller.
    const plain = renderPixels(source, DEFAULT_SETTINGS, {
      dither: false,
      stages,
    });
    plain.pixels.data.fill(0);
    expect(
      renderPixels(source, DEFAULT_SETTINGS, { dither: false, stages }).pixels
        .data,
    ).toEqual(before);
    expect(source.data).toEqual(before);
  });

  it("computes a stage once, and drops the least recently used past its budget", () => {
    const a = createPixels(10, 10);
    const b = createPixels(10, 10);
    // Room for two 400-byte images.
    const stages = createStageCache(800);
    let computed = 0;
    const image = () => {
      computed++;
      return createPixels(10, 10);
    };
    const first = stages.get(a, "resize", image);
    expect(stages.get(a, "resize", image)).toBe(first);
    // Same key, another source: its own entry.
    stages.get(b, "resize", image);
    expect(computed).toBe(2);
    // A third entry pushes out the oldest one used (b's, after a's hit).
    stages.get(a, "resize", image);
    stages.get(a, "filters", image);
    expect(computed).toBe(3);
    stages.get(b, "resize", image);
    expect(computed).toBe(4);
    // Larger than the whole budget: computed, never kept.
    const huge = () => {
      computed++;
      return createPixels(20, 20);
    };
    stages.get(a, "huge", huge);
    stages.get(a, "huge", huge);
    expect(computed).toBe(6);
    stages.clear();
    stages.get(a, "resize", image);
    expect(computed).toBe(7);
  });
});
