import { describe, expect, it } from "vitest";
import { platesZip } from "@/lib/editor/export-plates";
import { platesPrefix } from "@/lib/editor/file-name";
import type { Pixels } from "@/lib/editor/pixels";
import {
  defaultPrintFactor,
  MIN_DOT_MM,
  MIN_PRINT_DPI,
  pixelMm,
  printFactors,
} from "@/lib/editor/print";
import { renderSeparation } from "@/lib/editor/separation";
import {
  MISREGISTER_LIMITS,
  SCREEN_LIMITS,
  SCREEN_SHAPES,
} from "@/lib/editor/settings";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import {
  DOTS_FIGURE,
  figureLink,
  figureSettings,
  HOME_FIGURES,
  KNOCKOUT_FIGURE,
  MISREGISTER_FIGURE,
  PLATES_FIGURE,
  PLATES_SHEET,
  POSTER_FIGURE,
  POSTER_PRINT,
  posterPlates,
  SHAPES_FIGURE,
  TILE_FIGURE,
} from "@/lib/home-figures";
import { getWork, isAnimated, workSettings } from "@/lib/works";

/** The names in a stored ZIP, in its directory's order. */
function zipNames(zip: Buffer) {
  const end = zip.length - 22;
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  const names: string[] = [];
  for (let n = 0; n < count; n++) {
    const nameLength = zip.readUInt16LE(at + 28);
    names.push(zip.toString("utf8", at + 46, at + 46 + nameLength));
    at += 46 + nameLength;
  }
  return names;
}

function picture(width: number, height: number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const tone = (i * 37) % 256;
    data.set([tone, 255 - tone, (tone * 3) % 256, 255], i * 4);
  }
  return { data, width, height };
}

describe("the landing's print figures", () => {
  it.each(HOME_FIGURES.map((figure) => [figure.src, figure] as const))(
    "cuts %s from a still work of the gallery",
    (_, figure) => {
      const work = getWork(figure.work);
      expect(work, figure.work).toBeDefined();
      expect(isAnimated(work!)).toBe(false);

      const { left, top, width, height } = figure.region;
      for (const value of [left, top, width, height]) {
        expect(Number.isInteger(value)).toBe(true);
      }
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(work!.original.width);
      expect(top + height).toBeLessThanOrEqual(work!.original.height);

      // The region scaled down to the figure, never up, in its own shape.
      expect(figure.width).toBeLessThanOrEqual(width);
      expect(Math.round((height * figure.width) / width)).toBe(figure.height);
      expect(Number.isInteger(figure.enlarge ?? 1)).toBe(true);
    },
  );

  it.each(HOME_FIGURES.map((figure) => [figure.src, figure] as const))(
    "links %s to the editor with the settings it was made with",
    (_, figure) => {
      const settings = figureSettings(figure);
      expect(settings.scale).toBe(figure.width / figure.region.width);

      const link = new URL(figureLink(figure), "https://example.test");
      expect(link.pathname).toBe("/editor");
      expect(link.searchParams.get("work")).toBe(figure.work);
      // Nothing in the recipe is out of the editor's range: the link reads
      // back as the same look.
      const shared = decodeSettings(link.searchParams.get(SHARE_PARAM)!);
      expect(shared?.settings).toEqual(settings);
    },
  );

  it("prints the poster no finer than film or mesh can hold", () => {
    expect(pixelMm(POSTER_FIGURE.width, POSTER_PRINT)).toBeGreaterThanOrEqual(
      MIN_DOT_MM,
    );
    const factors = printFactors(POSTER_FIGURE, POSTER_PRINT);
    const suggested = factors.find(
      ({ factor }) => factor === defaultPrintFactor(factors),
    );
    expect(suggested?.dpi).toBeGreaterThanOrEqual(MIN_PRINT_DPI);
    // The ruler above it counts millimeters.
    expect(POSTER_PRINT.unit).toBe("mm");
  });

  it("names the poster's plates as the export does", async () => {
    const named = posterPlates();
    expect(named.zip).toBe("the-great-wave-halftone-cmyk-plates.zip");
    expect(named.composite).toBe("the-great-wave-halftone-cmyk-composite.png");
    expect(named.plates.map((plate) => plate.name)).toEqual([
      "Cyan",
      "Magenta",
      "Yellow",
      "Black",
    ]);

    const settings = workSettings(getWork(POSTER_FIGURE.work)!);
    const { separation, pixels } = renderSeparation(picture(32, 24), settings);
    const zip = await platesZip(
      separation,
      1,
      {
        name: platesPrefix(named.zip),
        files: "png",
        colors: "black",
        paperless: false,
      },
      pixels,
      settings,
    );
    expect(zipNames(Buffer.from(await zip.arrayBuffer()))).toEqual([
      named.composite,
      ...named.plates.map((plate) => plate.file),
    ]);
  });

  it("shows the four plates of a CMYK halftone", () => {
    const { algorithm, color } = figureSettings(PLATES_FIGURE);
    expect(algorithm).toBe("halftone");
    expect(color.mode).toBe("cmyk");
    expect(PLATES_SHEET.columns * PLATES_SHEET.rows).toBe(
      posterPlates().plates.length,
    );
  });

  it("draws the vector detail from a look the SVG export outlines", () => {
    // Smooth outlines need a halftone screen in CMYK, RGB or one dot color.
    const { algorithm, color } = figureSettings(DOTS_FIGURE);
    expect(algorithm).toBe("halftone");
    expect(color.mode).toBe("cmyk");
    expect(DOTS_FIGURE.width).toBe(DOTS_FIGURE.region.width);
  });

  it("knocks a color out, puts inks out of register and mirrors a tile", () => {
    expect(figureSettings(KNOCKOUT_FIGURE).knockout.enabled).toBe(true);

    const misregistered = figureSettings(MISREGISTER_FIGURE);
    expect(misregistered.color.mode).toBe("palette");
    expect(misregistered.misregister).toBeGreaterThan(0);
    expect(misregistered.misregister).toBeLessThanOrEqual(
      MISREGISTER_LIMITS.max,
    );

    expect(figureSettings(TILE_FIGURE).tile).toBe("mirror");
    expect(TILE_FIGURE.width).toBe(TILE_FIGURE.height);
  });

  it("shows every dot shape the halftone has", () => {
    expect(SHAPES_FIGURE.shapes.map((shape) => shape.id).sort()).toEqual(
      [...SCREEN_SHAPES].sort(),
    );
    expect(SHAPES_FIGURE.width % SHAPES_FIGURE.shapes.length).toBe(0);
    expect(SHAPES_FIGURE.screen.size).toBeGreaterThanOrEqual(
      SCREEN_LIMITS.size.min,
    );
    expect(SHAPES_FIGURE.screen.size).toBeLessThanOrEqual(
      SCREEN_LIMITS.size.max,
    );
  });
});
