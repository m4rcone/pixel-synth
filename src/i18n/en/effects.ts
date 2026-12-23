import type { EffectFormat } from "@/lib/effect-guides";
import { EFFECTS } from "@/lib/effects";

/**
 * What the effects' pages share. Each effect's own words are in
 * lib/effect-guides.ts and, translated, in i18n/pt-br/effect-guides.ts.
 */
export const EFFECT_PAGES = {
  index: {
    title: "Photo Effects: Halftone, Riso, ASCII, Pixel Art",
    description:
      "Eight effects for photos and GIFs, and how to make them: halftone, risograph, CMYK, 1-bit, pixel art, ASCII art, engraving and dithered GIF.",
    name: "Effects",
    heading: "Halftone, riso, ASCII and five more effects",
    text: "Each has a page on how to make it, the controls behind it and the files it saves. Any of them opens in the editor on an image of yours.",
    card: {
      title: "Photo effects",
      text: "Halftone, risograph, CMYK, 1-bit, pixel art, ASCII, engraving and GIFs.",
      alt: `${EFFECTS.length} pictures, each made with one of the effects`,
    },
  },

  cardAlt: "A picture made with this effect, and its colors",

  chooseGif: "Choose a GIF",
  chooseImage: "Choose an image",
  openThis: "Open this one",
  note: "It opens in the editor with these settings, and stays on your device.",
  /** The original beside the result: "A lion, before the effect". */
  before: (shows: string) => `${shows}, before the effect`,

  recipes: "Settings to start from",
  useOnImage: "Use on my image",
  useOnGif: "Use on my GIF",

  /** A GIF's page: one animation, dithered both ways. */
  still: {
    title: "Decide whether the dots should move",
    alt: (shows: string, algorithm: string) =>
      `${shows}, in black and white with ${algorithm}`,
    ordered: {
      name: "Bayer 4×4 holds still",
      text: "An ordered dither decides each pixel by its place on a grid. What doesn’t move in the GIF doesn’t move in the dots either.",
    },
    diffused: {
      name: "Floyd–Steinberg shimmers",
      text: "Error diffusion hands what is left over from pixel to pixel, so one change moves the dots of the whole frame. It flickers like old film.",
    },
  },

  files: "Which file to save",
  /** The formats, as the export window names them. */
  formats: {
    png: "PNG",
    svg: "SVG",
    gif: "GIF",
    plates: "Plates",
    text: "Text",
  } satisfies Record<EffectFormat, string> as Record<EffectFormat, string>,

  related: "Go further",
  algorithms: "Algorithms",
  palettes: "Palettes",
  next: "Next effect",
};

export type EffectPagesTexts = typeof EFFECT_PAGES;
