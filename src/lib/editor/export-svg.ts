import { inkAngle, inkPlanes } from "./cmyk";
import { linearLuminance } from "./color";
import { getMethod, screenSpot } from "./dither";
import { vectorDots } from "./export";
import { processInks } from "./inks";
import { fieldOutline, pixelOutline, type InkField } from "./outline";
import { luminance, type Pixels } from "./pixels";
import { inkFileId, type Ink, type Separation } from "./plates";
import type { PrintSize } from "./print";
import { sampleBilinear, screenField } from "./screen-field";
import {
  dotsAreInk,
  type EditorSettings,
  type ScreenSettings,
} from "./settings";

/**
 * A look as vectors: every ink's shapes as SVG path data, in pixel units.
 * `smooth`: the dots of a halftone screen as their own outlines (round dots
 * as circles), sharp at any size; else the outline of the pixels each ink
 * prints, which is the render itself.
 */
export type VectorShapes = {
  smooth: boolean;
  /** Path data per ink of the separation, in pieces (empty: no shape). */
  inks: string[][];
  /**
   * The outline of the pixels that aren't transparent, when some are:
   * nothing prints outside it.
   */
  opaque: string[] | null;
};

/** Samples across a screen's cell: enough for a dot to come out round. */
const SAMPLES_PER_CELL = 16;
/** Sample steps, in pixels: never coarser than the image, nor this fine. */
const MIN_STEP = 0.25;
/** Samples per ink at most, so the largest images stay a matter of seconds. */
const MAX_SAMPLES = 12e6;

/**
 * A plane with the values under transparent pixels replaced by those of the
 * opaque pixels beside them: read between pixels, the tone at the image's
 * edge is then its own, not the color stored under nothing.
 */
function spreadOpaque(
  plane: Float32Array,
  cutout: Uint8Array | null,
  width: number,
  height: number,
) {
  if (!cutout) return plane;
  const out = Float32Array.from(plane);
  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      if (!cutout[p]) continue;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width || cutout[ny * width + nx]) continue;
          sum += plane[ny * width + nx];
          count++;
        }
      }
      if (count) out[p] = sum / count;
    }
  }
  return out;
}

/**
 * The field of every ink of a screen's look (see {@link vectorDots}), from
 * the image the dither saw: positive where the dither's own rule prints,
 * with the screen's threshold and the tone read between pixels.
 */
function inkFields(
  pixels: Pixels,
  settings: EditorSettings,
  cutout: Uint8Array | null,
): InkField[] {
  const { width, height } = pixels;
  const method = getMethod(settings.algorithm);
  if (method.kind !== "screen") throw new Error("Not a screen");
  const spot = screenSpot(method, settings.screen.shape);
  const bias = settings.threshold - 128;
  // A repeating tile: the screen closes on it and the tone goes around.
  const wrap = settings.tile !== "off";
  const dots = (
    plane: Float32Array,
    screen: ScreenSettings,
    light: boolean,
  ): InkField => {
    const tone = spreadOpaque(plane, cutout, width, height);
    const level = screenField(
      screen,
      spot,
      light,
      { gray: tone, width, height },
      wrap ? { width, height } : null,
    );
    const gray = (x: number, y: number) =>
      sampleBilinear(tone, width, height, x, y, wrap);
    // The dither turns a pixel dark where its gray is under the threshold:
    // ink there, or the dot itself where dots are light.
    return light
      ? (x, y) => gray(x, y) - level(x, y) * 255 - bias
      : (x, y) => level(x, y) * 255 + bias - gray(x, y);
  };
  const process = processInks(settings.color.mode);
  if (process) {
    // Process inks are dark dots; a light's dots are the light itself.
    return inkPlanes(pixels, settings).map((plane, n) =>
      dots(
        plane,
        {
          ...settings.screen,
          angle: inkAngle(settings.screen.angle, process[n].offset),
        },
        settings.color.mode === "rgb",
      ),
    );
  }
  return [
    dots(
      settings.linear ? linearLuminance(pixels) : luminance(pixels),
      settings.screen,
      !dotsAreInk(settings),
    ),
  ];
}

/**
 * The shapes of a separation's inks. `pixels` is the image the dither saw
 * (what `renderSeparation` returns with the separation).
 */
export function inkShapes(
  pixels: Pixels,
  settings: EditorSettings,
  separation: Separation,
): VectorShapes {
  const { width, height, cutout } = separation;
  const smooth = vectorDots(
    settings,
    getMethod(settings.algorithm).kind === "screen",
  );
  let opaque: string[] | null = null;
  if (cutout) {
    const mask = new Uint8Array(cutout.length);
    for (let p = 0; p < mask.length; p++) mask[p] = cutout[p] ? 0 : 1;
    opaque = pixelOutline(mask, width, height);
  }
  if (!smooth) {
    return {
      smooth,
      inks: separation.inks.map((ink) => pixelOutline(ink.mask, width, height)),
      opaque,
    };
  }
  const step = Math.min(
    1,
    Math.max(
      MIN_STEP,
      settings.screen.size / SAMPLES_PER_CELL,
      Math.sqrt((width * height) / MAX_SAMPLES),
    ),
  );
  return {
    smooth,
    inks: inkFields(pixels, settings, cutout).map((field) =>
      fieldOutline(field, width, height, step),
    ),
    opaque,
  };
}

export type SvgOptions = {
  /** The printed size the file opens at; without one, a unit per pixel. */
  print?: PrintSize | null;
};

const attribute = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** A layer: a group design tools list by its name. */
function layer(
  id: string,
  label: string,
  attributes: string,
  content: string[],
): string[] {
  return [
    `<g id="${attribute(id)}" inkscape:groupmode="layer" inkscape:label="${attribute(label)}"${attributes}>`,
    ...content,
    "</g>\n",
  ];
}

const path = (data: string[], attributes = "") =>
  data.length ? [`<path${attributes} d="`, ...data, '"/>'] : [];

/** An ink's name as a layer shows it: "Cyan #00aeef", or just "#ff004d". */
const inkLabel = (ink: Ink) =>
  ink.name.toLowerCase() === ink.color ? ink.color : `${ink.name} ${ink.color}`;

/**
 * An SVG document around layers, in pieces: as large as the image in
 * pixels, or the printed size with the pixels as its units.
 */
function svg(
  { width, height }: { width: number; height: number },
  { print }: SvgOptions,
  attributes: string,
  content: string[],
): string[] {
  const size = print
    ? {
        width: `${print.width}${print.unit}`,
        height: `${Number(((print.width * height) / width).toFixed(4))}${print.unit}`,
      }
    : { width: `${width}`, height: `${height}` };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>\n',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${size.width}" height="${size.height}" viewBox="0 0 ${width} ${height}"${attributes}>\n`,
    ...content,
    "</svg>\n",
  ];
}

/** What every shape of a document shares. */
function frame(shapes: VectorShapes, blended: boolean) {
  return {
    // Pixels are squares edge to edge: smoothing would open seams between
    // them.
    root: `${shapes.smooth ? "" : ' shape-rendering="crispEdges"'}${blended ? ' style="isolation:isolate"' : ""}`,
    // Smooth dots are cut where the image is; pixel outlines already are.
    clip:
      shapes.smooth && shapes.opaque
        ? ['<clipPath id="image">', ...path(shapes.opaque), "</clipPath>\n"]
        : [],
    clipped: shapes.smooth && shapes.opaque ? ' clip-path="url(#image)"' : "",
  };
}

/**
 * A separation as one SVG, in pieces: the paper, then a layer per ink in
 * printing order, named by its color. Inks that overprint (CMYK) multiply
 * as they do on paper.
 */
export function separationSvg(
  separation: Separation,
  shapes: VectorShapes,
  options: SvgOptions = {},
): string[] {
  const { width, height, paper, inks, blend } = separation;
  const overprint =
    inks.length > 1 && blend === "multiply" && paper === "#ffffff"
      ? "multiply"
      : inks.length > 1 && blend === "add"
        ? "screen"
        : null;
  const { root, clip, clipped } = frame(shapes, !!overprint);
  const content = [...clip];
  if (paper) {
    content.push(
      ...layer(
        `paper-${paper.slice(1)}`,
        `Paper ${paper}`,
        ` fill="${paper}"`,
        shapes.opaque
          ? path(shapes.opaque)
          : [`<rect width="${width}" height="${height}"/>`],
      ),
    );
  }
  inks.forEach((ink, n) => {
    content.push(
      ...layer(
        `ink-${n + 1}-${inkFileId(ink)}`,
        inkLabel(ink),
        ` fill="${ink.color}"${overprint ? ` style="mix-blend-mode:${overprint}"` : ""}${clipped}`,
        path(shapes.inks[n], ' fill-rule="evenodd"'),
      ),
    );
  });
  return svg(separation, options, root, content);
}

/**
 * One ink's plate as an SVG, in pieces: its shapes alone, in black (a film
 * positive) or in the ink's color.
 */
export function plateSvg(
  separation: Separation,
  shapes: VectorShapes,
  n: number,
  colors: "black" | "ink",
  options: SvgOptions = {},
): string[] {
  const ink = separation.inks[n];
  const { root, clip, clipped } = frame(shapes, false);
  return svg(separation, options, root, [
    ...clip,
    ...layer(
      `ink-${n + 1}-${inkFileId(ink)}`,
      inkLabel(ink),
      ` fill="${colors === "black" ? "#000000" : ink.color}"${clipped}`,
      path(shapes.inks[n], ' fill-rule="evenodd"'),
    ),
  ]);
}

export const SVG_TYPE = "image/svg+xml";
