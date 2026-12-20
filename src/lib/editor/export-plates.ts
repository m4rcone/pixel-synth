import { hexToRgb, type Pixels } from "./pixels";
import { composeInks, inkFileId, type Separation } from "./plates";
import { encodeMaskPng, encodePng } from "./png";
import type { PrintSize } from "./print";
import type { EditorSettings } from "./settings";
import { zipBytes, type ZipEntry } from "./zip";

/** How a plates export writes each ink's file. */
export type PlatesOptions = {
  /** What every file's name starts with. */
  name: string;
  /**
   * `png`: 1-bit images, enlarged by the export's factor. `svg`: vectors
   * (see `inkShapes`), which need no factor.
   */
  files: "png" | "svg";
  /**
   * `black`: black where the ink prints, on white (a film positive, a riso
   * master). `ink`: the ink's own color on nothing, to stack as layers.
   */
  colors: "black" | "ink";
  /** In a palette, a plate for the lightest color too (see `inkList`). */
  paperless: boolean;
  /** PNG: the density the files carry. */
  pixelsPerMeter?: number;
  /** SVG: the size the files open at. */
  print?: PrintSize | null;
};

/**
 * A separation as a ZIP: the image the plates print, in register (a proof
 * to check them by), then one plate per ink, numbered in printing order and
 * named by its color. As PNGs, enlarged `factor` times; as SVGs, drawn from
 * `pixels`, the image the dither saw. Loaded by the render engine only when
 * a plates export asks for it.
 */
export async function platesZip(
  separation: Separation,
  factor: number,
  { name, files: type, colors, pixelsPerMeter, print }: PlatesOptions,
  pixels: Pixels,
  settings: EditorSettings,
): Promise<Blob> {
  const { width, height, inks } = separation;
  const files: ZipEntry[] = [];
  const digits = String(inks.length).length;
  const plate = (n: number) =>
    `${name}-${String(n + 1).padStart(digits, "0")}-${inkFileId(inks[n])}`;

  if (type === "svg") {
    const { inkShapes, plateSvg, separationSvg } = await import("./export-svg");
    const shapes = inkShapes(pixels, settings, separation);
    const text = new TextEncoder();
    const add = (file: string, pieces: string[]) =>
      files.push({ name: `${file}.svg`, data: text.encode(pieces.join("")) });
    add(`${name}-composite`, separationSvg(separation, shapes, { print }));
    inks.forEach((_, n) =>
      add(plate(n), plateSvg(separation, shapes, n, colors, { print })),
    );
  } else {
    const add = async (file: string, png: Blob) =>
      files.push({
        name: `${file}.png`,
        data: new Uint8Array(await png.arrayBuffer()),
      });
    const density = { pixelsPerMeter };
    await add(
      `${name}-composite`,
      await encodePng(composeInks(separation), factor, density),
    );
    for (const [n, ink] of inks.entries()) {
      await add(
        plate(n),
        await encodeMaskPng(
          ink.mask,
          width,
          height,
          colors === "black"
            ? { set: [0, 0, 0], clear: [255, 255, 255] }
            : { set: hexToRgb(ink.color), clear: null },
          factor,
          density,
        ),
      );
    }
  }
  return new Blob([zipBytes(files)], { type: "application/zip" });
}
