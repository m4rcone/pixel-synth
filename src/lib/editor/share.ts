import { isAlgorithmId } from "@/lib/algorithms";
import {
  isPaletteId,
  resolvePaletteId,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
} from "@/lib/palettes";
import {
  ASCII_LIMITS,
  ASCII_SETS,
  asciiCharacters,
  COLOR_MODES,
  DEFAULT_SETTINGS,
  drawsCharacters,
  FILTER_LIMITS,
  KNOCKOUT_LIMITS,
  MAX_SEED,
  MIN_SCALE,
  MISREGISTER_LIMITS,
  SCAN_ORDERS,
  SCREEN_LIMITS,
  SCREEN_SHAPES,
  THRESHOLD_LIMITS,
  TILE_MODES,
  type EditorSettings,
  type Filters,
  type ToneSlot,
} from "./settings";
import { HEX_COLOR } from "./pixels";

/**
 * Settings links: `/editor?s=<code>`. The code is base64url JSON holding only
 * what differs from the defaults. It never carries the image, but it does
 * carry what was typed into the settings: the characters and the text of the
 * ASCII sets. Decoding treats the value as untrusted: every field is
 * validated and clamped, unknown fields are ignored (links made before
 * images rendered on load carry a `d` flag).
 */
export const SHARE_PARAM = "s";

const VERSION = 1;

/**
 * What a link that doesn't say means, where a default changed since: what it
 * meant when it was made. The scale, before images opened at a size of their
 * own, was the whole image's (one left at that size says `null`), and
 * characters had the font's own size.
 */
const LINK_SCALE = 1;
const linkAscii = (algorithm: EditorSettings["algorithm"]) => ({
  ...DEFAULT_SETTINGS.ascii,
  ...(drawsCharacters(algorithm) ? { size: 1 } : {}),
});

export type SharedSettings = {
  /** Complete settings: the defaults with the shared changes applied. */
  settings: EditorSettings;
  /** The custom palette, only when the link carries one. */
  custom: string[] | null;
};

type Diff = Record<string, unknown>;

const TONE_SLOTS: ToneSlot[] = ["highlights", "midtones", "shadows"];

function diffObject<T extends object>(value: T, base: T): Diff | undefined {
  const diff: Diff = {};
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (JSON.stringify(value[key]) !== JSON.stringify(base[key])) {
      diff[key as string] = value[key];
    }
  }
  return Object.keys(diff).length ? diff : undefined;
}

export function encodeSettings(settings: EditorSettings): string {
  const base = DEFAULT_SETTINGS;
  const { custom, ...color } = settings.color;
  const { custom: baseCustom, ...baseColor } = base.color;
  const tones: Diff = {};
  for (const slot of TONE_SLOTS) {
    const diff = diffObject(settings.tones[slot], base.tones[slot]);
    if (diff) tones[slot] = diff;
  }

  const baseAscii = linkAscii(settings.algorithm);
  // As a link reads them back: in Latin-1, all that btoa takes.
  const ascii = {
    ...settings.ascii,
    custom: asciiCharacters(settings.ascii.custom, ASCII_LIMITS.custom, false),
    text: asciiCharacters(settings.ascii.text, ASCII_LIMITS.text, true),
  };

  const data: Diff = {
    v: VERSION,
    ...(settings.algorithm !== base.algorithm
      ? { algorithm: settings.algorithm }
      : {}),
    ...(settings.scale !== LINK_SCALE ? { scale: settings.scale } : {}),
    ...(settings.diffusion !== base.diffusion
      ? { diffusion: settings.diffusion }
      : {}),
    ...(settings.threshold !== base.threshold
      ? { threshold: settings.threshold }
      : {}),
    ...(settings.scan !== base.scan ? { scan: settings.scan } : {}),
    ...(settings.seed !== base.seed ? { seed: settings.seed } : {}),
    ...(settings.linear !== base.linear ? { linear: settings.linear } : {}),
    ...(diffObject(settings.screen, base.screen)
      ? { screen: diffObject(settings.screen, base.screen) }
      : {}),
    ...(diffObject(ascii, baseAscii)
      ? { ascii: diffObject(ascii, baseAscii) }
      : {}),
    ...(diffObject(settings.filters, base.filters)
      ? { filters: diffObject(settings.filters, base.filters) }
      : {}),
    ...(settings.invert !== base.invert ? { invert: settings.invert } : {}),
    ...(settings.colorCount !== base.colorCount
      ? { colorCount: settings.colorCount }
      : {}),
    // null (transparent) survives JSON as null.
    ...(settings.background !== base.background
      ? { background: settings.background }
      : {}),
    ...(Object.keys(tones).length ? { tones } : {}),
    ...(diffObject(color, baseColor)
      ? { color: diffObject(color, baseColor) }
      : {}),
    // Only needed to reproduce a custom palette.
    ...(settings.color.palette === "custom" &&
    JSON.stringify(custom) !== JSON.stringify(baseCustom)
      ? { custom }
      : {}),
    ...(settings.misregister !== base.misregister
      ? { misregister: settings.misregister }
      : {}),
    ...(settings.tile !== base.tile ? { tile: settings.tile } : {}),
    ...(diffObject(settings.knockout, base.knockout)
      ? { knockout: diffObject(settings.knockout, base.knockout) }
      : {}),
  };

  return btoa(JSON.stringify(data))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const isObject = (value: unknown): value is Diff =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function number(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : undefined;
}

function oneOf<T extends string>(value: unknown, options: readonly T[]) {
  return options.includes(value as T) ? (value as T) : undefined;
}

function colors(value: unknown) {
  return Array.isArray(value) &&
    value.length >= MIN_PALETTE_COLORS &&
    value.length <= MAX_PALETTE_COLORS &&
    value.every((c) => typeof c === "string" && HEX_COLOR.test(c))
    ? (value as string[])
    : undefined;
}

/** Parses a settings code; null when it isn't one this version can read. */
export function decodeSettings(code: string): SharedSettings | null {
  let data: unknown;
  try {
    const base64 = code.replace(/-/g, "+").replace(/_/g, "/");
    data = JSON.parse(atob(base64));
  } catch {
    return null;
  }
  if (!isObject(data) || data.v !== VERSION) return null;

  const base = DEFAULT_SETTINGS;
  const settings: EditorSettings = structuredClone(base);

  const algorithm = data.algorithm;
  if (
    typeof algorithm === "string" &&
    (algorithm === "none" || isAlgorithmId(algorithm))
  ) {
    settings.algorithm = algorithm;
  }
  settings.ascii = linkAscii(settings.algorithm);
  settings.scale =
    data.scale === null
      ? null
      : (number(data.scale, MIN_SCALE, 1) ?? LINK_SCALE);
  settings.diffusion = number(data.diffusion, 0, 1) ?? base.diffusion;
  const threshold = number(
    data.threshold,
    THRESHOLD_LIMITS.min,
    THRESHOLD_LIMITS.max,
  );
  if (threshold !== undefined) settings.threshold = Math.round(threshold);
  settings.scan = oneOf(data.scan, SCAN_ORDERS) ?? base.scan;
  const seed = number(data.seed, 0, MAX_SEED);
  if (seed !== undefined) settings.seed = Math.round(seed);
  if (typeof data.linear === "boolean") settings.linear = data.linear;

  if (isObject(data.screen)) {
    const { screen } = data;
    const { size, angle, displace, wave, wavelength } = SCREEN_LIMITS;
    const cell = number(screen.size, size.min, size.max);
    if (cell !== undefined) settings.screen.size = Math.round(cell);
    settings.screen.angle =
      number(screen.angle, angle.min, angle.max) ?? base.screen.angle;
    settings.screen.shape =
      oneOf(screen.shape, SCREEN_SHAPES) ?? base.screen.shape;
    settings.screen.displace =
      number(screen.displace, displace.min, displace.max) ??
      base.screen.displace;
    settings.screen.wave =
      number(screen.wave, wave.min, wave.max) ?? base.screen.wave;
    settings.screen.wavelength =
      number(screen.wavelength, wavelength.min, wavelength.max) ??
      base.screen.wavelength;
  }

  if (isObject(data.ascii)) {
    const { ascii } = data;
    const { size, edges, custom, text } = ASCII_LIMITS;
    const cell = number(ascii.size, size.min, size.max);
    if (cell !== undefined) settings.ascii.size = Math.round(cell);
    settings.ascii.set = oneOf(ascii.set, ASCII_SETS) ?? base.ascii.set;
    // Typed by someone: only what the font can draw gets through.
    if (typeof ascii.custom === "string") {
      settings.ascii.custom = asciiCharacters(ascii.custom, custom, false);
    }
    if (typeof ascii.text === "string") {
      settings.ascii.text = asciiCharacters(ascii.text, text, true);
    }
    const sensitivity = number(ascii.edges, edges.min, edges.max);
    if (sensitivity !== undefined) {
      settings.ascii.edges = Math.round(sensitivity);
    }
    if (typeof ascii.dark === "boolean") settings.ascii.dark = ascii.dark;
  }

  if (isObject(data.filters)) {
    for (const key of Object.keys(FILTER_LIMITS) as (keyof Filters)[]) {
      const { min, max } = FILTER_LIMITS[key];
      settings.filters[key] =
        number(data.filters[key], min, max) ?? base.filters[key];
    }
  }
  if (typeof data.invert === "boolean") settings.invert = data.invert;

  const colorCount = data.colorCount;
  if (colorCount === 1 || colorCount === 2 || colorCount === 3) {
    settings.colorCount = colorCount;
  }
  if (data.background === null) {
    settings.background = null;
  } else if (
    typeof data.background === "string" &&
    HEX_COLOR.test(data.background)
  ) {
    settings.background = data.background;
  }

  if (isObject(data.tones)) {
    for (const slot of TONE_SLOTS) {
      const tone = data.tones[slot];
      if (!isObject(tone)) continue;
      if (typeof tone.color === "string" && HEX_COLOR.test(tone.color)) {
        settings.tones[slot].color = tone.color;
      }
      // Highlights always end at 255.
      const range = number(tone.range, 0, 255);
      if (range !== undefined && slot !== "highlights") {
        settings.tones[slot].range = Math.round(range);
      }
    }
  }

  if (isObject(data.color)) {
    const { color } = data;
    settings.color.mode = oneOf(color.mode, COLOR_MODES) ?? base.color.mode;
    const palette =
      typeof color.palette === "string" && resolvePaletteId(color.palette);
    if (palette && isPaletteId(palette)) settings.color.palette = palette;
    settings.color.match =
      oneOf(color.match, ["color", "brightness"] as const) ?? base.color.match;
    const extractCount = number(
      color.extractCount,
      MIN_PALETTE_COLORS,
      MAX_PALETTE_COLORS,
    );
    if (extractCount !== undefined) {
      settings.color.extractCount = Math.round(extractCount);
    }
    settings.color.black = number(color.black, 0, 1) ?? base.color.black;
  }

  const custom = colors(data.custom) ?? null;
  if (custom) settings.color.custom = custom;

  const misregister = number(
    data.misregister,
    MISREGISTER_LIMITS.min,
    MISREGISTER_LIMITS.max,
  );
  if (misregister !== undefined) settings.misregister = Math.round(misregister);
  settings.tile = oneOf(data.tile, TILE_MODES) ?? base.tile;

  if (isObject(data.knockout)) {
    const { knockout } = data;
    if (typeof knockout.enabled === "boolean") {
      settings.knockout.enabled = knockout.enabled;
    }
    if (typeof knockout.color === "string" && HEX_COLOR.test(knockout.color)) {
      settings.knockout.color = knockout.color;
    }
    for (const key of ["tolerance", "feather"] as const) {
      const { min, max } = KNOCKOUT_LIMITS[key];
      const value = number(knockout[key], min, max);
      if (value !== undefined) settings.knockout[key] = Math.round(value);
    }
  }

  return { settings, custom };
}

/** Full link to the editor, at its address, with these settings. */
export function settingsUrl(
  origin: string,
  settings: EditorSettings,
  editor = "/editor",
) {
  const url = new URL(editor, origin);
  url.searchParams.set(SHARE_PARAM, encodeSettings(settings));
  return url.toString();
}
