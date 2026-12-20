import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { INKS } from "../cmyk";
import { renderPixels } from "../pipeline";
import { renderSeparation } from "../separation";
import { createPixels, type Pixels } from "../pixels";
import {
  composeInks,
  inkCoverage,
  inkFileId,
  inkList,
  paperIndex,
  type Separation,
} from "../plates";
import { createRenderCore, type WorkerResponse } from "../render-core";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";
import { zipBytes } from "../zip";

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

const LOOKS: [string, EditorSettings][] = [
  ["1-bit, light dots", settings()],
  [
    "1-bit, ink on paper",
    settings({
      background: "#f4efe4",
      tones: {
        ...DEFAULT_SETTINGS.tones,
        highlights: { color: "#1a1a1a", range: 255 },
      },
    }),
  ],
  ["1-bit, three dot colors", settings({ colorCount: 3 })],
  [
    "1-bit, three inks on a clear sheet",
    settings({
      colorCount: 3,
      background: null,
      tones: {
        highlights: { color: "#0b3954", range: 255 },
        midtones: { color: "#bb4430", range: 170 },
        shadows: { color: "#231f20", range: 85 },
      },
    }),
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

describe("separations", () => {
  it.each(LOOKS)("in register, %s is the render", (_, look) => {
    const source = picture();
    const { separation, palette } = renderSeparation(source, look);
    const rendered = renderPixels(source, look, { dither: true });
    expect(palette).toEqual(rendered.palette);
    expect(seen(composeInks(separation))).toEqual(seen(rendered.pixels));
  });

  it("gives CMYK its four process inks on white paper", () => {
    const { separation } = renderSeparation(
      picture(),
      settings({ color: color({ mode: "cmyk" }) }),
    );
    expect(separation.paper).toBe("#ffffff");
    expect(separation.blend).toBe("multiply");
    expect(separation.inks.map((ink) => ink.id)).toEqual(
      INKS.map((ink) => ink.id),
    );
  });

  it("leaves a palette's lightest color to the paper", () => {
    const look = settings({
      color: color({ mode: "palette", palette: "gameboy" }),
    });
    const { separation, palette } = renderSeparation(picture(), look);
    expect(separation.paper).toBe(palette![paperIndex(palette!)]);
    expect(separation.inks).toHaveLength(palette!.length - 1);
    // Every pixel is paper or exactly one ink.
    const { width, height, inks, cutout } = separation;
    for (let p = 0; p < width * height; p++) {
      const count = inks.reduce((sum, ink) => sum + ink.mask[p], 0);
      expect(count).toBeLessThanOrEqual(cutout?.[p] ? 0 : 1);
    }
  });

  it("prints every color of a palette when there is no paper color", () => {
    const look = settings({
      color: color({ mode: "palette", palette: "gameboy" }),
    });
    const source = picture(48, 40, false);
    const { separation, palette } = renderSeparation(source, look, {
      paperless: true,
    });
    expect(separation.paper).toBeNull();
    expect(separation.inks).toHaveLength(palette!.length);
    expect(
      separation.inks.reduce((sum, ink) => sum + inkCoverage(ink), 0),
    ).toBeCloseTo(1, 10);
    // Still the render: each pixel has its ink.
    expect(composeInks(separation).data).toEqual(
      renderPixels(source, look, { dither: true }).pixels.data,
    );
  });

  it("prints no ink on transparent pixels", () => {
    for (const [, look] of LOOKS) {
      const { separation } = renderSeparation(picture(), look);
      expect(separation.cutout).not.toBeNull();
      for (const ink of separation.inks) {
        for (let y = 0; y < 6; y++) {
          for (let x = 0; x < 6; x++) {
            expect(ink.mask[y * separation.width + x]).toBe(0);
          }
        }
      }
    }
  });

  it("names the inks of each mode", () => {
    expect(inkList(settings(), null).inks).toEqual([
      { id: "ink", name: "Ink", color: "#ffffff" },
    ]);
    expect(
      inkList(settings({ colorCount: 2 }), null).inks.map((ink) => ink.name),
    ).toEqual(["Highlights", "Midtones"]);
    const palette = inkList(settings({ color: color({ mode: "palette" }) }), [
      "#000000",
      "#FF004D",
      "#fff1e8",
      "#ff004d",
    ]);
    expect(palette.paper).toBe("#fff1e8");
    expect(palette.inks).toEqual([
      { id: "000000", name: "#000000", color: "#000000" },
      { id: "ff004d", name: "#ff004d", color: "#ff004d" },
    ]);
    expect(inkFileId(palette.inks[1])).toBe("ff004d");
    expect(inkFileId({ id: "cyan", name: "Cyan", color: "#00AEEF" })).toBe(
      "cyan-00aeef",
    );
  });
});

/** Two inks, each a column, on a sheet 4 pixels wide. */
function twoColumns(blend: Separation["blend"], paper: string | null) {
  const column = (x: number) => {
    const mask = new Uint8Array(8);
    mask[x] = mask[4 + x] = 1;
    return mask;
  };
  return {
    width: 4,
    height: 2,
    paper,
    blend,
    cutout: null,
    inks: [
      { id: "a", name: "A", color: "#00aeef", mask: column(1) },
      { id: "b", name: "B", color: "#fff200", mask: column(2) },
    ],
  } satisfies Separation;
}

const row = (pixels: Pixels) =>
  Array.from({ length: pixels.width }, (_, x) => [
    ...pixels.data.subarray(x * 4, x * 4 + 4),
  ]);

describe("printing a separation", () => {
  it("multiplies transparent inks where a moved plate overlaps another", () => {
    const moved = composeInks(twoColumns("multiply", "#ffffff"), [
      { x: 1, y: 0 },
    ]);
    expect(row(moved)).toEqual([
      [255, 255, 255, 255],
      [255, 255, 255, 255],
      // Cyan over yellow: each channel the product of the two.
      [0, Math.round((174 * 242) / 255), 0, 255],
      [255, 255, 255, 255],
    ]);
  });

  it("lets the later of two opaque inks cover", () => {
    const moved = composeInks(twoColumns("opaque", "#000000"), [
      { x: 1, y: 0 },
    ]);
    expect(row(moved)[2]).toEqual([255, 242, 0, 255]);
  });

  it("adds lights", () => {
    const sheet = twoColumns("add", "#000000");
    sheet.inks[0].color = "#ff0000";
    sheet.inks[1].color = "#00ff00";
    expect(row(composeInks(sheet, [{ x: 1, y: 0 }]))[2]).toEqual([
      255, 255, 0, 255,
    ]);
  });

  it("leaves the sheet clear where nothing prints and there is no paper", () => {
    const sheet = composeInks(twoColumns("multiply", null));
    expect(row(sheet).map((pixel) => pixel[3])).toEqual([0, 255, 255, 0]);
  });

  it("drops what a moved plate pushes past the edge, or wraps it", () => {
    const sheet = twoColumns("multiply", "#ffffff");
    const far = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
    ];
    expect(row(composeInks(sheet, far)).map((pixel) => pixel[2])).toEqual([
      255, 239, 255, 255,
    ]);
    // Wrapped, the yellow column comes back in at the left.
    expect(row(composeInks(sheet, far, true))[0]).toEqual([255, 242, 0, 255]);
  });
});

describe("zip", () => {
  it("stores files a reader finds again", () => {
    const text = (value: string) => new TextEncoder().encode(value);
    const zip = Buffer.from(
      zipBytes(
        [
          { name: "a.txt", data: text("hello") },
          { name: "pasta/é.txt", data: text("olá") },
        ],
        new Date(2026, 11, 20, 12, 30, 10),
      ),
    );
    // End of central directory: two entries.
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06054b50);
    expect(zip.readUInt16LE(end + 10)).toBe(2);
    let at = zip.readUInt32LE(end + 16);
    const names: string[] = [];
    for (let n = 0; n < 2; n++) {
      expect(zip.readUInt32LE(at)).toBe(0x02014b50);
      const size = zip.readUInt32LE(at + 24);
      const nameLength = zip.readUInt16LE(at + 28);
      const local = zip.readUInt32LE(at + 42);
      const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
      names.push(name);
      // The local header points at the same bytes.
      expect(zip.readUInt32LE(local)).toBe(0x04034b50);
      expect(zip.readUInt16LE(local + 8)).toBe(0);
      const data = zip.subarray(
        local + 30 + nameLength,
        local + 30 + nameLength + size,
      );
      expect(data.toString("utf8")).toBe(n === 0 ? "hello" : "olá");
      at += 46 + nameLength;
    }
    expect(names).toEqual(["a.txt", "pasta/é.txt"]);
    // 2026-12-20 12:30:10.
    const local = 0;
    expect(zip.readUInt16LE(local + 12)).toBe((46 << 9) | (12 << 5) | 20);
    expect(zip.readUInt16LE(local + 10)).toBe((12 << 11) | (30 << 5) | 5);
  });
});

/** Entries of a stored ZIP: name → bytes. */
function unzip(zip: Buffer) {
  const end = zip.length - 22;
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  const files = new Map<string, Buffer>();
  for (let n = 0; n < count; n++) {
    const size = zip.readUInt32LE(at + 24);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    const start = local + 30 + nameLength;
    files.set(name, zip.subarray(start, start + size));
    at += 46 + nameLength;
  }
  return files;
}

/** A PNG's header, density and first palette entries. */
function describePng(png: Buffer) {
  const chunks = new Map<string, Buffer>();
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    chunks.set(
      png.toString("ascii", at + 4, at + 8),
      png.subarray(at + 8, at + 8 + length),
    );
    at += 12 + length;
  }
  const header = chunks.get("IHDR")!;
  return {
    width: header.readUInt32BE(0),
    height: header.readUInt32BE(4),
    depth: header[8],
    colorType: header[9],
    palette: [...(chunks.get("PLTE") ?? [])],
    transparency: [...(chunks.get("tRNS") ?? [])],
    perMeter: chunks.get("pHYs")?.readUInt32BE(0),
    unit: chunks.get("pHYs")?.[8],
    rows: inflateSync(chunks.get("IDAT")!),
  };
}

describe("plates export", () => {
  async function plates(
    look: EditorSettings,
    options: Partial<{
      colors: "black" | "ink";
      paperless: boolean;
      pixelsPerMeter: number;
    }> = {},
    factor = 2,
  ) {
    const responses: WorkerResponse[] = [];
    const handle = createRenderCore((response) => responses.push(response), {
      bitmaps: false,
    });
    await handle({ type: "source", source: 1, frames: [picture(32, 24)] });
    await handle({
      type: "export-plates",
      id: 7,
      settings: look,
      frame: 0,
      factor,
      options: {
        name: "pic",
        files: "png",
        colors: "black",
        paperless: false,
        ...options,
      },
    });
    const done = responses.find((r) => r.id === 7)!;
    if (done.type !== "exported") throw new Error(JSON.stringify(done));
    expect(done.blob.type).toBe("application/zip");
    return unzip(Buffer.from(await done.blob.arrayBuffer()));
  }

  it("writes the proof and one black plate per ink", async () => {
    const look = settings({
      algorithm: "halftone",
      color: color({ mode: "cmyk" }),
    });
    const files = await plates(look, { pixelsPerMeter: 11811 });
    expect([...files.keys()]).toEqual([
      "pic-composite.png",
      "pic-1-cyan-00aeef.png",
      "pic-2-magenta-ec008c.png",
      "pic-3-yellow-fff200.png",
      "pic-4-black-231f20.png",
    ]);
    const { separation } = renderSeparation(picture(32, 24), look);
    for (const [n, ink] of separation.inks.entries()) {
      const png = describePng([...files.values()][n + 1]);
      expect(png).toMatchObject({
        width: 64,
        height: 48,
        depth: 1,
        colorType: 3,
        // White where nothing prints, black where the ink does.
        palette: [255, 255, 255, 0, 0, 0],
        transparency: [],
        perMeter: 11811,
        unit: 1,
      });
      // Each row: a filter byte, then 64 pixels in 8 bytes; every source
      // pixel is two wide and two tall.
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 64; x++) {
          const bit = (png.rows[y * 9 + 1 + (x >> 3)] >> (7 - (x & 7))) & 1;
          expect(bit).toBe(ink.mask[(y >> 1) * 32 + (x >> 1)]);
        }
      }
    }
    expect(describePng(files.get("pic-composite.png")!).perMeter).toBe(11811);
  });

  it("writes plates in their ink's color on a clear sheet", async () => {
    const files = await plates(
      settings({ color: color({ mode: "palette", palette: "gameboy" }) }),
      { colors: "ink" },
      1,
    );
    // Three inks: the lightest green is the paper.
    expect([...files.keys()]).toEqual([
      "pic-composite.png",
      "pic-1-0f380f.png",
      "pic-2-306230.png",
      "pic-3-8bac0f.png",
    ]);
    const png = describePng(files.get("pic-1-0f380f.png")!);
    expect(png.palette).toEqual([0, 0, 0, 0x0f, 0x38, 0x0f]);
    expect(png.transparency).toEqual([0]);
    expect(png.perMeter).toBeUndefined();
  });

  it("adds the paper color's plate when asked", async () => {
    const files = await plates(
      settings({ color: color({ mode: "palette", palette: "gameboy" }) }),
      { paperless: true },
      1,
    );
    expect(files.size).toBe(5);
    expect(files.has("pic-4-9bbc0f.png")).toBe(true);
  });
});
