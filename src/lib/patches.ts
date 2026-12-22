/**
 * What the site's pictures change from the editor's defaults, a group of
 * settings at a time. The gallery's works, the pages' figures and the home's
 * stage all write their recipes with these. The ones for color take the
 * settings they change: a work opened in the editor keeps the visitor's own
 * custom palette (`presetBase()`).
 */

import {
  DEFAULT_SETTINGS,
  type AsciiSettings,
  type EditorSettings,
  type Filters,
  type ScreenSettings,
} from "@/lib/editor/settings";
import {
  defaultMatch,
  type PaletteId,
  type PaletteMatch,
} from "@/lib/palettes";

export type Patch = Partial<EditorSettings>;

const defaults = DEFAULT_SETTINGS;

export const screen = (patch: Partial<ScreenSettings>) => ({
  screen: { ...defaults.screen, ...patch },
});

export const ascii = (patch: Partial<AsciiSettings>) => ({
  ascii: { ...defaults.ascii, ...patch },
});

export const filters = (patch: Partial<Filters>) => ({
  filters: { ...defaults.filters, ...patch },
});

/** 1-bit in one ink, on a paper of its own. */
export const ink = (color: string, background: string) => ({
  background,
  tones: {
    ...defaults.tones,
    highlights: { ...defaults.tones.highlights, color },
  },
});

/** One of the editor's palettes. */
export const palette = (
  base: EditorSettings,
  id: PaletteId,
  match: PaletteMatch = defaultMatch(id),
) => ({
  color: { ...base.color, mode: "palette" as const, palette: id, match },
});

/** A palette of the picture's own, as the editor's Custom one. */
export const inks = (
  base: EditorSettings,
  custom: readonly string[],
  match: PaletteMatch = "brightness",
) => ({
  color: {
    ...base.color,
    mode: "palette" as const,
    palette: "custom" as const,
    custom: [...custom],
    match,
  },
});

/** A palette taken from the picture. */
export const extracted = (base: EditorSettings, extractCount: number) => ({
  color: {
    ...base.color,
    mode: "palette" as const,
    palette: "extracted" as const,
    match: "color" as const,
    extractCount,
  },
});

/** The process inks, or the three lights. */
export const mode = (base: EditorSettings, mode: "cmyk" | "rgb") => ({
  color: { ...base.color, mode },
});
