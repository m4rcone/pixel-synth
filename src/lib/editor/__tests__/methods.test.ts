import { describe, expect, it } from "vitest";
import {
  ALGORITHMS,
  unmixedAlgorithm,
  type AlgorithmId,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { separate } from "../cmyk";
import {
  linearLuminance,
  linearRgb,
  oklabToSrgb,
  relativeLuminance,
  srgbToOklab,
} from "../color";
import { RIEMERSMA_WEIGHTS } from "../diffuse";
import { dither, getMethod } from "../dither";
import {
  DOT_CLASSES,
  hilbertOrder,
  OSTROMOUKHOV,
  ostromoukhovWeights,
} from "../matrices";
import {
  createNearest,
  ditherToPalette,
  extractPalette,
} from "../palette-dither";
import { renderPixels } from "../pipeline";
import { createPixels, hexToRgb, type Pixels, type Rgb } from "../pixels";
import { DEFAULT_SETTINGS, SCAN_DEFAULTS } from "../settings";

const flat = (value: number, width = 64, height = 64) =>
  new Float32Array(width * height).fill(value);

const solid = ([r, g, b]: Rgb, width = 64, height = 64, alpha = 255) => {
  const pixels = createPixels(width, height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.set([r, g, b, alpha], i);
  }
  return pixels;
};

const whiteShare = (bits: Uint8Array) =>
  bits.reduce((sum, bit) => sum + (bit ? 1 : 0), 0) / bits.length;

/** Distinct colors of an image, as "r,g,b". */
const colorsOf = ({ data }: Pixels) => {
  const seen = new Set<string>();
  for (let i = 0; i < data.length; i += 4) {
    seen.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
  }
  return seen;
};

const mean = ({ data }: Pixels, channel: number) => {
  let sum = 0;
  for (let i = channel; i < data.length; i += 4) sum += data[i];
  return sum / (data.length / 4);
};

describe("method data", () => {
  it("has Ostromoukhov's 128 levels, each summing its weights", () => {
    expect(OSTROMOUKHOV).toHaveLength(128);
    for (const [right, downLeft, down, sum] of OSTROMOUKHOV) {
      expect(right + downLeft + down).toBe(sum);
    }
    // The table mirrors at mid-gray.
    expect(ostromoukhovWeights(200)).toBe(OSTROMOUKHOV[55]);
    expect(ostromoukhovWeights(-4)).toBe(OSTROMOUKHOV[0]);
    expect(ostromoukhovWeights(300)).toBe(OSTROMOUKHOV[0]);
  });

  it("ranks every cell of Knuth's class matrix once", () => {
    expect([...DOT_CLASSES.ranks].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 64 }, (_, i) => i),
    );
  });

  it("walks a Hilbert curve through every pixel once, step by step", () => {
    for (const side of [1, 2, 8, 16]) {
      const order = hilbertOrder(side, side);
      expect(new Set(order).size).toBe(side * side);
      for (let i = 1; i < order.length; i++) {
        const [a, b] = [order[i - 1], order[i]];
        const dx = Math.abs((a % side) - (b % side));
        const dy = Math.abs(Math.floor(a / side) - Math.floor(b / side));
        expect(dx + dy).toBe(1);
      }
    }
    // Other sizes: the curve of the square that covers them, cut.
    for (const [width, height] of [
      [5, 3],
      [1, 7],
      [33, 2],
    ]) {
      const order = hilbertOrder(width, height);
      expect(new Set(order).size).toBe(width * height);
      expect(Math.max(...order)).toBe(width * height - 1);
    }
  });

  it("weighs Riemersma's queue from 1 to 16", () => {
    expect([...RIEMERSMA_WEIGHTS]).toEqual([
      1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 8, 9, 11, 13, 16,
    ]);
  });

  it("lists the scan order of exactly the algorithms that scan rows", () => {
    for (const { slug } of ALGORITHMS) {
      const method = getMethod(slug);
      const order = SCAN_DEFAULTS[slug];
      if (method.kind === "diffusion") {
        expect(order, slug).toBe(method.serpentine ? "serpentine" : "raster");
      } else {
        expect(order, slug).toBeUndefined();
      }
    }
  });
});

describe("new error diffusions", () => {
  const NEW: AlgorithmId[] = ["ostromoukhov", "riemersma", "dot-diffusion"];
  /**
   * How far each one's tone may drift: dot diffusion drops the error of the
   * pixels with no later neighbor, and Riemersma's queue forgets every
   * error after 16 pixels.
   */
  const TOLERANCE: Partial<Record<AlgorithmId, number>> = {
    ostromoukhov: 0.02,
    riemersma: 0.04,
    "dot-diffusion": 0.05,
  };

  it.each(NEW)("%s keeps the tone of flat grays", (slug) => {
    const tolerance = TOLERANCE[slug]!;
    for (const gray of [24, 64, 128, 192, 232]) {
      const bits = dither(flat(gray), 64, 64, slug);
      expect(Math.abs(whiteShare(bits) - gray / 255), `${gray}`).toBeLessThan(
        tolerance,
      );
    }
  });

  it("dot diffusion hands its error on the way Knuth wrote it", () => {
    // Class by class, over the whole image each time: a pixel's error goes
    // to the neighbors of a higher class, by 3 − dx² − dy².
    const size = 40;
    const gray = Float32Array.from({ length: size * size }, (_, p) => {
      const x = p % size;
      const y = Math.floor(p / size);
      return 128 + 100 * Math.sin(x / 8) * Math.cos(y / 6) + ((p * 31) % 19);
    });
    const classOf = (x: number, y: number) =>
      DOT_CLASSES.ranks[(y % 8) * 8 + (x % 8)];
    const values = Float64Array.from(gray);
    const expected = new Uint8Array(size * size);
    for (let rank = 0; rank < 64; rank++) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (classOf(x, y) !== rank) continue;
          const p = y * size + x;
          expected[p] = values[p] < 128 ? 0 : 255;
          const later: [number, number][] = [];
          for (let ny = y - 1; ny <= y + 1; ny++) {
            for (let nx = x - 1; nx <= x + 1; nx++) {
              if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
              if (classOf(nx, ny) <= rank) continue;
              later.push([ny * size + nx, 3 - (nx - x) ** 2 - (ny - y) ** 2]);
            }
          }
          const total = later.reduce((sum, [, weight]) => sum + weight, 0);
          for (const [n, weight] of later) {
            values[n] += ((values[p] - expected[p]) * weight) / total;
          }
        }
      }
    }
    expect(dither(gray, size, size, "dot-diffusion")).toEqual(expected);
  });

  it.each(NEW)("%s is a plain threshold without diffusion", (slug) => {
    const gray = Float32Array.from(
      { length: 32 * 32 },
      (_, p) => (p * 7) % 256,
    );
    const bits = dither(gray, 32, 32, slug, 0);
    expect(bits).toEqual(Uint8Array.from(gray, (v) => (v < 128 ? 0 : 255)));
  });

  it.each(NEW)("%s keeps the tone of a shape on transparency", (slug) => {
    // An opaque disc in a transparent square: the error meant for the
    // transparent pixels goes to the disc instead of being lost.
    const size = 48;
    const transparent = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inside = (x - 23.5) ** 2 + (y - 23.5) ** 2 < 18 ** 2;
        transparent[y * size + x] = inside ? 0 : 1;
      }
    }
    const tolerance = TOLERANCE[slug]! + 0.01;
    for (const gray of [40, 215]) {
      const bits = dither(
        flat(gray, size, size),
        size,
        size,
        slug,
        1,
        undefined,
        0,
        transparent,
      );
      let lit = 0;
      let count = 0;
      bits.forEach((bit, p) => {
        if (transparent[p]) return;
        count++;
        if (bit) lit++;
      });
      expect(Math.abs(lit / count - gray / 255), `${gray}`).toBeLessThan(
        tolerance,
      );
    }
  });

  it.each(NEW)("%s keeps the tone along a palette's ramp", (slug) => {
    for (const gray of [64, 192]) {
      const out = ditherToPalette(
        solid([gray, gray, gray], 48, 48),
        slug,
        ["#000000", "#ffffff"],
        "brightness",
      );
      const share = mean(out, 0) / 255;
      expect(Math.abs(share - gray / 255), `${gray}`).toBeLessThan(
        TOLERANCE[slug]!,
      );
    }
  });

  it.each(NEW)("%s dithers every channel of a palette", (slug) => {
    // Matched by color, values are clamped to the palette's reach, which
    // drops some error where the dots are sparse: a little lighter.
    const out = ditherToPalette(
      solid([64, 64, 64], 48, 48),
      slug,
      ["#000000", "#ffffff"],
      "color",
    );
    expect(Math.abs(mean(out, 0) / 255 - 64 / 255)).toBeLessThan(0.06);
    expect(colorsOf(out)).toEqual(new Set(["0,0,0", "255,255,255"]));
  });
});

describe("palette mixing", () => {
  /** Hues across, light down: colors a palette has to mix. */
  const colorful = (width = 48, height = 32) => {
    const pixels = createPixels(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / (width - 1);
        const v = y / (height - 1);
        pixels.data.set(
          [u * 255, v * 255, (1 - u) * 255, 255],
          (y * width + x) * 4,
        );
      }
    }
    return pixels;
  };
  const render = (
    algorithm: string,
    color: Partial<typeof DEFAULT_SETTINGS.color>,
  ) =>
    renderPixels(
      colorful(),
      {
        ...DEFAULT_SETTINGS,
        algorithm: algorithm as AlgorithmId,
        color: { ...DEFAULT_SETTINGS.color, ...color },
      },
      { dither: true },
    ).pixels.data;
  const mixing = (ALGORITHMS as readonly AlgorithmInfo[]).filter(
    (algorithm) => algorithm.unmixed,
  );

  it("names a real algorithm for each that mixes", () => {
    expect(mixing.map((algorithm) => algorithm.slug)).toEqual([
      "knoll",
      "yliluoma",
    ]);
    for (const algorithm of mixing) {
      expect(unmixedAlgorithm(algorithm), algorithm.slug).not.toBeNull();
    }
  });

  it.each(mixing.map((algorithm) => [algorithm.slug, algorithm] as const))(
    "%s gives its Bayer matrix's pixels with no colors to mix, not with them",
    (slug, algorithm) => {
      const bayer = unmixedAlgorithm(algorithm)!.slug;
      const pico8 = { mode: "palette", palette: "pico8" } as const;
      for (const color of [
        { mode: "mono" },
        { mode: "cmyk" },
        { ...pico8, match: "brightness" },
      ] as const) {
        expect(render(slug, color), color.mode).toEqual(render(bayer, color));
      }
      const byColor = { ...pico8, match: "color" } as const;
      expect(render(slug, byColor)).not.toEqual(render(bayer, byColor));
    },
  );
});

describe("threshold, scan order and seed", () => {
  it("moves the cut of a plain threshold", () => {
    const gray = flat(100, 8, 8);
    expect(
      whiteShare(
        dither(gray, 8, 8, "none", 1, undefined, 0, null, {
          threshold: 90,
        }),
      ),
    ).toBe(1);
    expect(
      whiteShare(
        dither(gray, 8, 8, "none", 1, undefined, 0, null, {
          threshold: 110,
        }),
      ),
    ).toBe(0);
  });

  it("darkens ordered dithering as it rises", () => {
    const shares = [64, 128, 192].map((threshold) =>
      whiteShare(
        dither(flat(128), 64, 64, "bayer-8-8", 1, undefined, 0, null, {
          threshold,
        }),
      ),
    );
    expect(shares[0]).toBeGreaterThan(shares[1]);
    expect(shares[1]).toBeGreaterThan(shares[2]);
  });

  it("keeps the tone of error diffusion, changing only the texture", () => {
    for (const threshold of [64, 192]) {
      const bits = dither(
        flat(100),
        64,
        64,
        "floyd-steinberg",
        1,
        undefined,
        0,
        null,
        { threshold },
      );
      expect(Math.abs(whiteShare(bits) - 100 / 255)).toBeLessThan(0.02);
      expect(bits).not.toEqual(dither(flat(100), 64, 64, "floyd-steinberg"));
    }
  });

  it("scans in the algorithm's order on auto, or the one chosen", () => {
    const gray = Float32Array.from({ length: 48 * 48 }, (_, p) => p % 251);
    const run = (slug: AlgorithmId, scan: "auto" | "serpentine" | "raster") =>
      dither(gray, 48, 48, slug, 1, undefined, 0, null, { scan });
    expect(run("floyd-steinberg", "auto")).toEqual(
      run("floyd-steinberg", "serpentine"),
    );
    expect(run("floyd-steinberg", "raster")).not.toEqual(
      run("floyd-steinberg", "serpentine"),
    );
    expect(run("atkinson", "auto")).toEqual(run("atkinson", "raster"));
    expect(run("ostromoukhov", "raster")).not.toEqual(
      run("ostromoukhov", "auto"),
    );
  });

  it("reseeds random dither, and draws the same grain for a seed", () => {
    const run = (seed?: number) =>
      dither(flat(128), 32, 32, "random-dither", 1, undefined, 0, null, {
        seed,
      });
    expect(run()).toEqual(run(DEFAULT_SETTINGS.seed));
    expect(run(7)).toEqual(run(7));
    expect(run(7)).not.toEqual(run(8));
    const palette = (seed: number) =>
      ditherToPalette(
        solid([90, 140, 200], 32, 32),
        "random-dither",
        ["#000000", "#ffffff", "#3366cc"],
        "color",
        1,
        undefined,
        { seed },
      ).data;
    expect(palette(3)).not.toEqual(palette(4));
  });

  it("reseeds the noise filter", () => {
    const source = solid([128, 128, 128], 24, 24);
    const render = (seed: number) =>
      renderPixels(
        source,
        {
          ...DEFAULT_SETTINGS,
          algorithm: "none",
          seed,
          filters: { ...DEFAULT_SETTINGS.filters, noise: 0.5 },
        },
        { dither: true },
      ).pixels.data;
    expect(render(5)).toEqual(render(5));
    expect(render(5)).not.toEqual(render(6));
  });
});

describe("linear light", () => {
  it("dithers the light itself: a mid sRGB gray is about a fifth light", () => {
    const source = solid([128, 128, 128]);
    const share = (linear: boolean) =>
      mean(
        renderPixels(
          source,
          { ...DEFAULT_SETTINGS, algorithm: "floyd-steinberg", linear },
          { dither: true },
        ).pixels,
        0,
      ) / 255;
    expect(share(false)).toBeCloseTo(128 / 255, 1);
    expect(share(true)).toBeCloseTo(relativeLuminance([128, 128, 128]), 1);
  });

  it("places ramp colors at their real luminance", () => {
    // Matched by brightness, a gray the palette has comes out flat in
    // linear light too.
    const colors = ["#000000", "#808080", "#ffffff"];
    const out = ditherToPalette(
      solid([128, 128, 128], 16, 16),
      "floyd-steinberg",
      colors,
      "brightness",
      1,
      undefined,
      { linear: true },
    );
    expect(colorsOf(out)).toEqual(new Set(["128,128,128"]));
  });

  it("mixes colors by their light", () => {
    // Half black, half white is a fifth-light gray, not sRGB 128.
    const out = ditherToPalette(
      solid([128, 128, 128], 48, 48),
      "floyd-steinberg",
      ["#000000", "#ffffff"],
      "color",
      1,
      undefined,
      { linear: true },
    );
    expect(mean(out, 0) / 255).toBeCloseTo(
      relativeLuminance([128, 128, 128]),
      1,
    );
  });

  it("separates inks by the light the paper reflects", () => {
    const gray = solid([128, 128, 128], 1, 1);
    const [c] = separate(gray, 0);
    const [linearC] = separate(gray, 0, true);
    // Planes hold what the dither expects: 255 = no ink.
    expect(c[0]).toBeCloseTo(128, 3);
    expect(linearC[0] / 255).toBeCloseTo(relativeLuminance([128, 128, 128]), 5);
  });

  it("computes the luminance of linear light", () => {
    const gray = linearLuminance(solid([128, 128, 128], 1, 1));
    expect(gray[0] / 255).toBeCloseTo(relativeLuminance([128, 128, 128]), 5);
    expect(linearRgb([255, 0, 0])).toEqual([255, 0, 0]);
  });
});

describe("color matching", () => {
  it("round-trips sRGB through OKLab", () => {
    for (const color of [
      [0, 0, 0],
      [255, 255, 255],
      [255, 0, 0],
      [18, 200, 97],
      [128, 128, 128],
    ] as Rgb[]) {
      expect(oklabToSrgb(srgbToOklab(color))).toEqual(color);
    }
  });

  it("matches palette colors to themselves", () => {
    const palette = ["#000000", "#1d2b53", "#7e2553", "#008751", "#ffccaa"].map(
      hexToRgb,
    );
    const nearest = createNearest(palette);
    const linear = createNearest(palette, true);
    palette.forEach((color, index) => {
      expect(nearest(...color)).toBe(index);
      expect(linear(...(linearRgb(color) as Rgb))).toBe(index);
    });
  });

  it("doesn't depend on which color reaches a cache cell first", () => {
    const palette = (["#000000", "#ffffff", "#ff0000", "#0000ff"] as const).map(
      hexToRgb,
    );
    const forward = createNearest(palette);
    const backward = createNearest(palette);
    const cell: Rgb[] = [
      [128, 64, 64],
      [135, 71, 71],
      [131, 66, 70],
    ];
    const a = cell.map((color) => forward(...color));
    const b = [...cell].reverse().map((color) => backward(...color));
    expect(a).toEqual(b.reverse());
    expect(new Set(a).size).toBe(1);
  });
});

describe("Knoll and Yliluoma", () => {
  it("are Bayer 4×4 and 8×8 in 1-bit", () => {
    const gray = Float32Array.from(
      { length: 40 * 40 },
      (_, p) => (p * 13) % 256,
    );
    expect(dither(gray, 40, 40, "knoll")).toEqual(
      dither(gray, 40, 40, "bayer-4-4"),
    );
    expect(dither(gray, 40, 40, "yliluoma")).toEqual(
      dither(gray, 40, 40, "bayer-8-8"),
    );
  });

  it.each(["knoll", "yliluoma"] as const)(
    "%s draws a palette color as itself",
    (slug) => {
      const out = ditherToPalette(
        solid([126, 37, 83], 16, 16),
        slug,
        ["#000000", "#7e2553", "#ffffff", "#29adff"],
        "color",
      );
      expect(colorsOf(out)).toEqual(new Set(["126,37,83"]));
    },
  );

  it.each(["knoll", "yliluoma"] as const)(
    "%s mixes colors that average to the target",
    (slug) => {
      // A dark red, between black and red; 64×64 holds whole tiles.
      const out = ditherToPalette(
        solid([128, 0, 0]),
        slug,
        ["#000000", "#ff0000", "#ffffff", "#0000ff"],
        "color",
      );
      expect(Math.abs(mean(out, 0) - 128)).toBeLessThan(10);
      expect(mean(out, 1)).toBeLessThan(10);
      expect(mean(out, 2)).toBeLessThan(10);
    },
  );

  it("mixes only two colors with Yliluoma", () => {
    const out = ditherToPalette(
      solid([90, 120, 70]),
      "yliluoma",
      ["#000000", "#1d2b53", "#7e2553", "#008751", "#ab5236", "#5f574f"],
      "color",
    );
    expect(colorsOf(out).size).toBeLessThanOrEqual(2);
  });
});

describe("palette extraction", () => {
  const quadrants = (colors: Rgb[]) => {
    const pixels = createPixels(64, 64);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const color = colors[(y < 32 ? 0 : 2) + (x < 32 ? 0 : 1)];
        pixels.data.set([...color, 255], (y * 64 + x) * 4);
      }
    }
    return pixels;
  };

  it("finds the colors of an image made of them, dark to light", () => {
    const colors: Rgb[] = [
      [200, 30, 40],
      [20, 60, 180],
      [240, 220, 120],
      [30, 30, 30],
    ];
    const extracted = extractPalette(quadrants(colors), 4).map(hexToRgb);
    const expected = [...colors].sort(
      (a, b) => relativeLuminance(a) - relativeLuminance(b),
    );
    expect(extracted).toHaveLength(4);
    extracted.forEach((color, i) => {
      color.forEach((v, c) => {
        expect(Math.abs(v - expected[i][c])).toBeLessThanOrEqual(1);
      });
    });
  });

  it("is the same every time, without duplicates", () => {
    const image = quadrants([
      [10, 10, 10],
      [10, 10, 10],
      [250, 250, 250],
      [250, 250, 250],
    ]);
    const first = extractPalette(image, 8);
    expect(extractPalette(image, 8)).toEqual(first);
    expect(new Set(first).size).toBe(first.length);
    expect(first).toHaveLength(2);
  });

  it("doesn't fall into step with a regular pattern", () => {
    // Alternating columns: a fixed stride of 2 would only ever see one.
    const pixels = createPixels(200, 200);
    for (let p = 0; p < 200 * 200; p++) {
      const v = p % 2 === 0 ? 0 : 255;
      pixels.data.set([v, v, v, 255], p * 4);
    }
    expect(extractPalette(pixels, 2)).toEqual(["#000000", "#ffffff"]);
  });
});
