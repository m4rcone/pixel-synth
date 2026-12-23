import type { AlgorithmId } from "@/lib/algorithms";
import { openingScale } from "./opening";
import { hexToRgb, luma } from "./pixels";
import {
  DEFAULT_CUSTOM_COLORS,
  DEFAULT_EXTRACT_COUNT,
  type PaletteId,
  type PaletteMatch,
} from "@/lib/palettes";

export type Filters = {
  /** Levels: input value that becomes black (0–255). */
  blackPoint: number;
  /** Levels: input value that becomes white (0–255). */
  whitePoint: number;
  /** Levels: midtone gamma; above 1 lightens, below 1 darkens. */
  gamma: number;
  brightness: number;
  contrast: number;
  /** 1 = unchanged, 0 = grayscale, 2 = doubled. */
  saturation: number;
  blur: number;
  /** Unsharp mask amount; 0 = off. */
  sharpen: number;
  noise: number;
  /**
   * How readily the image's contours are drawn over it in black (0–1; 0 =
   * off): the higher, the smaller the step between two areas that still
   * draws a line.
   */
  edges: number;
};

export type ToneSlot = "highlights" | "midtones" | "shadows";

/**
 * The tone bands of a 1-bit dither's dot colors, from the first color on:
 * the engine numbers them from 1 in this order (0 is no dot).
 */
export const TONE_BANDS: readonly ToneSlot[] = [
  "highlights",
  "midtones",
  "shadows",
];

export type Tone = {
  color: string;
  /** Upper luminance bound (0–255) of the slot. Highlights are fixed at 255. */
  range: number;
};

/**
 * The shapes a halftone dot takes. New ones go last: shared links and saved
 * looks name them.
 */
export const SCREEN_SHAPES = [
  "round",
  "square",
  "diamond",
  "ellipse",
  "cross",
] as const;

export type ScreenShape = (typeof SCREEN_SHAPES)[number];

/** Halftone screen parameters, for the Halftone screen algorithms only. */
export type ScreenSettings = {
  /** Distance between dot (or line) centers, in processed pixels. */
  size: number;
  /** Screen angle in degrees, counterclockwise from horizontal (0–180). */
  angle: number;
  /** Dot shape (Halftone); Line Screen and Cross-Hatch always draw lines. */
  shape: ScreenShape;
  /**
   * Line Screen: how far the brightest areas push the lines across their
   * direction, in line spacings (0 = straight lines).
   */
  displace: number;
  /** Line Screen: amplitude of a sine wave along the lines, in line spacings. */
  wave: number;
  /** Line Screen: length of one wave, in line spacings. */
  wavelength: number;
};

/** Range of the screen parameters, shared by the sliders and shared links. */
export const SCREEN_LIMITS = {
  size: { min: 4, max: 64 },
  angle: { min: 0, max: 180 },
  displace: { min: 0, max: 4 },
  wave: { min: 0, max: 2 },
  wavelength: { min: 2, max: 64 },
} as const;

/**
 * The characters an ASCII algorithm draws with: a ramp from light to heavy
 * ("standard", " .-:+=*%@#"; "detailed", every printable character;
 * "blocks", the shades ░▒▓█; "digits"), the visitor's own characters
 * ("custom"), or their text, repeated in reading order and drawn heavier
 * where the image is darker ("text"). New ones go last: shared links and
 * saved looks name them.
 */
export const ASCII_SETS = [
  "standard",
  "detailed",
  "blocks",
  "digits",
  "custom",
  "text",
] as const;

export type AsciiSet = (typeof ASCII_SETS)[number];

/** Character settings, for the ASCII algorithms only. */
export type AsciiSettings = {
  /**
   * How many processed pixels one pixel of the font takes: characters are
   * 6 × 8 pixels at 1, in whole multiples so they stay crisp.
   */
  size: number;
  set: AsciiSet;
  /** The characters of the "custom" set, in any order. */
  custom: string;
  /** The text of the "text" set. */
  text: string;
  /**
   * Edge ASCII: how readily a cell takes a line character (| / - \) for the
   * edge that crosses it, 0–100. Higher draws fainter edges too.
   */
  edges: number;
  /**
   * In a palette: dark characters on the palette's lightest color, instead
   * of light ones on its darkest. (In 1-bit the dot and background colors
   * decide; CMYK's inks are always dark on white.)
   */
  dark: boolean;
};

/**
 * The cell a character sits in, in pixels of the font: its 5 × 7 glyph, a
 * blank column and a blank row.
 */
export const ASCII_CELL = { width: 6, height: 8 } as const;

/**
 * How many characters an image is cut into, for a character size: what is
 * left over at the right and the bottom gets cells of its own.
 */
export function characterCount(width: number, height: number, size: number) {
  return {
    columns: Math.ceil(width / (ASCII_CELL.width * size)),
    rows: Math.ceil(height / (ASCII_CELL.height * size)),
  };
}

/** Range of the character settings, shared by the controls and shared links. */
export const ASCII_LIMITS = {
  size: { min: 1, max: 4 },
  edges: { min: 0, max: 100 },
  /** Most characters a custom set or a text keeps. */
  custom: 64,
  text: 280,
} as const;

/**
 * The letters the built-in font has beyond printable ASCII: Portuguese's.
 * All in Latin-1, so a cell's byte and a link's base64 both hold them.
 */
export const ACCENTED = "ÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü";

/**
 * Typed characters as the built-in font can draw them: other accents dropped
 * ("ñ" reads "n"), anything else beyond printable ASCII removed, white space
 * collapsed (`spaces`: kept as single spaces, for a text; removed but for
 * one, for a character set), cut to `max` characters.
 */
export function asciiCharacters(input: string, max: number, spaces: boolean) {
  const plain = input
    .normalize("NFC")
    .replace(/\s/g, " ")
    .replace(/[^ -~]/g, (character) =>
      ACCENTED.includes(character)
        ? character
        : character.normalize("NFD").replace(/[^ -~]/g, ""),
    )
    .replace(/ +/g, " ");
  const kept = spaces
    ? plain.trimStart()
    : // One space at most, where the first one was: a blank is a character.
      plain.replace(/ /g, (space, at: number) =>
        plain.indexOf(" ") === at ? space : "",
      );
  return kept.slice(0, max);
}

/**
 * A pattern that repeats without a seam: "repeat" takes the image for a tile
 * whose edges already meet, and keeps the filters and the dither going
 * across them; "mirror" first lays it out as four mirrored copies, so any
 * image meets itself. New ones go last: shared links and saved looks name
 * them.
 */
export const TILE_MODES = ["off", "repeat", "mirror"] as const;

export type TileMode = (typeof TILE_MODES)[number];

/**
 * Range of the misregistration, shared by the slider and shared links: how
 * far each ink sits from its place, in processed pixels.
 */
export const MISREGISTER_LIMITS = { min: 0, max: 8 } as const;

/** Smallest processing scale the editor allows. */
export const MIN_SCALE = 0.05;

/** An image's size, and the scale it opened at, once it is open. */
export type ImageSize = { width: number; height: number; opening?: number };

/** The scale a setting gives an image: `null` is the one it opens at. */
export function resolveScale(scale: number | null, size: ImageSize): number {
  return scale ?? size.opening ?? openingScale(size);
}

/**
 * Size an image is dithered at, for a processing scale: the size of every
 * rendered result, known before the render finishes.
 */
export function processedSize(size: ImageSize, scale: number | null) {
  const { width, height } = size;
  const factor = resolveScale(scale, size);
  if (factor >= 1) return { width, height };
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor)),
  };
}

/**
 * The pixels the patterns that have a period take to repeat: a threshold
 * matrix's side, the side of dot diffusion's classes, or a character's cell
 * ("cell"). The others fit any size: error diffusion, noise and the screens
 * (which turn a little to fit), and the large blue-noise mask, with no
 * period to see. The engine's methods (dither.ts) agree; a unit test
 * checks.
 */
export const TILE_PERIODS: Partial<Record<DitherChoice, number | "cell">> = {
  "bayer-2-2": 2,
  "bayer-4-4": 4,
  "bayer-8-8": 8,
  "clustered-dot-halftone-ordered": 4,
  knoll: 4,
  yliluoma: 8,
  "void-and-cluster": 16,
  "dot-diffusion": 8,
  ascii: "cell",
  "edge-ascii": "cell",
};

/** Whether an algorithm draws characters, each in a cell of the font. */
export const drawsCharacters = (algorithm: DitherChoice) =>
  TILE_PERIODS[algorithm] === "cell";

/**
 * The pixels a look's pattern takes to repeat, across and down (1: any size
 * fits).
 */
export function tilePeriod({
  algorithm,
  ascii,
}: Pick<EditorSettings, "algorithm" | "ascii">) {
  const period = TILE_PERIODS[algorithm] ?? 1;
  return period === "cell"
    ? {
        width: ASCII_CELL.width * ascii.size,
        height: ASCII_CELL.height * ascii.size,
      }
    : { width: period, height: period };
}

/**
 * The size a render comes out at: {@link processedSize}, and for a
 * repeating tile each side brought to the nearest whole number of the
 * pattern's periods (a few pixels at most), so the pattern doesn't break
 * where two tiles meet.
 */
export function renderSize(
  source: ImageSize,
  settings: Pick<EditorSettings, "scale" | "tile" | "algorithm" | "ascii">,
) {
  const size = processedSize(source, settings.scale);
  if (settings.tile === "off") return size;
  const period = tilePeriod(settings);
  const fit = (length: number, step: number) =>
    Math.max(step, Math.round(length / step) * step);
  return {
    width: fit(size.width, period.width),
    height: fit(size.height, period.height),
  };
}

/**
 * The short side an image brought to a pixel count keeps at least, so a
 * panorama doesn't collapse into a strip.
 */
export const MIN_SHORT_SIDE = 48;

/**
 * The processing scale that brings an image of `size` to about `pixels`
 * pixels whatever its shape (its short side at least
 * {@link MIN_SHORT_SIDE}), within the editor's range and never enlarging.
 */
export function scaleForPixels(
  { width, height }: { width: number; height: number },
  pixels: number,
): number {
  if (width <= 0 || height <= 0) return 1;
  const byArea = Math.sqrt(pixels / (width * height));
  const byShortSide = MIN_SHORT_SIDE / Math.min(width, height);
  return Math.min(1, Math.max(MIN_SCALE, byArea, byShortSide));
}

/** A catalog algorithm, or "none": plain nearest-color quantization. */
export type DitherChoice = AlgorithmId | "none";

/**
 * The algorithm the editor starts with. Defined here, not in the catalog,
 * so the render worker doesn't carry the catalog's copy.
 */
export const DEFAULT_ALGORITHM: AlgorithmId = "floyd-steinberg";

/**
 * The order error diffusion visits the pixels in: the algorithm's own
 * ("auto"), serpentine (every other row right to left, which breaks up the
 * diagonal "worms") or raster (every row left to right).
 */
export const SCAN_ORDERS = ["auto", "serpentine", "raster"] as const;

export type ScanOrder = (typeof SCAN_ORDERS)[number];

/**
 * The error diffusion algorithms that scan row by row, so the scan order
 * applies, and the order each one uses on "auto": serpentine, except for
 * Atkinson's original left-to-right scan. Riemersma and dot diffusion don't
 * scan rows. The engine's methods (dither.ts) agree; a unit test checks.
 */
export const SCAN_DEFAULTS: Partial<
  Record<DitherChoice, Exclude<ScanOrder, "auto">>
> = {
  "floyd-steinberg": "serpentine",
  "jarvis-judice-and-ninke-jjn": "serpentine",
  stucki: "serpentine",
  burkes: "serpentine",
  sierra: "serpentine",
  "two-row-sierra": "serpentine",
  "sierra-lite": "serpentine",
  atkinson: "raster",
  ostromoukhov: "serpentine",
};

/**
 * The order an algorithm's error diffusion scans in, with the setting
 * applied; null when it doesn't scan rows.
 */
export function effectiveScan(algorithm: DitherChoice, scan: ScanOrder) {
  const order = SCAN_DEFAULTS[algorithm];
  if (!order) return null;
  return scan === "auto" ? order : scan;
}

/** Seed of the random dither and the noise filter until rerolled. */
export const DEFAULT_SEED = 0x5eed;

/** Largest seed a reroll picks (and a shared link carries). */
export const MAX_SEED = 999_999;

/** Range of the 1-bit threshold, shared by the slider and shared links. */
export const THRESHOLD_LIMITS = { min: 1, max: 255 } as const;

/** New ones go last: shared links and saved looks name them. */
export const COLOR_MODES = ["mono", "palette", "cmyk", "rgb"] as const;

export type ColorSettings = {
  /**
   * "mono": 1-bit dither + tone mapping. "palette": dither to a palette.
   * "cmyk": each process ink dithered on its own, overprinted on paper.
   * "rgb": red, green and blue dithered each on its own, added up on black
   * as a screen's lights are.
   */
  mode: (typeof COLOR_MODES)[number];
  palette: PaletteId;
  match: PaletteMatch;
  /** Number of colors extracted when `palette` is "extracted". */
  extractCount: number;
  /** User-edited colors for the "custom" palette. */
  custom: string[];
  /**
   * CMYK: share (0–1) of the gray that cyan, magenta and yellow have in
   * common that black ink prints instead (gray component replacement).
   */
  black: number;
};

/**
 * A color cut out of the image before the dither: what would print in it is
 * left transparent, for a print on something of that color (a garment, for
 * DTF film).
 */
export type Knockout = {
  enabled: boolean;
  /** The color that goes (#rrggbb). */
  color: string;
  /**
   * How far from it a color still goes altogether, as a share (0–100) of the
   * distance from black to white.
   */
  tolerance: number;
  /**
   * How much further the cut fades out (0–100, as `tolerance`): pixels there
   * thin out into dots, the closer to the color the fewer.
   */
  feather: number;
};

/** Range of the knockout, shared by the sliders and shared links. */
export const KNOCKOUT_LIMITS = {
  tolerance: { min: 0, max: 100 },
  feather: { min: 0, max: 100 },
} as const;

export type EditorSettings = {
  algorithm: DitherChoice;
  /**
   * Processing scale (0.05–1): the image is dithered at this fraction of its
   * size. The result stays at that native size; the viewport and export
   * enlarge it without smoothing. `null` until someone sets it: each image
   * takes the size it opens at (see {@link resolveScale}).
   */
  scale: number | null;
  /**
   * Share of each pixel's quantization error passed on to its neighbors
   * (0–1), for error diffusion algorithms only. 1 is the classic algorithm.
   */
  diffusion: number;
  /**
   * 1-bit (mono and CMYK inks): the gray (0–255) where a pixel turns from
   * dark to light. 128 is the classic midpoint; in linear light it is half
   * the light.
   */
  threshold: number;
  /** Error diffusion's scan order. */
  scan: ScanOrder;
  /** Seed of the random dither and the noise filter. */
  seed: number;
  /**
   * Dither in linear light, so the dots keep the image's brightness
   * (gamma-correct). Off, the classic look: dithering the sRGB values,
   * which renders midtones lighter.
   */
  linear: boolean;
  screen: ScreenSettings;
  ascii: AsciiSettings;
  filters: Filters;
  /**
   * The negative of the image, taken after the filters: what the dither
   * sees has its lights and darks, and its hues, swapped.
   */
  invert: boolean;
  colorCount: 1 | 2 | 3;
  /**
   * Color of the "off" pixels in 1-bit mode, or null to leave them
   * transparent (a dither to lay over other artwork).
   */
  background: string | null;
  tones: Record<ToneSlot, Tone>;
  color: ColorSettings;
  /**
   * How far each ink sits from its place, in processed pixels, as plates
   * slip on a press (riso, screen print); 0 is in register. Each ink goes
   * its own way, drawn from the seed. For looks of two inks or more: CMYK,
   * RGB's lights, a palette, 1-bit with more than one dot color.
   */
  misregister: number;
  tile: TileMode;
  knockout: Knockout;
};

/** Range of each filter, shared by the sliders and shared-link validation. */
export const FILTER_LIMITS: Record<
  keyof Filters,
  { min: number; max: number }
> = {
  blackPoint: { min: 0, max: 254 },
  whitePoint: { min: 1, max: 255 },
  gamma: { min: 1 / 3, max: 3 },
  brightness: { min: 0, max: 2 },
  contrast: { min: -1, max: 1 },
  saturation: { min: 0, max: 2 },
  blur: { min: 0, max: 5 },
  sharpen: { min: 0, max: 3 },
  noise: { min: 0, max: 1 },
  edges: { min: 0, max: 1 },
};

export const DEFAULT_FILTERS: Filters = {
  blackPoint: 0,
  whitePoint: 255,
  gamma: 1,
  brightness: 1,
  contrast: 0,
  saturation: 1,
  blur: 0,
  sharpen: 0,
  noise: 0,
  edges: 0,
};

export const DEFAULT_SETTINGS: EditorSettings = {
  algorithm: DEFAULT_ALGORITHM,
  scale: null,
  diffusion: 1,
  threshold: 128,
  scan: "auto",
  seed: DEFAULT_SEED,
  linear: false,
  screen: {
    size: 8,
    angle: 45,
    shape: "round",
    displace: 0,
    wave: 0,
    wavelength: 12,
  },
  ascii: {
    // About 70 to a line at the size images open at: large enough to read
    // as letters, and as text they fit the 80 columns of a terminal.
    size: 2,
    set: "standard",
    custom: "PIXEL.",
    text: "PixelSynth",
    edges: 50,
    dark: false,
  },
  filters: DEFAULT_FILTERS,
  invert: false,
  colorCount: 1,
  background: "#000000",
  tones: {
    highlights: { color: "#FFFFFF", range: 255 },
    midtones: { color: "#E53935", range: 170 },
    shadows: { color: "#1E88E5", range: 85 },
  },
  color: {
    mode: "mono",
    palette: "pico8",
    match: "color",
    extractCount: DEFAULT_EXTRACT_COUNT,
    custom: DEFAULT_CUSTOM_COLORS,
    black: 0.5,
  },
  misregister: 0,
  tile: "off",
  knockout: { enabled: false, color: "#000000", tolerance: 10, feather: 10 },
};

/**
 * Whether 1-bit dots mark the dark areas (ink on a lighter background)
 * rather than the light ones. Dots darker than the background are ink; with
 * a transparent background, dark dots are.
 */
export function dotsAreInk({
  tones,
  colorCount,
  background,
}: Pick<EditorSettings, "tones" | "colorCount" | "background">) {
  const active = [tones.highlights, tones.midtones, tones.shadows].slice(
    0,
    colorCount,
  );
  const dots =
    active.reduce((sum, tone) => sum + luma(hexToRgb(tone.color)), 0) /
    active.length;
  return background ? luma(hexToRgb(background)) > dots : dots < 128;
}

/**
 * Tone bands kept in order: the shadows band ends below the midtones band
 * (otherwise shadows would take over midtones and part of the highlights).
 * Used when a third dot color comes in with ranges set for two.
 */
export function orderedTones(
  tones: EditorSettings["tones"],
): EditorSettings["tones"] {
  if (tones.shadows.range < tones.midtones.range) return tones;
  const midtones = Math.max(1, tones.midtones.range);
  return {
    ...tones,
    midtones: { ...tones.midtones, range: midtones },
    shadows: { ...tones.shadows, range: midtones - 1 },
  };
}

export function hasLevels(filters: Filters) {
  return (
    filters.blackPoint !== DEFAULT_FILTERS.blackPoint ||
    filters.whitePoint !== DEFAULT_FILTERS.whitePoint ||
    filters.gamma !== DEFAULT_FILTERS.gamma
  );
}

export function hasActiveFilters(filters: Filters) {
  return (
    hasLevels(filters) ||
    filters.sharpen > DEFAULT_FILTERS.sharpen ||
    filters.contrast !== DEFAULT_FILTERS.contrast ||
    filters.brightness !== DEFAULT_FILTERS.brightness ||
    filters.saturation !== DEFAULT_FILTERS.saturation ||
    filters.noise > DEFAULT_FILTERS.noise ||
    filters.blur > DEFAULT_FILTERS.blur ||
    filters.edges > DEFAULT_FILTERS.edges
  );
}
