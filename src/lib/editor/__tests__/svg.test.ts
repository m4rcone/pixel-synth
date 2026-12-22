import { describe, expect, it } from "vitest";
import { ALGORITHMS } from "@/lib/algorithms";
import { getMethod } from "../dither";
import { vectorDots } from "../export";
import { inkShapes, plateSvg, separationSvg } from "../export-svg";
import { fieldOutline, pixelOutline } from "../outline";
import { renderSeparation } from "../separation";
import { createPixels, createRandom, type Pixels } from "../pixels";
import { createRenderCore, type WorkerResponse } from "../render-core";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";

type Point = [x: number, y: number];

/**
 * The closed shapes of path data, as polygons: the subset the outlines
 * write (M, m, h, v, l, a for whole circles, z), which this also checks.
 */
function polygons(pieces: string[]): Point[][] {
  const data = pieces.join("");
  expect(data).toMatch(/^[Mmhvlaz0-9 .-]*$/);
  const shapes: Point[][] = [];
  let x = 0;
  let y = 0;
  let start: Point = [0, 0];
  let shape: Point[] = [];
  for (const [, command, rest] of data.matchAll(/([Mmhvlaz])([^Mmhvlaz]*)/g)) {
    const values = [...rest.matchAll(/-?(?:\d+\.?\d*|\.\d+)/g)].map(Number);
    switch (command) {
      case "M":
      case "m":
        expect(values).toHaveLength(2);
        x = command === "M" ? values[0] : start[0] + values[0];
        y = command === "M" ? values[1] : start[1] + values[1];
        start = [x, y];
        shape = [[x, y]];
        break;
      case "h":
        for (const value of values) shape.push([(x += value), y]);
        break;
      case "v":
        for (const value of values) shape.push([x, (y += value)]);
        break;
      case "l":
        expect(values.length % 2).toBe(0);
        for (let k = 0; k < values.length; k += 2) {
          shape.push([(x += values[k]), (y += values[k + 1])]);
        }
        break;
      case "a": {
        // Half a circle to the point across it.
        const [rx, ry, turn, large, sweep, dx, dy] = values;
        expect([rx, turn, large, dy]).toEqual([ry, 0, 1, 0]);
        expect(Math.abs(dx)).toBeCloseTo(2 * rx, 6);
        const cx = x + dx / 2;
        const from = dx > 0 ? Math.PI : 0;
        for (let k = 1; k <= 32; k++) {
          const angle = from + (sweep ? 1 : -1) * (k / 32) * Math.PI;
          shape.push([cx + rx * Math.cos(angle), y + rx * Math.sin(angle)]);
        }
        x += dx;
        break;
      }
      case "z":
        shapes.push(shape);
        [x, y] = start;
        break;
    }
  }
  return shapes;
}

/** Whether a point is inside the shapes, by the even-odd rule. */
function inside(shapes: Point[][], x: number, y: number) {
  let crossings = 0;
  for (const shape of shapes) {
    for (let k = 0; k < shape.length; k++) {
      const [ax, ay] = shape[k];
      const [bx, by] = shape[(k + 1) % shape.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) {
        crossings++;
      }
    }
  }
  return crossings % 2 === 1;
}

/** The area shapes enclose: holes, wound the other way, take theirs out. */
function area(shapes: Point[][]) {
  let sum = 0;
  for (const shape of shapes) {
    for (let k = 0; k < shape.length; k++) {
      const [ax, ay] = shape[k];
      const [bx, by] = shape[(k + 1) % shape.length];
      sum += ax * by - bx * ay;
    }
  }
  return sum / 2;
}

/**
 * The mask path data paints, sampled at pixel centers, by the even-odd rule:
 * each edge flips the pixels before it, in the rows whose centers it crosses.
 */
function painted(pieces: string[], width: number, height: number) {
  const mask = new Uint8Array(width * height);
  for (const shape of polygons(pieces)) {
    for (let k = 0; k < shape.length; k++) {
      const [ax, ay] = shape[k];
      const [bx, by] = shape[(k + 1) % shape.length];
      const top = Math.max(0, Math.floor(Math.min(ay, by)));
      const bottom = Math.min(height, Math.ceil(Math.max(ay, by)));
      for (let row = top; row < bottom; row++) {
        const y = row + 0.5;
        if (ay > y === by > y) continue;
        const edge = ax + ((y - ay) / (by - ay)) * (bx - ax);
        for (let x = 0; x < width && x + 0.5 < edge; x++) {
          mask[row * width + x] ^= 1;
        }
      }
    }
  }
  return mask;
}

describe("the outline of pixels", () => {
  it("is one rectangle for a block, wound clockwise", () => {
    const mask = new Uint8Array(6 * 5);
    for (let y = 1; y < 4; y++) for (let x = 2; x < 6; x++) mask[y * 6 + x] = 1;
    expect(pixelOutline(mask, 6, 5).join("")).toBe("M2 1h4v3h-4z");
  });

  it("draws nothing for an empty mask and the sheet for a full one", () => {
    expect(pixelOutline(new Uint8Array(12), 4, 3)).toEqual([]);
    expect(pixelOutline(new Uint8Array(12).fill(1), 4, 3).join("")).toBe(
      "M0 0h4v3h-4z",
    );
  });

  it("keeps pixels that only meet at a corner apart, each a square", () => {
    const mask = Uint8Array.from([1, 0, 1, 0, 1, 0, 1, 0, 1]);
    expect(pixelOutline(mask, 3, 3).join("")).toBe(
      "M0 0h1v1h-1zm2 0h1v1h-1zm-1 1h1v1h-1zm-1 1h1v1h-1zm2 0h1v1h-1z",
    );
  });

  it("winds a hole the other way, so either fill rule leaves it open", () => {
    const mask = Uint8Array.from([1, 1, 1, 1, 0, 1, 1, 1, 1]);
    const data = pixelOutline(mask, 3, 3).join("");
    expect(data).toBe("M0 0h3v3h-3zm1 1v1h1v-1z");
    const [sheet, hole] = polygons([data]);
    expect(area([sheet])).toBe(9);
    expect(area([hole])).toBe(-1);
  });

  it("paints exactly the mask, whatever its pattern", () => {
    const random = createRandom(7);
    for (const density of [0.05, 0.3, 0.5, 0.7, 0.95]) {
      const width = 23;
      const height = 17;
      const mask = Uint8Array.from({ length: width * height }, () =>
        random() < density ? 1 : 0,
      );
      const pieces = pixelOutline(mask, width, height);
      expect(painted(pieces, width, height)).toEqual(mask);
      // The area the shapes enclose is the pixels', holes counted out.
      expect(area(polygons(pieces))).toBe(mask.reduce((sum, v) => sum + v, 0));
    }
  });

  it("comes in pieces that only make sense together", () => {
    // A checkerboard: a square per pixel, far more than one piece holds.
    const size = 200;
    const mask = Uint8Array.from({ length: size * size }, (_, p) =>
      ((p % size) + Math.floor(p / size)) % 2 ? 0 : 1,
    );
    const pieces = pixelOutline(mask, size, size);
    expect(pieces.length).toBeGreaterThan(1);
    expect(polygons(pieces)).toHaveLength((size * size) / 2);
  });
});

describe("the outline of a field", () => {
  it("draws a round dot as a circle", () => {
    const pieces = fieldOutline(
      (x, y) => 5.5 ** 2 - ((x - 12.25) ** 2 + (y - 9.5) ** 2),
      32,
      24,
      0.5,
    );
    // From the dot's left, two half turns clockwise.
    expect(pieces.join("")).toBe(
      "M6.75 9.5a5.5 5.5 0 1 1 11 0a5.5 5.5 0 1 1 -11 0z",
    );
  });

  it("draws a round hole as a circle wound the other way", () => {
    const pieces = fieldOutline(
      (x, y) => (x - 16) ** 2 + (y - 12) ** 2 - 4 ** 2,
      32,
      24,
      0.5,
    );
    expect(pieces.join("")).toBe(
      "M0 0l32 0 0 24-32 0zm12 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z",
    );
    const shapes = polygons(pieces);
    expect(area(shapes)).toBeCloseTo(32 * 24 - Math.PI * 16, 0);
    expect(inside(shapes, 16, 12)).toBe(false);
    expect(inside(shapes, 2, 2)).toBe(true);
  });

  it("closes shapes along the image's edge, with only the corners a line needs", () => {
    // Ink left of a slanted line.
    const pieces = fieldOutline((x, y) => 10.3 + y / 4 - x, 40, 20, 1);
    expect(pieces.join("")).toBe("M0 0l10.3 0 5 20-15.3 0z");
    expect(fieldOutline(() => -1, 40, 20, 1)).toEqual([]);
  });

  it("follows a curve to within a fiftieth of a pixel", () => {
    // An ellipse: no circle, so a polygon on the curve itself.
    const pieces = fieldOutline(
      (x, y) => 1 - ((x - 20) / 12) ** 2 - ((y - 15) / 7) ** 2,
      40,
      30,
      0.5,
    );
    const [shape] = polygons(pieces);
    expect(pieces.join("")).not.toContain("a");
    for (const [x, y] of shape) {
      const off = Math.hypot((x - 20) / 12, (y - 15) / 7) - 1;
      // In pixels, at least 7 of them per unit.
      expect(Math.abs(off) * 7).toBeLessThan(0.03);
    }
    expect(area([shape])).toBeCloseTo(Math.PI * 12 * 7, 0);
    // Far fewer points than the grid crossed.
    expect(shape.length).toBeLessThan(80);
  });

  it("joins two corners of a cell only through ink", () => {
    // Two dots on opposite corners of the middle cell, then a bridge
    // between them.
    const dots =
      (bridge: number) =>
      (x: number, y: number): number =>
        Math.max(
          0.6 - Math.hypot(x - 1, y - 1),
          0.6 - Math.hypot(x - 2, y - 2),
          bridge - Math.hypot(x - 1.5, y - 1.5),
        );
    expect(polygons(fieldOutline(dots(0), 4, 4, 1))).toHaveLength(2);
    expect(polygons(fieldOutline(dots(0.4), 4, 4, 1))).toHaveLength(1);
  });
});

/** A soft ramp with a round highlight: tones for a screen to draw. */
function ramp(width: number, height: number, cut = false): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const glow = Math.max(
        0,
        1 - Math.hypot(x - width / 2, y - height / 2) / 30,
      );
      const tone = Math.min(255, (x * 200) / width + 110 * glow);
      pixels.data[i] = tone;
      pixels.data[i + 1] = Math.min(255, tone * 0.8 + y);
      pixels.data[i + 2] = 255 - tone;
      pixels.data[i + 3] = cut && x + y < 24 ? 0 : 255;
    }
  }
  return pixels;
}

const settings = (patch: Partial<EditorSettings> = {}): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  ...patch,
});
const screen = (patch: Partial<EditorSettings["screen"]>) => ({
  ...DEFAULT_SETTINGS.screen,
  ...patch,
});
const cmyk = { ...DEFAULT_SETTINGS.color, mode: "cmyk" as const };
const rgb = { ...DEFAULT_SETTINGS.color, mode: "rgb" as const };
const inkOnPaper = {
  background: "#f4efe4",
  tones: {
    ...DEFAULT_SETTINGS.tones,
    highlights: { color: "#1a1a1a", range: 255 },
  },
};

function vectors(source: Pixels, look: EditorSettings) {
  const { separation, pixels } = renderSeparation(source, look);
  return { separation, shapes: inkShapes(pixels, look, separation) };
}

describe("a look as vectors", () => {
  it("draws smooth dots for the screens the catalog lists, one ink at a time", () => {
    for (const { slug, category } of ALGORITHMS) {
      // The dialog asks the catalog, the engine its methods.
      expect(getMethod(slug).kind === "screen").toBe(category === "screen");
    }
    const halftone = settings({ algorithm: "halftone" });
    expect(vectorDots(halftone, true)).toBe(true);
    expect(vectorDots({ ...halftone, color: cmyk }, true)).toBe(true);
    expect(vectorDots({ ...halftone, color: rgb }, true)).toBe(true);
    expect(vectorDots({ ...halftone, color: rgb }, false)).toBe(false);
    expect(vectorDots({ ...halftone, colorCount: 2 }, true)).toBe(false);
    expect(
      vectorDots(
        { ...halftone, color: { ...halftone.color, mode: "palette" } },
        true,
      ),
    ).toBe(false);
    expect(vectorDots(settings(), false)).toBe(false);
  });

  it("is the render itself, pixel by pixel, for a dither", () => {
    const source = ramp(40, 32, true);
    for (const look of [
      settings(),
      settings({ colorCount: 3 }),
      settings({ color: { ...DEFAULT_SETTINGS.color, mode: "palette" } }),
      settings({ algorithm: "bayer-4-4", color: cmyk }),
      settings({ algorithm: "bayer-4-4", color: rgb }),
      settings({ algorithm: "halftone", colorCount: 2 }),
    ]) {
      const { separation, shapes } = vectors(source, look);
      expect(shapes.smooth).toBe(false);
      separation.inks.forEach((ink, n) => {
        expect(painted(shapes.inks[n], 40, 32)).toEqual(ink.mask);
      });
      // What isn't transparent, for the paper to stop there.
      expect(painted(shapes.opaque!, 40, 32)).toEqual(
        separation.cutout!.map((cut) => (cut ? 0 : 1)),
      );
    }
    expect(vectors(ramp(40, 32), settings()).shapes.opaque).toBeNull();
  });

  /**
   * Checks a screen's look drawn as outlines against its render: the same
   * share of the sheet as the pixels, and mostly the same pixels (outlines
   * cross them where the dither had to choose).
   */
  function expectDotsOfTheRender(look: EditorSettings) {
    const { separation, shapes } = vectors(ramp(96, 72), look);
    expect(shapes.smooth).toBe(true);
    expect(shapes.inks).toHaveLength(separation.inks.length);
    separation.inks.forEach((ink, n) => {
      const drawn = area(polygons(shapes.inks[n])) / (96 * 72);
      const dithered = ink.mask.reduce((sum, v) => sum + v, 0) / (96 * 72);
      expect(Math.abs(drawn - dithered)).toBeLessThan(0.02);
      const mask = painted(shapes.inks[n], 96, 72);
      let same = 0;
      for (let p = 0; p < mask.length; p++) same += +(mask[p] === ink.mask[p]);
      expect(same / mask.length).toBeGreaterThan(0.9);
    });
  }

  it.each([
    [
      "light dots",
      settings({ algorithm: "halftone", screen: screen({ size: 12 }) }),
    ],
    [
      "diamonds of ink",
      settings({
        algorithm: "halftone",
        screen: screen({ size: 9, angle: 15, shape: "diamond" }),
        ...inkOnPaper,
      }),
    ],
    [
      "bent and waved lines, in linear light",
      settings({
        algorithm: "line-screen",
        screen: screen({ size: 10, angle: 30, displace: 1, wave: 0.5 }),
        ...inkOnPaper,
        threshold: 150,
        linear: true,
      }),
    ],
    ["CMYK", settings({ algorithm: "halftone", color: cmyk })],
    [
      "ellipses",
      settings({
        algorithm: "halftone",
        screen: screen({ size: 14, angle: 30, shape: "ellipse" }),
      }),
    ],
    [
      "crosses of ink",
      settings({
        algorithm: "halftone",
        screen: screen({ size: 14, angle: 0, shape: "cross" }),
        ...inkOnPaper,
      }),
    ],
    [
      "a cross-hatch",
      settings({
        algorithm: "cross-hatch",
        screen: screen({ size: 12, angle: 20 }),
        ...inkOnPaper,
      }),
    ],
    [
      "a cross-hatch in CMYK",
      settings({ algorithm: "cross-hatch", color: cmyk }),
    ],
    ["RGB", settings({ algorithm: "halftone", color: rgb })],
    [
      "RGB lines, in linear light",
      settings({
        algorithm: "line-screen",
        screen: screen({ size: 10, angle: 60 }),
        color: rgb,
        linear: true,
      }),
    ],
  ])(
    "draws a screen's dots with the tone the dither gives them: %s",
    (_, look) => {
      expectDotsOfTheRender(look);
    },
  );

  it("draws round dots as circles", () => {
    // A flat gray: every dot whole and round, but the ones the edge cuts.
    const flat = createPixels(80, 80);
    flat.data.fill(255);
    for (let i = 0; i < flat.data.length; i += 4) {
      flat.data[i] = flat.data[i + 1] = flat.data[i + 2] = 64;
    }
    const { shapes } = vectors(
      flat,
      settings({
        algorithm: "halftone",
        screen: screen({ size: 16, angle: 0 }),
      }),
    );
    const data = shapes.inks[0].join("");
    expect(data.match(/a/g)).toHaveLength(2 * 25);
    expect(data).not.toContain("l");
    // A quarter of each cell is lit: r = 16 × √(1 / 4π).
    const radius = Number(data.match(/a([\d.]+) /)![1]);
    expect(radius).toBeCloseTo(16 * Math.sqrt(0.25 / Math.PI), 1);
  });

  it("stops where the image is transparent", () => {
    const { shapes } = vectors(
      ramp(96, 72, true),
      settings({ algorithm: "halftone", ...inkOnPaper }),
    );
    expect(shapes.smooth).toBe(true);
    expect(painted(shapes.opaque!, 96, 72)[0]).toBe(0);
    expect(painted(shapes.opaque!, 96, 72)[72 * 96 - 1]).toBe(1);
  });
});

/** A document without its path data: what a failed check can print. */
const skeleton = (pieces: string[]) =>
  pieces.join("").replace(/ d="[^"]*"/g, ' d="…"');

/** The layers of a document: id, label and the rest of each group's tag. */
const layers = (document: string) =>
  [
    ...document.matchAll(
      /<g id="([^"]+)" inkscape:groupmode="layer" inkscape:label="([^"]+)"([^>]*)>/g,
    ),
  ].map(([, id, label, rest]) => [id, label, rest.trim()]);

describe("an SVG document", () => {
  const source = ramp(96, 72);

  it("has the paper and a layer per ink, named by its color", () => {
    const look = settings({ algorithm: "halftone", color: cmyk });
    const { separation, shapes } = vectors(source, look);
    const svg = skeleton(separationSvg(separation, shapes));
    const blend = 'style="mix-blend-mode:multiply"';
    // Process inks overprint: they multiply, inside the document only.
    expect(svg).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="96" height="72" viewBox="0 0 96 72" style="isolation:isolate">',
        '<g id="paper-ffffff" inkscape:groupmode="layer" inkscape:label="Paper #ffffff" fill="#ffffff"><rect width="96" height="72"/></g>',
        `<g id="ink-1-cyan-00aeef" inkscape:groupmode="layer" inkscape:label="Cyan #00aeef" fill="#00aeef" ${blend}><path fill-rule="evenodd" d="…"/></g>`,
        `<g id="ink-2-magenta-ec008c" inkscape:groupmode="layer" inkscape:label="Magenta #ec008c" fill="#ec008c" ${blend}><path fill-rule="evenodd" d="…"/></g>`,
        `<g id="ink-3-yellow-fff200" inkscape:groupmode="layer" inkscape:label="Yellow #fff200" fill="#fff200" ${blend}><path fill-rule="evenodd" d="…"/></g>`,
        `<g id="ink-4-black-231f20" inkscape:groupmode="layer" inkscape:label="Black #231f20" fill="#231f20" ${blend}><path fill-rule="evenodd" d="…"/></g>`,
        "</svg>",
        "",
      ].join("\n"),
    );
    // Every number in it is one.
    expect(
      /NaN|undefined|Infinity/.test(separationSvg(separation, shapes).join("")),
    ).toBe(false);
  });

  it("adds RGB's lights up on black, as a screen does", () => {
    const look = settings({ algorithm: "halftone", color: rgb });
    const { separation, shapes } = vectors(source, look);
    const blend = 'style="mix-blend-mode:screen"';
    expect(layers(separationSvg(separation, shapes).join(""))).toEqual([
      ["paper-000000", "Paper #000000", 'fill="#000000"'],
      ["ink-1-red-ff0000", "Red #ff0000", `fill="#ff0000" ${blend}`],
      ["ink-2-green-00ff00", "Green #00ff00", `fill="#00ff00" ${blend}`],
      ["ink-3-blue-0000ff", "Blue #0000ff", `fill="#0000ff" ${blend}`],
    ]);
  });

  it("opens at the printed size, in its unit", () => {
    const look = settings({ algorithm: "halftone" });
    const { separation, shapes } = vectors(source, look);
    const sized = (print: { width: number; unit: "mm" | "cm" | "in" }) =>
      skeleton(separationSvg(separation, shapes, { print })).match(
        /width="[^>]*viewBox="[^"]*"/,
      )![0];
    expect(sized({ width: 200, unit: "mm" })).toBe(
      'width="200mm" height="150mm" viewBox="0 0 96 72"',
    );
    expect(sized({ width: 8, unit: "in" })).toBe(
      'width="8in" height="6in" viewBox="0 0 96 72"',
    );
  });

  it("keeps pixels crisp and inks that never overlap unblended", () => {
    const look = settings({
      color: { ...DEFAULT_SETTINGS.color, mode: "palette", palette: "gameboy" },
    });
    const { separation, shapes } = vectors(source, look);
    const svg = skeleton(separationSvg(separation, shapes));
    expect(svg.match(/<svg [^>]*>/)![0]).toContain(
      'viewBox="0 0 96 72" shape-rendering="crispEdges">',
    );
    // The lightest color is the paper; the others, the ones the image
    // uses, are inks in the palette's order.
    expect(layers(svg)).toEqual([
      ["paper-9bbc0f", "Paper #9bbc0f", 'fill="#9bbc0f"'],
      ...separation.inks.map(({ color }, n) => [
        `ink-${n + 1}-${color.slice(1)}`,
        color,
        `fill="${color}"`,
      ]),
    ]);
    expect(separation.inks.length).toBeGreaterThan(1);
  });

  it("leaves the paper out of a transparent background and cuts it around transparent pixels", () => {
    const sheet = vectors(source, settings({ background: null }));
    expect(
      layers(skeleton(separationSvg(sheet.separation, sheet.shapes))),
    ).toEqual([["ink-1-ink-ffffff", "Ink #ffffff", 'fill="#ffffff"']]);

    const cut = vectors(
      ramp(96, 72, true),
      settings({ algorithm: "halftone" }),
    );
    const svg = skeleton(separationSvg(cut.separation, cut.shapes));
    expect(svg.split("\n").slice(2, 5)).toEqual([
      '<clipPath id="image"><path d="…"/></clipPath>',
      '<g id="paper-000000" inkscape:groupmode="layer" inkscape:label="Paper #000000" fill="#000000"><path d="…"/></g>',
      '<g id="ink-1-ink-ffffff" inkscape:groupmode="layer" inkscape:label="Ink #ffffff" fill="#ffffff" clip-path="url(#image)"><path fill-rule="evenodd" d="…"/></g>',
    ]);
  });

  it("draws one plate alone, in black or in its ink", () => {
    const look = settings({ algorithm: "halftone", color: cmyk });
    const { separation, shapes } = vectors(source, look);
    expect(layers(skeleton(plateSvg(separation, shapes, 1, "black")))).toEqual([
      ["ink-2-magenta-ec008c", "Magenta #ec008c", 'fill="#000000"'],
    ]);
    expect(layers(skeleton(plateSvg(separation, shapes, 1, "ink")))).toEqual([
      ["ink-2-magenta-ec008c", "Magenta #ec008c", 'fill="#ec008c"'],
    ]);
  });
});

describe("vector exports from the render engine", () => {
  async function engine(look: EditorSettings) {
    const responses: WorkerResponse[] = [];
    const handle = createRenderCore((response) => responses.push(response), {
      bitmaps: false,
    });
    await handle({ type: "source", source: 1, frames: [ramp(96, 72)] });
    const exported = async () => {
      const done = responses.find((r) => r.id === 7)!;
      if (done.type !== "exported") throw new Error(JSON.stringify(done));
      return done.blob;
    };
    return { handle, exported, look };
  }

  it("saves an SVG", async () => {
    const { handle, exported, look } = await engine(
      settings({ algorithm: "halftone" }),
    );
    await handle({
      type: "export-svg",
      id: 7,
      settings: look,
      frame: 0,
      options: { print: { width: 10, unit: "cm" } },
    });
    const blob = await exported();
    expect(blob.type).toBe("image/svg+xml");
    const svg = skeleton([await blob.text()]);
    expect(svg.match(/width="[^>]*viewBox="[^"]*"/)![0]).toBe(
      'width="10cm" height="7.5cm" viewBox="0 0 96 72"',
    );
    expect(layers(svg).map(([id]) => id)).toEqual([
      "paper-000000",
      "ink-1-ink-ffffff",
    ]);
  });

  it("saves plates as SVGs, without needing the browser to compress", async () => {
    const { handle, exported, look } = await engine(
      settings({ algorithm: "halftone", color: cmyk }),
    );
    const compression = globalThis.CompressionStream;
    // @ts-expect-error A browser without CompressionStream.
    delete globalThis.CompressionStream;
    try {
      await handle({
        type: "export-plates",
        id: 7,
        settings: look,
        frame: 0,
        factor: 1,
        options: {
          name: "pic",
          files: "svg",
          colors: "black",
          paperless: false,
          print: { width: 200, unit: "mm" },
        },
      });
    } finally {
      globalThis.CompressionStream = compression;
    }
    const zip = Buffer.from(await (await exported()).arrayBuffer());
    const end = zip.length - 22;
    let at = zip.readUInt32LE(end + 16);
    const names: string[] = [];
    let plate = "";
    for (let n = 0; n < zip.readUInt16LE(end + 10); n++) {
      const size = zip.readUInt32LE(at + 24);
      const length = zip.readUInt16LE(at + 28);
      const local = zip.readUInt32LE(at + 42);
      names.push(zip.toString("utf8", at + 46, at + 46 + length));
      if (n === 4) {
        plate = zip.toString(
          "utf8",
          local + 30 + length,
          local + 30 + length + size,
        );
      }
      at += 46 + length;
    }
    expect(names).toEqual([
      "pic-composite.svg",
      "pic-1-cyan-00aeef.svg",
      "pic-2-magenta-ec008c.svg",
      "pic-3-yellow-fff200.svg",
      "pic-4-black-231f20.svg",
    ]);
    const svg = skeleton([plate]);
    expect(svg.match(/width="[^>]*viewBox="[^"]*"/)![0]).toBe(
      'width="200mm" height="150mm" viewBox="0 0 96 72"',
    );
    expect(layers(svg)).toEqual([
      ["ink-4-black-231f20", "Black #231f20", 'fill="#000000"'],
    ]);
  });
});
