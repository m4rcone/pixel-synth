import { hexToRgb } from "./pixels";
import { composeInks, inkFileId, type Separation } from "./plates";
import { encodeMaskPng, encodePng } from "./png";
import { zipBytes, type ZipEntry } from "./zip";

/** How a plates export writes each ink's file. */
export type PlatesOptions = {
  /** What every file's name starts with. */
  name: string;
  /**
   * `black`: black where the ink prints, on white (a film positive, a riso
   * master). `ink`: the ink's own color on nothing, to stack as layers.
   */
  colors: "black" | "ink";
  /** In a palette, a plate for the lightest color too (see `inkList`). */
  paperless: boolean;
  pixelsPerMeter?: number;
};

/**
 * A separation as a ZIP of PNGs enlarged `factor` times: the image the
 * plates print, in register (a proof to check them by), then one 1-bit plate
 * per ink, numbered in printing order and named by its color. Loaded by the
 * render engine only when a plates export asks for it.
 */
export async function platesZip(
  separation: Separation,
  factor: number,
  { name, colors, pixelsPerMeter }: PlatesOptions,
): Promise<Blob> {
  const { width, height, inks } = separation;
  const files: ZipEntry[] = [];
  const add = async (suffix: string, png: Blob) =>
    files.push({
      name: `${name}-${suffix}.png`,
      data: new Uint8Array(await png.arrayBuffer()),
    });
  const density = { pixelsPerMeter };
  await add(
    "composite",
    await encodePng(composeInks(separation), factor, density),
  );
  const digits = String(inks.length).length;
  for (const [n, ink] of inks.entries()) {
    await add(
      `${String(n + 1).padStart(digits, "0")}-${inkFileId(ink)}`,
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
  return new Blob([zipBytes(files)], { type: "application/zip" });
}
