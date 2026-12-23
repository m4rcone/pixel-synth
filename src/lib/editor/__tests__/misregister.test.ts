import { describe, expect, it } from "vitest";
import { inkList } from "../inks";
import { inkOffsets, printShifted, shiftMasks } from "../misregister";
import { renderPixels } from "../pipeline";
import { createPixels, type Pixels } from "../pixels";
import { composeInks } from "../plates";
import { renderSeparation } from "../separation";
import {
  DEFAULT_SETTINGS,
  MISREGISTER_LIMITS,
  type EditorSettings,
} from "../settings";

/** A picture with every tone and hue, and a transparent corner. */
function picture(width = 48, height = 40, cut = true): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      pixels.data[i] = (x * 255) / (width - 1);
      pixels.data[i + 1] = (y * 255) / (height - 1);
      pixels.data[i + 2] = ((x + y) * 255) / (width + height - 2);
      pixels.data[i + 3] = cut && x < 6 && y < 6 ? 0 : 255;
    }
  }
  return pixels;
}

const settings = (patch: Partial<EditorSettings> = {}): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  ...patch,
});

const color = (patch: Partial<EditorSettings["color"]>) => ({
  ...DEFAULT_SETTINGS.color,
  ...patch,
});

/** Pixels as they look: transparent ones all alike. */
function seen({ data }: Pixels) {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) out[i] = out[i + 1] = out[i + 2] = 0;
  }
  return out;
}

const INKS_ON_PAPER = {
  background: "#f4efe4",
  tones: {
    highlights: { color: "#0b3954", range: 255 },
    midtones: { color: "#bb4430", range: 170 },
    shadows: { color: "#231f20", range: 85 },
  },
};

/** Looks with more than one ink. */
const LOOKS: [string, EditorSettings][] = [
  ["1-bit, three light dot colors", settings({ colorCount: 3 })],
  ["1-bit, two inks on paper", settings({ colorCount: 2, ...INKS_ON_PAPER })],
  [
    "1-bit, three inks on a clear sheet",
    settings({ colorCount: 3, ...INKS_ON_PAPER, background: null }),
  ],
  [
    "1-bit, three inks on a screen",
    settings({ algorithm: "halftone", colorCount: 3, ...INKS_ON_PAPER }),
  ],
  [
    "ASCII in two colors",
    settings({ algorithm: "ascii", colorCount: 2, ...INKS_ON_PAPER }),
  ],
  ["a palette by color", settings({ color: color({ mode: "palette" }) })],
  [
    "a palette by brightness, on a screen",
    settings({
      algorithm: "halftone",
      color: color({
        mode: "palette",
        palette: "gameboy",
        match: "brightness",
      }),
    }),
  ],
  [
    "colors from the image",
    settings({
      algorithm: "bayer-4-4",
      color: color({ mode: "palette", palette: "extracted", extractCount: 6 }),
    }),
  ],
  ["CMYK", settings({ algorithm: "halftone", color: color({ mode: "cmyk" }) })],
  ["CMYK, diffused", settings({ color: color({ mode: "cmyk", black: 1 }) })],
  ["RGB", settings({ color: color({ mode: "rgb" }) })],
  [
    "RGB on screens",
    settings({ algorithm: "halftone", color: color({ mode: "rgb" }) }),
  ],
];

describe("where the plates land", () => {
  it("moves nothing in register, or with a single ink", () => {
    expect(inkOffsets(4, 0, 7)).toEqual([]);
    expect(inkOffsets(1, 5, 7)).toEqual([]);
    expect(inkOffsets(0, 5, 7)).toEqual([]);
  });

  it("moves every ink as far as asked, by whole pixels", () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (let amount = 1; amount <= MISREGISTER_LIMITS.max; amount++) {
        const offsets = inkOffsets(4, amount, seed);
        expect(offsets).toHaveLength(4);
        for (const { x, y } of offsets) {
          expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
          // Rounding moves each coordinate by half a pixel at most.
          expect(Math.abs(Math.hypot(x, y) - amount)).toBeLessThanOrEqual(
            Math.SQRT1_2,
          );
        }
      }
    }
  });

  it("at one pixel, moves each ink to one of the eight around", () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const { x, y } of inkOffsets(4, 1, seed)) {
        expect(Math.max(Math.abs(x), Math.abs(y))).toBe(1);
      }
    }
  });

  it("sends no two inks the same way", () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const count of [2, 3, 4, 8]) {
        const offsets = inkOffsets(count, 4, seed);
        const places = new Set(offsets.map(({ x, y }) => `${x},${y}`));
        expect(places.size).toBe(count);
      }
    }
  });

  it("follows the seed", () => {
    expect(inkOffsets(4, 3, 11)).toEqual(inkOffsets(4, 3, 11));
    const first = new Set(
      Array.from({ length: 30 }, (_, seed) => {
        const [{ x, y }] = inkOffsets(4, 3, seed + 1);
        return `${x},${y}`;
      }),
    );
    expect(first.size).toBeGreaterThan(6);
  });
});

describe("moved plates", () => {
  it("move each ink's bit, off the edge or around it", () => {
    // Two inks on a 3 × 2 sheet: the first at the left, the second at the
    // right of the top row.
    const masks = Uint8Array.from([1, 0, 2, 0, 0, 0]);
    const offsets = [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ];
    expect([...shiftMasks(masks, 3, 2, offsets, false)]).toEqual([
      0, 1, 0, 0, 0, 0,
    ]);
    expect([...shiftMasks(masks, 3, 2, offsets, true)]).toEqual([
      0, 1, 0, 2, 0, 0,
    ]);
  });

  it("print one color where one ink lands, and a mix where two meet", () => {
    // Ink 1 on the first pixel, ink 2 on the second; ink 2 moves left.
    const plate = Uint8Array.from([1, 2, 0]);
    const inks: [number, number, number][] = [
      [0, 174, 239],
      [255, 242, 0],
    ];
    const print = (blend: "multiply" | "opaque" | "add") =>
      printShifted(
        plate,
        3,
        1,
        inks,
        blend === "add" ? null : [255, 255, 255],
        blend,
        [
          { x: 0, y: 0 },
          { x: -1, y: 0 },
        ],
        false,
        null,
      ).data;
    expect([...print("multiply")]).toEqual([
      // Cyan under yellow: green.
      0, 165, 0, 255,
      // Where the yellow was: paper.
      255, 255, 255, 255, 255, 255, 255, 255,
    ]);
    expect([...print("opaque").subarray(0, 4)]).toEqual([255, 242, 0, 255]);
    expect([...print("add")]).toEqual([
      255, 255, 239, 255,
      // No paper: nothing at all.
      0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });

  it("keep off the pixels that aren't there", () => {
    const plate = Uint8Array.from([1, 2, 1]);
    const printed = printShifted(
      plate,
      3,
      1,
      [
        [10, 20, 30],
        [200, 100, 50],
      ],
      [255, 255, 255],
      "multiply",
      [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
      ],
      false,
      Uint8Array.from([0, 1, 0]),
    ).data;
    // The middle pixel is cut out: it takes no ink, and gives none to the
    // first pixel, where its ink would have moved.
    expect([...printed]).toEqual([
      255, 255, 255, 255, 0, 0, 0, 0, 255, 255, 255, 255,
    ]);
  });
});

describe("misregistration", () => {
  const offsetsFor = (
    look: EditorSettings,
    palette: string[] | null,
    ids: string[],
  ) => {
    const { inks } = inkList(look, palette);
    const offsets = inkOffsets(inks.length, look.misregister, look.seed);
    // A separation leaves out the colors nothing uses.
    return ids.map((id) => offsets[inks.findIndex((ink) => ink.id === id)]);
  };

  it.each(LOOKS)("%s: the render is its plates, moved", (_, look) => {
    const source = picture();
    for (const tile of ["off", "repeat"] as const) {
      for (const [misregister, seed] of [
        [1, 3],
        [3, 1],
        [8, 29],
      ]) {
        const moved = { ...look, tile, misregister, seed };
        const { separation, palette } = renderSeparation(source, moved);
        const rendered = renderPixels(source, moved, { dither: true });
        expect(rendered.palette).toEqual(palette);
        const offsets = offsetsFor(
          moved,
          palette,
          separation.inks.map((ink) => ink.id),
        );
        expect(offsets.every(Boolean)).toBe(true);
        expect(seen(rendered.pixels)).toEqual(
          seen(composeInks(separation, offsets, tile !== "off")),
        );
        // And it shows: not the render in register.
        expect(seen(rendered.pixels)).not.toEqual(
          seen(
            renderPixels(source, { ...moved, misregister: 0 }, { dither: true })
              .pixels,
          ),
        );
      }
    }
  });

  it.each(LOOKS)("%s: the plates stay in register", (_, look) => {
    const source = picture();
    const { separation } = renderSeparation(source, look);
    const moved = renderSeparation(source, { ...look, misregister: 5 });
    expect(moved.separation).toEqual(separation);
  });

  it.each([
    ["1-bit", settings()],
    [
      "one ink on paper",
      settings({ colorCount: 1, ...INKS_ON_PAPER, algorithm: "halftone" }),
    ],
    [
      "a palette of two colors",
      settings({
        color: color({
          mode: "palette",
          palette: "custom",
          custom: ["#101418", "#f2efe6"],
        }),
      }),
    ],
  ])("%s has one ink: nothing to be out of register with", (_, look) => {
    const source = picture();
    const { palette } = renderPixels(source, look, { dither: true });
    expect(inkList(look, palette).inks).toHaveLength(1);
    expect(
      renderPixels(source, { ...look, misregister: 6 }, { dither: true }).pixels
        .data,
    ).toEqual(renderPixels(source, look, { dither: true }).pixels.data);
  });

  it("leaves transparent pixels alone", () => {
    const source = picture();
    for (const [, look] of LOOKS) {
      const { pixels } = renderPixels(
        source,
        { ...look, misregister: 4 },
        { dither: true },
      );
      // On a clear sheet, what no ink covers shows nothing either.
      const clear = look.color.mode === "mono" && look.background === null;
      let bare = 0;
      for (let i = 3; i < pixels.data.length; i += 4) {
        if (source.data[i] === 0) expect(pixels.data[i]).toBe(0);
        else if (!clear) expect(pixels.data[i]).toBe(255);
        else if (pixels.data[i] === 0) bare++;
      }
      if (clear) expect(bare).toBeGreaterThan(0);
    }
  });

  it("changes nothing before the dither", () => {
    const source = picture();
    const look = settings({ colorCount: 3, misregister: 4 });
    expect(renderPixels(source, look, { dither: false }).pixels.data).toEqual(
      renderPixels(source, { ...look, misregister: 0 }, { dither: false })
        .pixels.data,
    );
  });
});
