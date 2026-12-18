import type { PaletteId } from "@/lib/palettes";
import { decodeSettings, encodeSettings } from "./share";
import { pixelArtSettings } from "./pixel-art";
import {
  DEFAULT_SETTINGS,
  type EditorSettings,
  type ScreenSettings,
} from "./settings";

type Size = { width: number; height: number };

/** A curated look: what it changes from the defaults. */
export type Preset = {
  id: string;
  name: string;
  /** One line on the look, shown under its name. */
  description: string;
  patch: (base: EditorSettings, source: Size | null) => Partial<EditorSettings>;
};

/**
 * What a preset starts from: the defaults, keeping what belongs to the
 * image rather than the look (the processing scale) and the custom palette,
 * which is kept like a document.
 */
export function presetBase(settings: EditorSettings): EditorSettings {
  return {
    ...DEFAULT_SETTINGS,
    scale: settings.scale,
    color: { ...DEFAULT_SETTINGS.color, custom: settings.color.custom },
  };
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

export const PRESETS: Preset[] = [
  {
    id: "pixel-art",
    name: "Pixel art",
    description: "PICO-8 and Bayer 2×2, about 128 × 96 pixels",
    patch: (base, source) => pixelArtSettings(base, source),
  },
  {
    id: "classic-mac",
    name: "Classic Mac",
    description: "Atkinson in 1-bit, black on white",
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
    description: "Four greens, Bayer 4×4",
    patch: (base) => ({
      algorithm: "bayer-4-4",
      ...palette(base, "gameboy", "brightness"),
    }),
  },
  {
    id: "newsprint",
    name: "Newsprint",
    description: "Round halftone dots of black ink on paper",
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
    patch: (base) => ({
      algorithm: "halftone",
      screen: screen({ size: 6 }),
      color: { ...base.color, mode: "cmyk" },
    }),
  },
  {
    id: "cyanotype",
    name: "Cyanotype",
    description: "Prussian blue, error diffusion",
    patch: (base) => ({
      algorithm: "floyd-steinberg",
      ...palette(base, "cyanotype", "brightness"),
    }),
  },
  {
    id: "riso",
    name: "Riso",
    description: "Pink and blue inks, blue noise grain",
    patch: (base) => ({
      algorithm: "blue-noise",
      ...palette(base, "riso", "brightness"),
    }),
  },
  {
    id: "scanlines",
    name: "Scanlines",
    description: "Green lines lifted by the light, like a CRT",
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

/** The settings a preset gives, from the current ones. */
export function presetSettings(
  preset: Preset,
  settings: EditorSettings,
  source: Size | null,
): EditorSettings {
  const base = presetBase(settings);
  return { ...base, ...preset.patch(base, source) };
}

/** A look the visitor saved, kept in this browser. */
export type SavedPreset = {
  id: string;
  name: string;
  /** The settings, as a share code (without the processing scale). */
  code: string;
};

export const MAX_PRESET_NAME = 40;
export const MAX_SAVED_PRESETS = 24;

/** The share code a saved preset keeps: the look, not the image's scale. */
export function presetCode(settings: EditorSettings): string {
  return encodeSettings({ ...settings, scale: DEFAULT_SETTINGS.scale });
}

/**
 * The settings a saved preset gives, keeping the current processing scale
 * (and the custom palette, unless the preset carries one); null when its
 * code can't be read any more.
 */
export function savedPresetSettings(
  preset: SavedPreset,
  settings: EditorSettings,
): EditorSettings | null {
  const shared = decodeSettings(preset.code);
  if (!shared) return null;
  return {
    ...shared.settings,
    scale: settings.scale,
    color: {
      ...shared.settings.color,
      custom: shared.custom ?? settings.color.custom,
    },
  };
}

/** Saved presets read back from storage, anything malformed dropped. */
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
      .slice(0, MAX_SAVED_PRESETS)
      .map(({ id, name, code }) => ({
        id,
        name: name.slice(0, MAX_PRESET_NAME),
        code,
      }));
  } catch {
    return [];
  }
}
