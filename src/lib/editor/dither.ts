import type { AlgorithmId } from "@/lib/algorithms";
import { asciiBits } from "./ascii";
import {
  diffuseCurve,
  diffuseDots,
  diffuseKernel,
  diffuseVariable,
  type Quantizer,
} from "./diffuse";
import { createRandom } from "./pixels";
import { warpedScreenThreshold, type ScreenSpot } from "./screen";
import {
  DEFAULT_SEED,
  DEFAULT_SETTINGS,
  type AsciiSettings,
  type DitherChoice,
  type ScanOrder,
  type ScreenSettings,
  type ScreenShape,
} from "./settings";
import {
  bayerMatrix,
  CLUSTERED_DOT_4,
  ERROR_KERNELS,
  voidAndCluster,
  type ErrorKernel,
  type ThresholdMatrix,
} from "./matrices";

type Method =
  /**
   * Error diffusion with a kernel. `variable`: Ostromoukhov's, whose
   * weights change with the gray level (the kernel holds its taps, weighted
   * as at mid-gray).
   */
  | {
      kind: "diffusion";
      kernel: ErrorKernel;
      serpentine: boolean;
      variable?: true;
    }
  /** Riemersma: error carried along a Hilbert curve. */
  | { kind: "curve" }
  /** Knuth's dot diffusion: error passed to the neighbors of later classes. */
  | { kind: "dots" }
  /**
   * A threshold matrix. `mix` (palettes only): the matrix picks one color
   * of a mix that averages to the pixel (Knoll), or one of the two colors
   * that best mix to it (Yliluoma), instead of shifting the color.
   */
  | {
      kind: "ordered";
      matrix: () => ThresholdMatrix;
      mix?: "knoll" | "yliluoma";
    }
  | { kind: "random" }
  /**
   * Halftone screen: dots (of the chosen shape), lines, or a cross-hatch
   * (lines, with a second set across them in the shadows).
   */
  | { kind: "screen"; draws: "dots" | "lines" | "hatch" }
  /**
   * ASCII: a character per cell, picked by the cell's tone; with `outline`
   * (Edge ASCII), a line character where an edge crosses the cell.
   */
  | { kind: "ascii"; outline: boolean }
  | { kind: "none" };

const lazy = <T>(make: () => T) => {
  let value: T | undefined;
  return () => (value ??= make());
};

/**
 * The large blue-noise mask behind Blue Noise; tone mapping also uses it to
 * blend band colors.
 */
export const blueNoiseMatrix = lazy(() => voidAndCluster(64, 1.9, 11));

const bayer4 = lazy(() => bayerMatrix(4));
const bayer8 = lazy(() => bayerMatrix(8));

const METHODS: Record<AlgorithmId, Method> = {
  "floyd-steinberg": {
    kind: "diffusion",
    kernel: ERROR_KERNELS.floydSteinberg,
    serpentine: true,
  },
  "jarvis-judice-and-ninke-jjn": {
    kind: "diffusion",
    kernel: ERROR_KERNELS.jarvisJudiceNinke,
    serpentine: true,
  },
  stucki: { kind: "diffusion", kernel: ERROR_KERNELS.stucki, serpentine: true },
  burkes: { kind: "diffusion", kernel: ERROR_KERNELS.burkes, serpentine: true },
  sierra: { kind: "diffusion", kernel: ERROR_KERNELS.sierra, serpentine: true },
  "two-row-sierra": {
    kind: "diffusion",
    kernel: ERROR_KERNELS.twoRowSierra,
    serpentine: true,
  },
  "sierra-lite": {
    kind: "diffusion",
    kernel: ERROR_KERNELS.sierraLite,
    serpentine: true,
  },
  atkinson: {
    kind: "diffusion",
    kernel: ERROR_KERNELS.atkinson,
    serpentine: false,
  },
  "dot-diffusion": { kind: "dots" },
  riemersma: { kind: "curve" },
  ostromoukhov: {
    kind: "diffusion",
    kernel: ERROR_KERNELS.ostromoukhov,
    serpentine: true,
    variable: true,
  },
  "bayer-2-2": { kind: "ordered", matrix: lazy(() => bayerMatrix(2)) },
  "bayer-4-4": { kind: "ordered", matrix: bayer4 },
  "bayer-8-8": { kind: "ordered", matrix: bayer8 },
  "clustered-dot-halftone-ordered": {
    kind: "ordered",
    matrix: () => CLUSTERED_DOT_4,
  },
  // Large blue-noise mask: no visible tiling.
  "blue-noise": {
    kind: "ordered",
    matrix: blueNoiseMatrix,
  },
  knoll: { kind: "ordered", matrix: bayer4, mix: "knoll" },
  yliluoma: { kind: "ordered", matrix: bayer8, mix: "yliluoma" },
  "random-dither": { kind: "random" },
  // Classic small void-and-cluster array: organic, with a faint period.
  "void-and-cluster": {
    kind: "ordered",
    matrix: lazy(() => voidAndCluster(16, 1.5, 7)),
  },
  halftone: { kind: "screen", draws: "dots" },
  "line-screen": { kind: "screen", draws: "lines" },
  "cross-hatch": { kind: "screen", draws: "hatch" },
  ascii: { kind: "ascii", outline: false },
  "edge-ascii": { kind: "ascii", outline: true },
};

export type AlgorithmMethod = Method;

/** The spot a screen method draws, with the dot shape the settings choose. */
export function screenSpot(
  method: Extract<Method, { kind: "screen" }>,
  shape: ScreenShape,
): ScreenSpot {
  return method.draws === "dots"
    ? shape
    : method.draws === "lines"
      ? "line"
      : "hatch";
}

/** How an algorithm works: for the engine and for documentation pages. */
export function getMethod(algorithm: DitherChoice): Method {
  return algorithm === "none" ? { kind: "none" } : METHODS[algorithm];
}

/**
 * Whether a method passes error between pixels: its result depends on the
 * pixels around, so animations shimmer.
 */
export function diffusesError(method: Method) {
  return (
    method.kind === "diffusion" ||
    method.kind === "curve" ||
    method.kind === "dots"
  );
}

/**
 * Whether a method scans serpentine, with the scan order setting applied
 * (settings.ts lists the same defaults for the editor).
 */
function scansSerpentine(method: Method, scan: ScanOrder) {
  if (method.kind !== "diffusion") return false;
  return scan === "auto" ? method.serpentine : scan === "serpentine";
}

/**
 * Mask shift per phase step: odd and unequal, so successive phases land on
 * different cells of every mask size (2 to 64).
 */
const PHASE_SHIFT_X = 29;
const PHASE_SHIFT_Y = 17;

/** A screen's parameters and which way its dots point. */
export type ScreenOptions = ScreenSettings & {
  /**
   * Lit pixels form the dots (light dots on a dark background) instead of
   * unlit ones (ink on paper).
   */
  light: boolean;
};

/** Settings of the 1-bit decision itself. */
export type DitherOptions = {
  /** Gray (0–255) where a pixel turns light; 128 is the classic midpoint. */
  threshold?: number;
  scan?: ScanOrder;
  /** Seed of random dither (before the phase shift). */
  seed?: number;
  /** The characters of the ASCII algorithms. */
  ascii?: AsciiSettings;
  /**
   * The image is a repeating tile: screens close on it, and what a method
   * reads around a pixel goes around the edges. (Error diffusion can't go
   * around; the pipeline runs it over the tile continued past its edges.)
   */
  wrap?: boolean;
};

/**
 * Runs error diffusion of `method` with quantizer `q`: the kernel, the
 * variable weights, the curve or the dots. `levelOf` gives Ostromoukhov's
 * weights the gray level (0–255) of a pixel.
 */
export function diffuseWith(
  method: Method,
  q: Quantizer,
  width: number,
  height: number,
  {
    diffusion,
    scan,
    transparent,
    levelOf,
  }: {
    diffusion: number;
    scan: ScanOrder;
    transparent: Uint8Array | null;
    levelOf: (p: number) => number;
  },
) {
  if (method.kind === "curve") {
    return diffuseCurve(q, width, height, diffusion, transparent);
  }
  if (method.kind === "dots") {
    return diffuseDots(q, width, height, diffusion, transparent);
  }
  if (method.kind !== "diffusion") throw new Error("Not error diffusion");
  const serpentine = scansSerpentine(method, scan);
  if (method.variable) {
    return diffuseVariable(
      q,
      width,
      height,
      levelOf,
      serpentine,
      diffusion,
      transparent,
    );
  }
  diffuseKernel(
    q,
    width,
    height,
    method.kernel,
    serpentine,
    diffusion,
    transparent,
  );
}

/**
 * Converts a gray buffer (0–255) into a 1-bit image (0 or 255 per pixel).
 * Error diffusion works on a float copy, so accumulated error is never
 * clipped — the classic bug when diffusing into 8-bit storage. `diffusion`
 * scales the error passed on (1 = the classic algorithm); `screen` shapes
 * the halftone screens. `phase` shifts the threshold mask and reseeds random
 * dither, so layers dithered with the same algorithm (CMYK inks) don't all
 * put their dots on the same pixels. Error diffusion skips the pixels marked
 * in `transparent` (see `transparentMask`). Palette methods (Knoll,
 * Yliluoma) are their Bayer matrix here: with two colors, the only mix is
 * the gray level. The ASCII algorithms draw characters, lit or unlit as a
 * screen's dots are (`screen.light`), on a grid each phase shifts.
 */
export function dither(
  gray: Float32Array,
  width: number,
  height: number,
  algorithm: DitherChoice,
  diffusion = 1,
  screen: ScreenOptions = { ...DEFAULT_SETTINGS.screen, light: false },
  phase = 0,
  transparent: Uint8Array | null = null,
  {
    threshold = 128,
    scan = "auto",
    seed = DEFAULT_SEED,
    ascii = DEFAULT_SETTINGS.ascii,
    wrap = false,
  }: DitherOptions = {},
): Uint8Array {
  const method = getMethod(algorithm);
  // How far the threshold sits from the classic midpoint.
  const bias = threshold - 128;

  if (method.kind === "ascii") {
    return asciiBits(
      gray,
      width,
      height,
      { ...ascii, outline: method.outline },
      { light: screen.light, bias, phase, wrap },
      transparent,
    );
  }

  const out = new Uint8Array(width * height);

  if (method.kind === "screen") {
    const level = warpedScreenThreshold(
      screen,
      screenSpot(method, screen.shape),
      screen.light,
      { gray, width, height },
      wrap,
    );
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        out[p] = gray[p] < level(x, y) * 255 + bias ? 0 : 255;
      }
    }
    return out;
  }

  if (method.kind === "none") {
    for (let p = 0; p < out.length; p++) {
      out[p] = gray[p] < threshold ? 0 : 255;
    }
    return out;
  }

  if (method.kind === "ordered") {
    const { size, ranks } = method.matrix();
    const levels = size * size;
    const shiftX = phase * PHASE_SHIFT_X;
    const shiftY = phase * PHASE_SHIFT_Y;
    for (let y = 0; y < height; y++) {
      const row = ((y + shiftY) % size) * size;
      for (let x = 0; x < width; x++) {
        const level =
          ((ranks[row + ((x + shiftX) % size)] + 0.5) / levels) * 255 + bias;
        out[y * width + x] = gray[y * width + x] < level ? 0 : 255;
      }
    }
    return out;
  }

  if (method.kind === "random") {
    // Seeded, so tweaking another setting doesn't reshuffle the grain.
    const random = createRandom(seed + phase);
    for (let p = 0; p < out.length; p++) {
      out[p] = gray[p] < random() * 255 + bias ? 0 : 255;
    }
    return out;
  }

  const q: Quantizer = {
    channels: 1,
    buffer: Float32Array.from(gray),
    pick(p, value, level) {
      const bit = value[0] < threshold ? 0 : 255;
      level[0] = bit;
      out[p] = bit;
    },
  };
  diffuseWith(method, q, width, height, {
    diffusion,
    scan,
    transparent,
    levelOf: (p) => gray[p],
  });
  return out;
}
