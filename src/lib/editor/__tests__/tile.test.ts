import { describe, expect, it } from "vitest";
import { ALGORITHMS } from "@/lib/algorithms";
import { getMethod } from "../dither";
import { applyFilters } from "../filters";
import { DOT_CLASSES } from "../matrices";
import { prepare, renderPixels } from "../pipeline";
import { clonePixels, createPixels, type Pixels } from "../pixels";
import { resizeArea } from "../resize";
import {
  screenLattice,
  screenThreshold,
  TABLE,
  type ScreenSpot,
} from "../screen";
import {
  DEFAULT_FILTERS,
  DEFAULT_SETTINGS,
  processedSize,
  renderSize,
  TILE_PERIODS,
  tilePeriod,
  type EditorSettings,
} from "../settings";
import {
  continueTile,
  cutTile,
  edgeIndex,
  mirrorQuarter,
  mirrorTile,
  stitchTile,
  TILE_MARGIN,
  wrapIndex,
} from "../tile";

const settings = (patch: Partial<EditorSettings> = {}): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  tile: "repeat",
  ...patch,
});

const color = (patch: Partial<EditorSettings["color"]>) => ({
  ...DEFAULT_SETTINGS.color,
  ...patch,
});

/** An image from a color per pixel. */
function paint(
  width: number,
  height: number,
  at: (x: number, y: number) => [number, number, number],
): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels.data.set([...at(x, y), 255], (y * width + x) * 4);
    }
  }
  return pixels;
}

/**
 * A picture whose edges meet: one wave across, one down, in three hues,
 * the edges on a slope of each (a tone as any other, not an extreme).
 */
const waves = (width: number, height: number) =>
  paint(width, height, (x, y) => {
    const across = Math.sin((2 * Math.PI * x) / width + 1);
    const down = Math.cos((2 * Math.PI * y) / height + 2);
    return [
      128 + 90 * across * down,
      128 + 90 * across,
      128 - 90 * down * down * across,
    ];
  });

const flat = (width: number, height: number, tone: number) =>
  paint(width, height, () => [tone, tone, tone]);

/** The image moved around its own edges. */
function shifted(pixels: Pixels, dx: number, dy: number): Pixels {
  const { width, height } = pixels;
  const out = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from =
        (wrapIndex(y - dy, height) * width + wrapIndex(x - dx, width)) * 4;
      out.data.set(pixels.data.subarray(from, from + 4), (y * width + x) * 4);
    }
  }
  return out;
}

/**
 * How many pairs of neighbors are the same color across every line between
 * two columns and between two rows, the last of each being the seam: the
 * last column against the first, the last row against the first.
 */
function alike({ data, width, height }: Pixels) {
  const columns = new Array<number>(width).fill(0);
  const rows = new Array<number>(height).fill(0);
  const same = (a: number, b: number) =>
    data[a * 4] === data[b * 4] &&
    data[a * 4 + 1] === data[b * 4 + 1] &&
    data[a * 4 + 2] === data[b * 4 + 2];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (same(p, y * width + ((x + 1) % width))) columns[x]++;
      if (same(p, ((y + 1) % height) * width + x)) rows[y]++;
    }
  }
  return { columns, rows };
}

/** How far the seam's count falls outside what the lines inside show. */
function apart(counts: number[]) {
  const inside = counts.slice(0, -1);
  const seam = counts[counts.length - 1];
  return Math.max(0, Math.min(...inside) - seam, seam - Math.max(...inside));
}

describe("tile helpers", () => {
  it("goes around the ends, or stops at them", () => {
    expect([-1, 0, 4, 5, 11].map((i) => wrapIndex(i, 5))).toEqual([
      4, 0, 4, 0, 1,
    ]);
    expect([-3, 0, 4, 5].map((i) => edgeIndex(i, 5, false))).toEqual([
      0, 0, 4, 4,
    ]);
    expect([-3, 0, 4, 5].map((i) => edgeIndex(i, 5, true))).toEqual([
      2, 0, 4, 0,
    ]);
  });

  it("continues a tile with what its neighbors show, and cuts it back", () => {
    const tile = waves(7, 5);
    const continued = continueTile(tile, 9);
    expect([continued.width, continued.height]).toEqual([25, 23]);
    for (const [x, y] of [
      [0, 0],
      [8, 8],
      [9, 9],
      [24, 22],
      [3, 17],
    ]) {
      const from = (wrapIndex(y - 9, 5) * 7 + wrapIndex(x - 9, 7)) * 4;
      const at = (y * 25 + x) * 4;
      expect([...continued.data.subarray(at, at + 4)]).toEqual([
        ...tile.data.subarray(from, from + 4),
      ]);
    }
    const words = new Uint32Array(continued.data.buffer);
    expect(cutTile(words, 7, 5, 9)).toEqual(new Uint32Array(tile.data.buffer));
  });

  it("mirrors a quarter into a tile, even or odd", () => {
    const quarter = waves(3, 2);
    const at = (pixels: Pixels, x: number, y: number) => [
      ...pixels.data.subarray(
        (y * pixels.width + x) * 4,
        (y * pixels.width + x) * 4 + 3,
      ),
    ];
    for (const [width, height] of [
      [6, 4],
      [5, 3],
    ]) {
      expect([mirrorQuarter(width), mirrorQuarter(height)]).toEqual([3, 2]);
      const tile = mirrorTile(quarter, width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          expect(at(tile, x, y)).toEqual(
            at(
              quarter,
              Math.min(x, width - 1 - x),
              Math.min(y, height - 1 - y),
            ),
          );
        }
      }
    }
  });
});

describe("stitching a tile", () => {
  // One value per pixel of a continued plane, from its place in the tile's
  // own coordinates (negative in the margin).
  const plane = (
    width: number,
    height: number,
    margin: number,
    at: (x: number, y: number) => number,
  ) => {
    const stride = width + 2 * margin;
    return Uint8Array.from({ length: stride * (height + 2 * margin) }, (_, p) =>
      at((p % stride) - margin, Math.floor(p / stride) - margin),
    );
  };

  it("is the plain cut where the pattern already repeats", () => {
    const repeating = plane(12, 10, 8, (x, y) =>
      (wrapIndex(x, 12) * 7 + wrapIndex(y, 10) * 3) % 5 < 2 ? 1 : 0,
    );
    expect(stitchTile(repeating, 12, 10, 8)).toEqual(
      cutTile(repeating, 12, 10, 8),
    );
  });

  it("takes the columns that follow the right edge, up to where they agree", () => {
    // The tile's first three columns were made otherwise than the same
    // columns made again after its right edge; from there on they agree.
    const width = 12;
    const made = plane(width, 10, 8, (x, y) => {
      const again = x >= width;
      const column = wrapIndex(x, width);
      const value = (column * 5 + wrapIndex(y, 10) * 3) % 4 < 2 ? 1 : 0;
      return column < 3 && !again && x >= 0 ? 1 - value : value;
    });
    const stitched = stitchTile(made, width, 10, 8);
    const straight = cutTile(made, width, 10, 8);
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < width; x++) {
        const value = (x * 5 + y * 3) % 4 < 2 ? 1 : 0;
        expect(stitched[y * width + x]).toBe(value);
        expect(straight[y * width + x]).toBe(x < 3 ? 1 - value : value);
      }
    }
  });

  it("takes the rows that follow the bottom edge likewise", () => {
    const height = 10;
    const made = plane(12, height, 8, (x, y) => {
      const row = wrapIndex(y, height);
      const value = (wrapIndex(x, 12) * 5 + row * 3) % 4 < 2 ? 1 : 0;
      return row < 2 && y >= 0 && y < height ? 1 - value : value;
    });
    const stitched = stitchTile(made, 12, height, 8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < 12; x++) {
        expect(stitched[y * 12 + x]).toBe((x * 5 + y * 3) % 4 < 2 ? 1 : 0);
      }
    }
  });

  it("cuts a tile too small to stitch straight out", () => {
    const tiny = plane(1, 1, 4, (x, y) => (x === 0 && y === 0 ? 7 : 1));
    expect([...stitchTile(tiny, 1, 1, 4)]).toEqual([7]);
  });
});

describe("the size of a tile", () => {
  const source = { width: 100, height: 70 };

  it("is the processed size until the image is a tile", () => {
    for (const scale of [1, 0.5, 0.33]) {
      expect(
        renderSize(source, {
          ...DEFAULT_SETTINGS,
          algorithm: "bayer-8-8",
          scale,
        }),
      ).toEqual(processedSize(source, scale));
    }
  });

  it("comes to whole periods of the pattern", () => {
    expect(renderSize(source, settings({ algorithm: "bayer-8-8" }))).toEqual({
      width: 104,
      height: 72,
    });
    expect(
      renderSize(source, settings({ algorithm: "bayer-8-8", scale: 0.5 })),
    ).toEqual({ width: 48, height: 32 });
    expect(
      renderSize(
        source,
        settings({
          algorithm: "ascii",
          ascii: { ...DEFAULT_SETTINGS.ascii, size: 2 },
        }),
      ),
    ).toEqual({ width: 96, height: 64 });
    // Never less than one period.
    expect(
      renderSize(
        { width: 3, height: 3 },
        settings({
          algorithm: "edge-ascii",
          ascii: { ...DEFAULT_SETTINGS.ascii, size: 4 },
        }),
      ),
    ).toEqual({ width: 24, height: 32 });
  });

  it("stays as it is for patterns without a period", () => {
    for (const algorithm of [
      "floyd-steinberg",
      "blue-noise",
      "halftone",
      "random-dither",
      "none",
    ] as const) {
      expect(renderSize(source, settings({ algorithm }))).toEqual(source);
      expect(tilePeriod(settings({ algorithm }))).toEqual({
        width: 1,
        height: 1,
      });
    }
  });

  it("knows every pattern's period as the engine has it", () => {
    for (const { slug } of ALGORITHMS) {
      const method = getMethod(slug);
      const side = method.kind === "ordered" ? method.matrix().size : 0;
      const expected =
        method.kind === "ascii"
          ? "cell"
          : method.kind === "dots"
            ? DOT_CLASSES.size
            : // The large blue-noise mask shows no period to break.
              side > 0 && side <= 16
              ? side
              : undefined;
      expect(TILE_PERIODS[slug], slug).toBe(expected);
    }
  });

  it("is the size the pipeline renders", () => {
    const look = settings({ algorithm: "bayer-8-8" });
    const { pixels } = renderPixels(waves(100, 70), look, { dither: true });
    expect([pixels.width, pixels.height]).toEqual([104, 72]);
    // Not dithered, it is no tile: the image as it came.
    const plain = renderPixels(waves(100, 70), look, { dither: false });
    expect([plain.pixels.width, plain.pixels.height]).toEqual([100, 70]);
  });
});

describe("mirror", () => {
  it("lays the image out as four mirrored copies, at the same size", () => {
    const source = paint(40, 30, (x, y) => [x * 6, y * 8, (x * y) % 256]);
    // Even sides, an odd height, an odd width.
    for (const [scale, width, height] of [
      [1, 40, 30],
      [0.5, 20, 15],
      [0.525, 21, 16],
    ]) {
      const look = settings({ tile: "mirror", algorithm: "none", scale });
      const tile = prepare(source, look, true);
      expect([tile.width, tile.height]).toEqual([width, height]);
      const quarter = resizeArea(
        source,
        mirrorQuarter(width),
        mirrorQuarter(height),
      );
      expect(tile.data).toEqual(mirrorTile(quarter, width, height).data);
      // Each half is the other one's reflection.
      const row = (y: number) => [
        ...tile.data.subarray(y * width * 4, (y + 1) * width * 4),
      ];
      expect(row(0)).toEqual(row(height - 1));
      const first = row(3);
      for (let x = 0; x < width; x++) {
        expect(first.slice(x * 4, x * 4 + 4)).toEqual(
          first.slice((width - 1 - x) * 4, (width - x) * 4),
        );
      }
    }
  });
});

describe("filters on a tile", () => {
  const blurred = (
    source: Pixels,
    patch: Partial<typeof DEFAULT_FILTERS>,
    wrap: boolean,
  ) => {
    const pixels = clonePixels(source);
    applyFilters(pixels, { ...DEFAULT_FILTERS, ...patch }, 1, wrap);
    return pixels;
  };

  it.each([
    ["a light blur", { blur: 1 }],
    ["a heavy blur", { blur: 5 }],
    ["sharpen", { sharpen: 2 }],
    ["edges", { edges: 1 }],
  ])("%s goes around the edges", (_, patch) => {
    // Hard edges right at the borders, so a filter that stopped there shows.
    const source = paint(24, 18, (x, y) =>
      x < 3 || y > 14 ? [250, 40, 10] : [20, 90, 200],
    );
    // Moved around its edges and filtered, a tile is the filtered tile
    // moved the same way.
    const moved = blurred(shifted(source, 5, -4), patch, true);
    expect(moved.data).toEqual(
      shifted(blurred(source, patch, true), 5, -4).data,
    );
    // Stopping at the edges, it isn't.
    expect(blurred(shifted(source, 5, -4), patch, false).data).not.toEqual(
      shifted(blurred(source, patch, false), 5, -4).data,
    );
  });
});

describe("screens on a tile", () => {
  const tile = { width: 100, height: 76 };
  const SPOTS: ScreenSpot[] = ["round", "ellipse", "cross", "line", "hatch"];

  it("fits its cells to the tile", () => {
    for (const angle of [0, 15, 22.5, 45, 75, 90, 133]) {
      for (const size of [4, 8, 13.5, 40]) {
        const { u, v } = screenLattice({ size, angle }, tile);
        for (const direction of [u, v]) {
          // A whole number of cells across the tile and down it.
          expect(direction.x * tile.width).toBeCloseTo(
            Math.round(direction.x * tile.width),
            9,
          );
          expect(direction.y * tile.height).toBeCloseTo(
            Math.round(direction.y * tile.height),
            9,
          );
        }
        // Near the screen asked for: half a cell over the tile, at most.
        const free = screenLattice({ size, angle });
        const half = 0.5 + 1e-9;
        expect(Math.abs(u.x - free.u.x) * tile.width).toBeLessThanOrEqual(half);
        expect(Math.abs(v.y - free.v.y) * tile.height).toBeLessThanOrEqual(
          half,
        );
      }
    }
  });

  it("keeps a screen larger than the tile from going flat", () => {
    const small = { width: 6, height: 5 };
    const { u, v } = screenLattice({ size: 64, angle: 45 }, small);
    expect(Math.abs(u.x * v.y - u.y * v.x)).toBeGreaterThan(0);
  });

  // A pixel right on a step of the screen (the middle or the edge of a
  // cell, where its mirrored halves trade places, or between two entries
  // of the spot's table) falls to either side by the last bit of a sum, a
  // tile further on as well: the screen is compared everywhere else.
  const onStep = (
    { u, v }: ReturnType<typeof screenLattice>,
    x: number,
    y: number,
  ) =>
    [u, v].some((direction) => {
      const turns =
        ((x + 0.5) * direction.x + (y + 0.5) * direction.y) * 2 * TABLE;
      return Math.abs(turns - Math.round(turns)) < 1e-6;
    });

  it.each(SPOTS)("a %s screen comes back at each edge", (spot) => {
    let compared = 0;
    for (const angle of [0, 15, 45, 75]) {
      for (const size of [5, 8, 12]) {
        const lattice = screenLattice({ size, angle }, tile);
        for (const light of [false, true]) {
          const level = screenThreshold({ size, angle }, spot, light, tile);
          for (let n = 0; n < 60; n++) {
            const x = (n * 37) % tile.width;
            const y = (n * 23) % tile.height;
            if (onStep(lattice, x, y)) continue;
            compared++;
            expect(level(x + tile.width, y)).toBe(level(x, y));
            expect(level(x, y + tile.height)).toBe(level(x, y));
            expect(level(x - tile.width, y - tile.height)).toBe(level(x, y));
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(1000);
  });

  it("left alone, a turned screen doesn't", () => {
    const level = screenThreshold({ size: 8, angle: 15 }, "round", false);
    let same = 0;
    for (let n = 0; n < 60; n++) {
      const x = (n * 37) % tile.width;
      const y = (n * 23) % tile.height;
      if (level(x + tile.width, y) === level(x, y)) same++;
    }
    expect(same).toBeLessThan(6);
  });
});

describe("ASCII on a tile", () => {
  const ascii = (patch: Partial<EditorSettings["ascii"]> = {}) => ({
    ...DEFAULT_SETTINGS.ascii,
    ...patch,
  });
  // Detail at every edge, so a cell cut there would show.
  const picture = (width: number, height: number) =>
    paint(width, height, (x, y) => {
      const ring =
        Math.sin((2 * Math.PI * x) / width) +
        Math.cos((4 * Math.PI * y) / height);
      const tone = ring > 0.4 ? 235 : ring < -0.6 ? 25 : 120;
      return [tone, 255 - tone, (tone * 3) % 256];
    });

  it.each([
    ["1-bit", settings({ algorithm: "ascii" })],
    [
      "Edge ASCII",
      settings({ algorithm: "edge-ascii", ascii: ascii({ edges: 100 }) }),
    ],
    [
      "a palette",
      settings({
        algorithm: "edge-ascii",
        ascii: ascii({ edges: 100 }),
        color: color({ mode: "palette", palette: "pico8" }),
      }),
    ],
    [
      "CMYK, each ink's grid half a cell off",
      settings({ algorithm: "ascii", color: color({ mode: "cmyk" }) }),
    ],
    [
      "CMYK at twice the size",
      settings({
        algorithm: "edge-ascii",
        ascii: ascii({ size: 2, edges: 100 }),
        color: color({ mode: "cmyk" }),
      }),
    ],
  ])(
    "%s: moved by whole cells, the characters move with the tile",
    (_, look) => {
      const cell = tilePeriod(look);
      const source = picture(cell.width * 8, cell.height * 6);
      const render = (image: Pixels) =>
        renderPixels(image, look, { dither: true }).pixels;
      const dx = cell.width * 3;
      const dy = -cell.height * 2;
      expect(render(shifted(source, dx, dy)).data).toEqual(
        shifted(render(source), dx, dy).data,
      );
    },
  );

  it("without the tile, CMYK's half cells at the edges stay apart", () => {
    const look = settings({
      tile: "off",
      algorithm: "ascii",
      color: color({ mode: "cmyk" }),
    });
    const source = picture(48, 48);
    const render = (image: Pixels) =>
      renderPixels(image, look, { dither: true }).pixels;
    expect(render(shifted(source, 18, -16)).data).not.toEqual(
      shifted(render(source), 18, -16).data,
    );
  });
});

describe("a tile's seams", () => {
  const LOOKS: [string, Partial<EditorSettings>][] = [
    ...ALGORITHMS.map(
      ({ slug }) =>
        [slug, { algorithm: slug }] as [string, Partial<EditorSettings>],
    ),
    [
      "a palette, diffused",
      { color: color({ mode: "palette", palette: "pico8" }) },
    ],
    [
      "a palette by brightness, diffused",
      {
        algorithm: "atkinson",
        color: color({
          mode: "palette",
          palette: "gameboy",
          match: "brightness",
        }),
      },
    ],
    [
      "a palette on a screen",
      {
        algorithm: "halftone",
        color: color({ mode: "palette", palette: "gameboy" }),
      },
    ],
    ["CMYK, diffused", { color: color({ mode: "cmyk" }) }],
    [
      "CMYK on screens",
      { algorithm: "halftone", color: color({ mode: "cmyk" }) },
    ],
    ["RGB, diffused", { color: color({ mode: "rgb" }) }],
    [
      "RGB on screens",
      { algorithm: "halftone", color: color({ mode: "rgb" }) },
    ],
    [
      "a line screen, bent and waved",
      {
        algorithm: "line-screen",
        screen: {
          ...DEFAULT_SETTINGS.screen,
          displace: 2,
          wave: 0.6,
          angle: 20,
        },
      },
    ],
    [
      "blurred and sharpened first",
      { filters: { ...DEFAULT_FILTERS, blur: 3, sharpen: 1 } },
    ],
    ["with its edges drawn", { filters: { ...DEFAULT_FILTERS, edges: 1 } }],
    [
      "a color knocked out",
      {
        color: color({ mode: "palette", palette: "pico8" }),
        knockout: {
          enabled: true,
          color: "#404040",
          tolerance: 10,
          feather: 30,
        },
      },
    ],
    ["mirrored", { tile: "mirror" }],
  ];

  // A seam shows as a line of neighbors alike more often, or less, than any
  // line inside the tile; a few pairs of slack for the luck of the draw
  // (without the tile, the seams below are 17 to 54 pairs out).
  const SLACK = 5;

  it.each(LOOKS)("%s: no line shows where two tiles meet", (_, patch) => {
    for (const source of [waves(100, 76), flat(100, 76, 96)]) {
      const { pixels } = renderPixels(source, settings(patch), {
        dither: true,
      });
      const { columns, rows } = alike(pixels);
      expect(apart(columns)).toBeLessThanOrEqual(SLACK);
      expect(apart(rows)).toBeLessThanOrEqual(SLACK);
    }
  });

  it.each([
    ["floyd-steinberg", "columns"],
    ["jarvis-judice-and-ninke-jjn", "columns"],
    ["line-screen", "columns"],
    ["halftone", "rows"],
  ] as const)("without the tile, %s shows one", (algorithm, lines) => {
    const { pixels } = renderPixels(
      flat(100, 76, 96),
      settings({ algorithm, tile: "off" }),
      { dither: true },
    );
    expect(apart(alike(pixels)[lines])).toBeGreaterThan(2 * SLACK);
  });

  it("error diffusion starts every edge as it goes on", () => {
    // A light flat tone: started cold, the first rows stay empty.
    const rows = (tile: EditorSettings["tile"]) => {
      const { pixels } = renderPixels(
        flat(96, 64, 40),
        settings({ algorithm: "jarvis-judice-and-ninke-jjn", tile }),
        { dither: true },
      );
      return Array.from({ length: 4 }, (_, y) => {
        let dots = 0;
        for (let x = 0; x < 96; x++)
          dots += pixels.data[(y * 96 + x) * 4] ? 1 : 0;
        return dots;
      });
    };
    expect(rows("off").slice(0, 2)).toEqual([0, 0]);
    const tiled = rows("repeat");
    expect(tiled[0] + tiled[1]).toBeGreaterThan(20);
  });

  it("continues a tile by a margin dot diffusion's classes fit", () => {
    expect(TILE_MARGIN % DOT_CLASSES.size).toBe(0);
  });
});
