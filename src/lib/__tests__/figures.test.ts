import { describe, expect, it } from "vitest";
import { getAlgorithm } from "@/lib/algorithms";
import { vectorDots } from "@/lib/editor/export";
import { platesZip } from "@/lib/editor/export-plates";
import { platesPrefix } from "@/lib/editor/file-name";
import type { Pixels } from "@/lib/editor/pixels";
import { renderSeparation } from "@/lib/editor/separation";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import {
  EFFECT_FIGURES,
  figureHref,
  figureSettings,
  figureWork,
  GIF_FIGURE,
  OWN_FIGURES,
  PALETTE_FIGURES,
  PRINT,
  PRINT_DOTS,
  printFiles,
  type Figure,
} from "@/lib/figures";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { getWork, isAnimated } from "@/lib/works";

const FIGURES: Figure[] = [
  ...Object.values(EFFECT_FIGURES),
  ...Object.values(PALETTE_FIGURES),
  ...Object.values(OWN_FIGURES),
  PRINT,
  PRINT_DOTS,
];

/** The names in a stored ZIP, in its directory's order. */
function zipNames(zip: Buffer) {
  const end = zip.length - 22;
  let at = zip.readUInt32LE(end + 16);
  return Array.from({ length: zip.readUInt16LE(end + 10) }, () => {
    const start = at + 46;
    at = start + zip.readUInt16LE(at + 28);
    return zip.toString("utf8", start, at);
  });
}

function picture(width: number, height: number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const tone = (i * 37) % 256;
    data.set([tone, 255 - tone, (tone * 3) % 256, 255], i * 4);
  }
  return { data, width, height };
}

describe.each(FIGURES.map((figure) => [figure.src, figure] as const))(
  "%s",
  (_, figure) => {
    it("is a part of a still work's original, scaled down to its size", () => {
      const work = figureWork(figure);
      expect(isAnimated(work)).toBe(false);
      const { left, top, width, height } = figure.region;
      for (const value of [left, top, width, height]) {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
      expect(left + width).toBeLessThanOrEqual(work.original.width);
      expect(top + height).toBeLessThanOrEqual(work.original.height);
      const { scale } = figureSettings(figure);
      expect(scale).toBeLessThanOrEqual(1);
      expect(Math.round(height * scale!)).toBe(figure.height);
    });

    it("opens in the editor with the settings it was made with", () => {
      const link = new URL(figureHref(figure), "https://site.test");
      expect(link.pathname).toBe("/editor");
      expect(link.searchParams.get("work")).toBe(figure.work);
      // Nothing in the recipe is out of the editor's range: the link reads
      // back as the same look.
      const shared = decodeSettings(link.searchParams.get(SHARE_PARAM)!);
      expect(shared?.settings).toEqual(figureSettings(figure));
    });
  },
);

describe("the palettes' pictures", () => {
  it("are one for each palette of the editor, in it", () => {
    expect(Object.keys(PALETTE_FIGURES).sort()).toEqual(
      PALETTE_PRESETS.map(({ id }) => id).sort(),
    );
    for (const [id, figure] of Object.entries(PALETTE_FIGURES)) {
      const { color } = figureSettings(figure);
      expect([color.mode, color.palette]).toEqual(["palette", id]);
    }
  });
});

describe("the print", () => {
  it("names its plates as the export does", async () => {
    const files = printFiles();
    expect(files.plates.map(({ name }) => name)).toEqual([
      "Cyan",
      "Magenta",
      "Yellow",
      "Black",
    ]);
    const settings = figureSettings(PRINT);
    const { separation, pixels } = renderSeparation(picture(32, 24), settings);
    const zip = await platesZip(
      separation,
      1,
      {
        name: platesPrefix(files.zip),
        files: "png",
        colors: "black",
        paperless: false,
      },
      pixels,
      settings,
    );
    expect(zipNames(Buffer.from(await zip.arrayBuffer()))).toEqual([
      files.composite,
      ...files.plates.map(({ file }) => file),
    ]);
  });

  it("shows outlines the SVG export draws smooth, of the same dots", () => {
    const settings = figureSettings(PRINT_DOTS);
    const screen = getAlgorithm(settings.algorithm)?.category === "screen";
    expect(vectorDots(settings, screen)).toBe(true);
    // As large in the detail as in the print.
    expect(settings.scale).toBe(figureSettings(PRINT).scale);
  });
});

describe("the two GIFs", () => {
  it("are one animation, at its own size", () => {
    const work = getWork(GIF_FIGURE.work)!;
    expect(isAnimated(work)).toBe(true);
    const { width, height } = work.original;
    expect(GIF_FIGURE).toMatchObject({ width, height });
  });
});
