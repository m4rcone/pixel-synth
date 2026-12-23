import type { PaletteId } from "@/lib/palettes";
import { decodeSettings, encodeSettings } from "./share";
import { PIXEL_ART_PRESET, pixelArtLook } from "./pixel-art";
import {
  DEFAULT_SETTINGS,
  processedSize,
  scaleForPixels,
  type EditorSettings,
  type ScreenSettings,
} from "./settings";

type Size = { width: number; height: number };

/**
 * How many pixels a look processes: about this many whatever the image's
 * shape, like the screen it imitates; the size any image opens at ("auto");
 * or the image's own ("full").
 */
export type LookResolution = number | "auto" | "full";

/** A curated look: what it changes from the defaults. */
export type Preset = {
  id: string;
  name: string;
  /** One line on the look, read after its name. */
  description: string;
  resolution: LookResolution;
  /** What it changes from the defaults, besides the processing scale. */
  patch: (base: EditorSettings) => Partial<EditorSettings>;
};

/**
 * What a preset starts from: the defaults, keeping the custom palette,
 * which is kept like a document.
 */
export function presetBase(settings: EditorSettings): EditorSettings {
  return {
    ...DEFAULT_SETTINGS,
    color: { ...DEFAULT_SETTINGS.color, custom: settings.color.custom },
  };
}

/** The processing scale a look's resolution gives an image of `size`. */
export function resolutionScale(
  resolution: LookResolution,
  size: Size,
): number | null {
  if (resolution === "auto") return null;
  return resolution === "full" ? 1 : scaleForPixels(size, resolution);
}

/**
 * The scale a look gives the image: its resolution's, or the current one
 * where that processes the same size (so a look applied again changes
 * nothing), has no image to size it for or the look has no resolution.
 */
function lookScale(
  resolution: LookResolution | undefined,
  settings: EditorSettings,
  source: Size | null,
): number | null {
  if (resolution === "auto") return null;
  if (resolution === undefined || !source) return settings.scale;
  const scale = resolutionScale(resolution, source);
  const next = processedSize(source, scale);
  const now = processedSize(source, settings.scale);
  return next.width === now.width && next.height === now.height
    ? settings.scale
    : scale;
}

const screen = (patch: Partial<ScreenSettings>): ScreenSettings => ({
  ...DEFAULT_SETTINGS.screen,
  ...patch,
});

const palette = (
  base: EditorSettings,
  id: PaletteId,
  match: "color" | "brightness",
): Pick<EditorSettings, "color"> => ({
  color: { ...base.color, mode: "palette", palette: id, match },
});

/**
 * The curated looks. The panel offers three ({@link PANEL_PRESETS}); the
 * landing's strip opens the editor in the others too, and the gallery's
 * works take their recipes from them.
 */
export const PRESETS: Preset[] = [
  {
    id: "pixel-art",
    name: "Pixel art",
    description: "PICO-8 and Bayer 2×2, about 128 × 96 pixels",
    resolution: PIXEL_ART_PRESET.targetPixels,
    patch: pixelArtLook,
  },
  {
    id: "classic-mac",
    name: "Classic Mac",
    description: "Atkinson in 1-bit, black on white, about 512 × 342 pixels",
    resolution: 512 * 342,
    patch: (base) => ({
      algorithm: "atkinson",
      background: "#FFFFFF",
      tones: {
        ...base.tones,
        highlights: { ...base.tones.highlights, color: "#000000" },
      },
    }),
  },
  {
    id: "game-boy",
    name: "Game Boy",
    description: "Four greens and Bayer 4×4, about 160 × 144 pixels",
    resolution: 160 * 144,
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "gameboy", "brightness"),
    }),
  },
  {
    id: "newsprint",
    name: "Newsprint",
    description: "Round halftone dots of black ink on paper",
    resolution: "auto",
    patch: (base) => ({
      algorithm: "halftone",
      screen: screen({ size: 6, angle: 45 }),
      background: "#F2EEE3",
      tones: {
        ...base.tones,
        highlights: { ...base.tones.highlights, color: "#1A1A1A" },
      },
      filters: { ...base.filters, contrast: 0.2 },
    }),
  },
  {
    id: "cmyk-print",
    name: "CMYK print",
    description: "Four process inks, halftone rosettes",
    resolution: "auto",
    patch: (base) => ({
      algorithm: "halftone",
      screen: screen({ size: 6 }),
      color: { ...base.color, mode: "cmyk" },
    }),
  },
  {
    id: "scanlines",
    name: "Scanlines",
    description: "Green lines lifted by the light, like a CRT",
    resolution: "auto",
    patch: (base) => ({
      algorithm: "line-screen",
      screen: screen({ size: 4, angle: 0, displace: 0.5 }),
      tones: {
        ...base.tones,
        highlights: { ...base.tones.highlights, color: "#7CFFB2" },
      },
    }),
  },
];

const PANEL = ["pixel-art", "game-boy", "newsprint"] as const;

export type PanelPresetId = (typeof PANEL)[number];

/**
 * The looks the panel offers: the three that change an image the most, each
 * its own way (color pixels, four greens, ink dots on paper).
 */
export const PANEL_PRESETS = PANEL.map((id) => ({
  ...PRESETS.find((preset) => preset.id === id)!,
  id,
}));

/** The settings a preset gives, from the current ones, at its resolution. */
export function presetSettings(
  preset: Preset,
  settings: EditorSettings,
  source: Size | null,
): EditorSettings {
  const base = presetBase(settings);
  return {
    ...base,
    ...preset.patch(base),
    scale: lookScale(preset.resolution, settings, source),
  };
}

/** A look the visitor saved, kept in this browser. */
export type SavedPreset = {
  id: string;
  name: string;
  /** The settings, as a share code (without the processing scale). */
  code: string;
  /**
   * The resolution it was saved at, so it keeps its grain on any image.
   * Looks saved before it was kept have none: they keep the current scale.
   */
  resolution?: LookResolution;
};

export const MAX_PRESET_NAME = 40;
/** Looks the panel holds, its own and the visitor's: two rows of pills. */
const MAX_PANEL_LOOKS = 5;
/** Looks a browser keeps: past it, saving one asks to delete another. */
export const MAX_SAVED_PRESETS = MAX_PANEL_LOOKS - PANEL_PRESETS.length;

/** The share code a saved preset keeps: the look, not the image's scale. */
export function presetCode(settings: EditorSettings): string {
  return encodeSettings({ ...settings, scale: 1 });
}

/**
 * The resolution a look saved now keeps: the size images open at where it
 * was left at that, the image's own at full scale, else the pixel count
 * processed (none without an image to count).
 */
export function presetResolution(
  settings: EditorSettings,
  source: Size | null,
): LookResolution | undefined {
  if (settings.scale === null) return "auto";
  if (!source) return undefined;
  if (settings.scale >= 1) return "full";
  const { width, height } = processedSize(source, settings.scale);
  return width * height;
}

/**
 * The settings a saved preset gives: at its resolution (the current scale
 * for one saved without), keeping the custom palette unless the preset
 * carries one; null when its code can't be read any more.
 */
export function savedPresetSettings(
  preset: SavedPreset,
  settings: EditorSettings,
  source: Size | null,
): EditorSettings | null {
  const shared = decodeSettings(preset.code);
  if (!shared) return null;
  return {
    ...shared.settings,
    scale: lookScale(preset.resolution, settings, source),
    color: {
      ...shared.settings.color,
      custom: shared.custom ?? settings.color.custom,
    },
  };
}

/** A saved resolution read back from storage, if it is one. */
function readResolution(value: unknown): LookResolution | undefined {
  if (value === "auto" || value === "full") return value;
  return typeof value === "number" && Number.isFinite(value) && value >= 1
    ? Math.round(value)
    : undefined;
}

/**
 * Saved presets read back from storage, anything malformed dropped. All of
 * them, even past {@link MAX_SAVED_PRESETS}: only their owner deletes one.
 */
export function parseSavedPresets(json: string | null): SavedPreset[] {
  if (!json) return [];
  try {
    const value: unknown = JSON.parse(json);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (item): item is SavedPreset =>
          typeof item === "object" &&
          item !== null &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.code === "string" &&
          item.name.trim().length > 0,
      )
      .map(({ id, name, code, resolution }) => {
        const kept = readResolution(resolution);
        return {
          id,
          name: name.slice(0, MAX_PRESET_NAME),
          code,
          ...(kept !== undefined && { resolution: kept }),
        };
      });
  } catch {
    return [];
  }
}
