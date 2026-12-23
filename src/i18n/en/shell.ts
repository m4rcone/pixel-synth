import { ALGORITHMS } from "@/lib/algorithms";

/**
 * What surrounds every page, drawn by the server: the site's title and
 * description, the footer, the trail of a page, the 404, and the words that
 * pages of different kinds share.
 */
export const SHELL = {
  /** The home's title, used as is (no template applies to it). */
  title: "Online Dithering, Halftone & Pixel Art Tool | PixelSynth",
  description: `Turn a photo or a GIF into halftone dots, riso inks, pixel art or ASCII. A free dithering editor with ${ALGORITHMS.length} algorithms that runs in your browser.`,
  /** An installed app's name. */
  appName: "PixelSynth: dithering, halftone and pixel art",

  skip: "Skip to content",
  breadcrumb: "Breadcrumb",
  home: "Home",
  newTab: "(opens in a new tab)",
  questions: "Questions",
  colors: (count: number) => `${count} colors`,

  /** Who made an algorithm, from the catalog's own words. */
  author: (author: string) => author.replace(" & ", " and "),
  /** The picture the algorithms are compared on, through one of them. */
  specimen: (algorithm: string, palette: string | null) =>
    `A marble bust, turned three quarters, through ${algorithm} ${palette ? `in the ${palette} palette` : "in white on black"}`,

  footer: {
    title: "Now try your own image",
    openEditor: "Open the editor",
    promise:
      "Free, with no account and no watermark. The image never leaves your device.",
    map: "Site map",
    editor: "Editor",
    sampleImage: "Try a sample image",
    sampleGif: "Try a sample GIF",
    gallery: "Gallery",
    effects: "Effects",
    library: "Library",
    algorithms: "Algorithms",
    palettes: "Palettes",
    countAlgorithms: (count: number) => `${count} algorithms`,
    countPalettes: (count: number) => `${count} palettes`,
    about: "About",
    source: "Source on GitHub",
    idea: "Suggest a feature",
    bug: "Report a bug",
    privacy: "Privacy",
  },

  /** The editor's address, for search engines and other sites. */
  editorPage: {
    title: "Dithering Editor",
    description: `Open a photo or GIF and dither it in your browser: ${ALGORITHMS.length} algorithms, retro palettes, CMYK, filters and PNG or GIF export. Nothing is uploaded.`,
    name: "PixelSynth Editor",
    card: {
      title: "Dither any image",
      text: `Open a photo or GIF, pick one of ${ALGORITHMS.length} algorithms, export PNG or GIF. Nothing leaves your device.`,
      alt: "Four pictures made with the PixelSynth editor: a tiger in 1-bit, a car in CMYK dots, a cat in Game Boy greens and a flower in characters",
    },
  },

  notFound: {
    title: "Page not found",
    heading: "This page doesn’t exist",
    text: "The address may be mistyped, or the page may have moved.",
    home: "Go to the home page",
    editor: "Open the editor",
    /** Under the picture; `words` is what it is written with. */
    picture: (words: string) =>
      `The number up there is the editor’s ASCII, writing “${words}” over and over.`,
    ascii: "Draw a picture with your own words",
  },
};

export type ShellTexts = typeof SHELL;
