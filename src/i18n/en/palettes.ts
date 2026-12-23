import type { FaqEntry } from "@/lib/faq";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
  type PaletteGroup,
  type PaletteId,
} from "@/lib/palettes";

/**
 * The palettes' pages: the library's own, and what the page of each one
 * shares with the others. A palette's own words are in lib/palette-guides.ts
 * and lib/palette-descriptions.ts and, translated, in the files of the same
 * names in i18n/pt-br.
 */
export const PALETTE_PAGES = {
  index: {
    title: "Retro Color Palettes: Game Boy, NES, PICO-8",
    description: `${PALETTE_PRESETS.length} color palettes with their hex codes, and any image dithered to them: Game Boy, NES, PICO-8, CGA, ZX Spectrum, Commodore 64, riso, cyanotype or your own.`,
    name: "Palettes",
    /** What the library is, for search engines. */
    collection: "Color palettes",
    heading: "Color palettes, from Game\u00a0Boy to riso",
    text: `${PALETTE_PRESETS.length} palettes, each with its hex codes and a picture dithered in nothing but them. Use one on an image of yours, or bring your own colors.`,
    open: "Try them on your image",

    filter: "Show palettes",
    all: "All",
    showing: (group: string) => `Showing ${group.toLowerCase()}`,

    groups: {
      "Consoles & computers": {
        name: "Consoles and computers",
        text: "The colors of the machines pixel art comes from, with hex codes from the best-known reference for each.",
      },
      "Print & photo": {
        name: "Print and photo",
        text: "Inks, papers and darkroom tones. They run from dark to light, so they follow the light of a picture and leave out its colors.",
      },
      Dynamic: {
        name: "Your own colors",
        text: `From ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors, taken from your image or picked by you.`,
      },
    } satisfies Record<PaletteGroup, { name: string; text: string }> as Record<
      PaletteGroup,
      { name: string; text: string }
    >,
    /** The two with no fixed colors: they open in the editor. */
    own: {
      extracted:
        "The editor finds the colors that stand for the whole picture. Eight of them here, out of a photo of a hot-air balloon.",
      custom:
        "Pick them one by one, paste hex codes, or open a palette from Lospec or from your own software.",
    } satisfies Partial<Record<PaletteId, string>>,
    /** Their pictures: "Yellow, navy… panels of a balloon, in 8 colors". */
    alt: (shows: string, colors: number) => `${shows}, in ${colors} colors`,

    faq: [
      {
        question: "How do I apply a palette to an image?",
        answer: [
          "Open the image in the editor, choose Palette under Color and pick one from the list. A still image shows each palette as you move down the list, before you choose. Any of the ",
          { text: "dithering algorithms", href: "/algorithms" },
          " works with any palette.",
        ],
      },
      {
        question:
          "What is the difference between matching by color and by brightness?",
        answer: [
          "By color, each part of the image takes the palette color that looks closest. By brightness, the palette is sorted from dark to light and laid over the tones of the image, whatever colors it had: that is how four greens can draw a sunset. Every palette starts on the one that suits it, and Match by changes it.",
        ],
      },
      {
        question: "Can I use a palette from Lospec?",
        answer: [
          "Yes. Pick Custom, then Import, and paste its hex codes or open its file: HEX, GPL, PAL or Paint.NET TXT. The colors are saved in your browser, and a share link carries them too.",
        ],
      },
      {
        question: "Can I take the colors out of a photo?",
        answer: [
          `Yes. Pick From image and choose how many, from ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS}. Edit colors then turns them into a Custom palette, where you can change each one.`,
        ],
      },
    ] as FaqEntry[],

    card: {
      title: "Color palettes",
      text: `${PALETTE_PRESETS.length} of them, with every hex code: consoles, computers, print and photography.`,
      alt: "Four pictures, in the Game Boy, PICO-8, CGA and riso palettes",
    },
  },

  heading: (name: string) => `${name} palette`,
  /** Its page's title, before the site's name. */
  title: (name: string) => `${name} Palette: Hex Codes and Examples`,
  /** What its page is about, for search engines. */
  about: (name: string) => `${name} color palette`,
  card: (name: string, colors: number) => ({
    title: `${name} palette`,
    text: `Its ${colors} colors, with every hex code, and a free editor that dithers images to them.`,
  }),
  cardAlt: "A picture dithered in this palette, over its colors",

  chooseImage: "Choose an image",
  openThis: "Open this one",
  note: "It opens in the editor in these colors, and stays on your device.",

  codes: {
    title: "Hex codes",
    list: (name: string) => `${name} colors`,
    copyAll: (colors: number) => `Copy all ${colors}`,
    copied: (colors: number) => `${colors} hex codes copied`,
    /** Before a file's extension, for a screen reader. */
    download: "Download the",
    help: "Press a color to copy it. The .hex file is Lospec’s format, the .gpl one is for GIMP and Aseprite.",
    /** A color without a name, in the .gpl file. */
    color: (index: number) => `Color ${index}`,
  },

  facts: {
    title: "About these colors",
    year: "Year",
    hardware: "Hardware",
    process: "Process",
    colors: "Colors",
    matchBy: "Match by",
  },

  examples: "The same colors, laid out by four algorithms",
  exampleAlt: (picture: string, algorithm: string) =>
    `${picture}, through ${algorithm}`,
  steps: {
    screen: (name: string) => `How to turn an image into ${name} art`,
    print: (name: string) =>
      `How to give an image a ${name.toLowerCase()} look`,
  },
  works: (name: string) => `Made in ${name} colors`,
  related: "Related palettes",
  next: "Next palette",
};

export type PalettePagesTexts = typeof PALETTE_PAGES;
