import type { PALETTE_PRESETS } from "./palettes";

type PresetId = (typeof PALETTE_PRESETS)[number]["id"];

/**
 * What each preset palette is, in a sentence or two: the text of its card on
 * the palette pages. Kept apart from `palettes.ts`, which the editor and its
 * render worker load for the colors: neither has a use for the prose.
 */
const PALETTE_DESCRIPTIONS: Record<PresetId, string> = {
  gameboy:
    "The four greens of the original 1989 handheld’s screen. Any image stays readable, because tones map by brightness.",
  "gameboy-pocket":
    "The four shades of the 1996 Game Boy Pocket, much grayer than the original’s green screen.",
  pico8:
    "The 16 colors of the PICO-8 fantasy console, a staple of indie pixel art.",
  "apple-ii":
    "The six colors of the Apple II’s high-resolution mode (1977): black, white, green, purple, orange and blue.",
  "cga-cyan-magenta":
    "IBM PC CGA palette 1 at high intensity (1981): the look of early DOS games.",
  "cga-green-red":
    "CGA palette 0 at high intensity: green, red and yellow on black.",
  ega: "The 16 default colors of the IBM EGA adapter (1984).",
  "zx-spectrum":
    "The Sinclair ZX Spectrum’s 8 normal and 7 bright colors (black appears once).",
  c64: "The Commodore 64’s 16 colors in the “Pepto” calibration widely used by emulators.",
  msx: "The 15 colors of the TI TMS9918 video chip in MSX computers (1983), converted from the chip’s datasheet.",
  nes: "The 54 colors of the Nintendo Entertainment System. The console made them as a TV signal, so there is no official RGB set: these follow a common NTSC approximation.",
  "grayscale-4": "Black, two grays and white: the next step after 1-bit.",
  newsprint:
    "Ink on yellowed newsprint. Still 1-bit, without pure black or white.",
  sepia: "Four tones of darkroom sepia toning, from deep brown to paper.",
  cyanotype: "Prussian blue on paper, from the photographic process of 1842.",
  riso: "Official Riso Fluorescent Pink and Blue inks plus black, printed on paper.",
  pixelsynth:
    "PixelSynth’s own colors: screen black, three scan blues and the reticle yellow, which only lands on warm tones.",
};

/** The description of the preset `id` (none for an id that is not one). */
export function paletteDescription(id: string): string {
  return (PALETTE_DESCRIPTIONS as Record<string, string>)[id] ?? "";
}
