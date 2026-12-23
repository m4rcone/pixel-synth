import { siteConfig } from "@/lib/site-config";
import type { SourceSite, WorkGuide } from "@/lib/work-guides";
import { WORKS } from "@/lib/works";

/**
 * The gallery's pages: its wall, and what the page of each work shares with
 * the others. A work's own words are in lib/work-guides.ts and, translated,
 * in i18n/pt-br/works.ts.
 */
export const GALLERY_PAGES = {
  index: {
    title: "Dithered Art Gallery: Halftone, Riso & ASCII",
    description: `${WORKS.length} pictures made in the PixelSynth editor: halftone, risograph, CMYK, pixel art, ASCII and more. See what each was made from and open it with its settings.`,
    name: "Gallery",
    heading: "Gallery",
    /** The one in the middle is for those with a pointer. */
    text: {
      before: `${WORKS.length} pictures, all made with the editor.`,
      point: "Point at a still one to see what it was made from.",
      after:
        "Each has a page with its settings, and opens in the editor ready to change.",
    },

    filter: "Show works by effect",
    all: "All",
    showing: (count: number, effect: string) =>
      `Showing ${count} works: ${effect}`,
    works: "Works",
    /** The last place on the wall. */
    yours: "This place is for one of yours",

    sources: {
      title: "Where the pictures come from",
      text: (made: number) =>
        `${made} of them started as 3D scenes built for ${siteConfig.name}, many with models that Poly Haven gives away. The others are photographs in the public domain or under CC0, from NASA, The Met, Wikimedia Commons, StockSnap and rawpixel. Every page credits its picture, with a link to the original where there is one.`,
    },

    card: {
      title: "Gallery",
      text: `${WORKS.length} pictures made with the editor. Open any of them with its settings.`,
      alt: "Four pictures from the PixelSynth gallery",
    },
  },

  /** A work's page's title, before the site's name. */
  title: (title: string, effect: string) =>
    `${title}: ${effect.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())} and Its Settings`,
  description: (alt: string) => `${alt}. With the original and every setting.`,
  cardAlt: "A picture from the PixelSynth gallery and its colors",
  /** Who made a picture, and what this site did to it. */
  credit: (by: string) => `${by}, dithered with ${siteConfig.name}`,

  /** The original in the viewer: "A lion, before the effect". */
  before: (shows: string) => `${shows}, before the effect`,
  works: "Works",
  previous: (title: string) => `Previous work: ${title}`,
  next: (title: string) => `Next work: ${title}`,

  open: "Open in the editor",
  useOnImage: "Use on my image",
  useOnGif: "Use on my GIF",
  download: (format: string) => `Download ${format}`,

  how: "How to do this with an image of yours:",
  source: "Source:",
  /** Before the source of a picture that has a longer title. */
  from: (title: string) => `“${title}”, from`,
  and: "and",
  /** The sites they come from, with a model's name or a picture's number. */
  sources: {
    polyHaven: (model) => `${model}, a 3D model from Poly Haven`,
    met: (id) => `The Met, ${id}`,
    nasa: (id) => `NASA Image Library, ${id}`,
    commons: () => "Wikimedia Commons",
    stocksnap: () => "StockSnap",
    rawpixel: () => "rawpixel",
  } as Record<SourceSite, (name: string) => string>,
  licenses: {
    CC0: "CC0",
    "Public domain": "Public domain",
  } satisfies Record<NonNullable<WorkGuide["license"]>, string> as Record<
    NonNullable<WorkGuide["license"]>,
    string
  >,
};

export type GalleryPagesTexts = typeof GALLERY_PAGES;
