import { ALGORITHMS } from "@/lib/algorithms";
import { EXPORT_FACTORS } from "@/lib/editor/export";
import { MIN_DOT_MM, PRINT_DPI_TARGETS } from "@/lib/editor/print";
import { MAX_IMAGE_SIZE } from "@/lib/editor/resize";
import type { FaqEntry, FaqPart } from "@/lib/faq";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
  type PaletteId,
} from "@/lib/palettes";
import { spellNumberCapital } from "@/lib/spell-number";
import type { StageLookId } from "@/lib/stage";

const ENLARGED = EXPORT_FACTORS.filter((factor) => factor > 1).map(
  (factor) => `×${factor}`,
);

/** "150, 300, 600 or 1200". */
const DPIS = `${PRINT_DPI_TARGETS.slice(0, -1).join(", ")} or ${PRINT_DPI_TARGETS.at(-1)}`;

/** The home page. Links are to English addresses, as everywhere. */
export const HOME = {
  card: {
    title: "Dither, halftone and pixel art, online",
    alt: "A whale crossing a full moon, drawn five ways side by side: in riso inks, halftone dots, engraved lines, ASCII characters and pixels",
  },

  /** What the site is, under the stage's button. */
  intro:
    "PixelSynth is a free dithering editor that runs in your browser. Bring a photo or a GIF, choose how it gets drawn, and save it for a screen or a press. The image never leaves your device.",

  /** The stage's own words; it takes the controls' names from the panel. */
  stage: {
    scene: "A whale crossing in front of a full moon, over the sea",
    headline: "Turn any image into ink, dots, lines, letters or pixels",
    opening: "Turn any image into",
    look: "Look",
    names: {
      ink: "Ink",
      dots: "Dots",
      lines: "Lines",
      letters: "Letters",
      pixels: "Pixels",
    } satisfies Record<StageLookId, string> as Record<StageLookId, string>,
    lines: {
      ink: "Riso blue, pink and black, dithered with Floyd–Steinberg.",
      dots: "A halftone screen of round dots, in navy and orange.",
      lines: "A line screen whose lines rise where the picture is brighter.",
      letters:
        "ASCII characters picked by tone. Type your own words and it draws with those.",
      pixels: "Four colors on a Bayer 4×4 grid, at a quarter of the size.",
    } satisfies Record<StageLookId, string> as Record<StageLookId, string>,
    failed: "That couldn’t be drawn on this page.",
    openLook: "Open this look in the editor",
    opens: "It opens in this look",
    /** Goes on from it, where files can be dropped. */
    dropped: ", and so does one dropped anywhere on the page",
    placeholder: "Type your own words",
    palettes: {
      custom: "Custom",
      gameboy: "Game Boy",
      pico8: "PICO-8",
      "cga-cyan-magenta": "CGA",
    } as Partial<Record<PaletteId, string>>,
  },
  /** A stage slider's way back to where it starts. */
  resetSlider: (label: string) => `Reset ${label.toLowerCase()}`,

  effects: {
    title: "Start from an effect",
    text: "Each has a page on how to make it, with the controls behind it.",
    /** Where there is a pointer. */
    point: "Point at a still picture to see what it was made from.",
  },

  editor: {
    title: "This is the editor",
    picture: (work: string) =>
      `The editor with ${work} open as a red halftone. Its panel lists Looks, Dither, Adjust, Color and Size.`,
    /** What each section of its panel holds. */
    sections: {
      looks:
        "Pixel art, Game Boy and Newsprint to start from, each at its own resolution. Two more spots keep looks of your own.",
      dither: `${ALGORITHMS.length} algorithms. Go down the list with the mouse or the arrow keys and each one shows on your photo before you pick it. The one you pick brings its own controls: dot shape, screen size and angle, characters, how much error it passes on.`,
      adjust:
        "Contrast, brightness and gamma, then a fold with black and white points, saturation, sharpen, noise, blur, edges and invert.",
      color: `1-bit with up to three dot colors, ${PALETTE_PRESETS.length} palettes or your own, CMYK or RGB. From there you can slip the inks out of register, or knock one color out to leave it transparent.`,
      size: "How many pixels the image is dithered at. Also a tile that repeats without a seam, and the width it prints at.",
    },
    /** Where there is a keyboard. */
    hold: "Hold Space to see the original.",
    more: [
      "Every change can be undone, the image can be cropped or turned at any point, and Share has a link that opens ",
      { text: "the editor", href: "/editor" },
      " with your settings, ready for someone else’s image.",
    ] as FaqPart[],
  },

  palettes: {
    title: `${spellNumberCapital(PALETTE_PRESETS.length)} palettes, or any colors you like`,
    presets:
      "The colors of consoles, home computers and print processes, with pages on where they come from and their hex codes to copy.",
    own: `The editor also takes ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors from your image, from a list of hex codes, or from a palette file downloaded from Lospec.`,
  },

  print: {
    title: "One file per ink",
    picture: (work: string) =>
      `${work}, from the gallery, in cyan, magenta, yellow and black halftone dots`,
    plates:
      "Screen printing and risograph need the inks apart. Export as Plates and the editor saves a ZIP with a file for each, all the same size and in register, plus the picture they make together. The files are PNG or SVG, black for film or each in the color of its ink.",
    modes:
      "It works in every color mode. CMYK gives four plates, 1-bit up to three, and a palette one for each color, with the lightest left to the paper.",
    open: "Open this print in the editor",
    /** One of its plates, by the id of its ink. */
    plate: {
      cyan: "Its cyan plate",
      magenta: "Its magenta plate",
      yellow: "Its yellow plate",
      black: "Its black plate",
    } as Record<string, string>,
    dotsPng: "A detail of the print as a PNG: dots built of square pixels",
    dotsSvg: "The same detail as an SVG: dots with smooth outlines",
    edges: {
      title: "Dots with real edges",
      text: "A PNG draws its dots with square pixels. Saved as SVG, a halftone in one ink, CMYK or RGB gets smooth outlines instead, with a layer per ink. They stay sharp at any size, on a poster or under a plotter.",
    },
    width: {
      title: "A width in millimeters",
      text: `Set the width it will print at, in millimeters, centimeters or inches, and the PNGs, plates and SVGs all carry it. Export then offers the enlargements that reach ${DPIS} DPI. If a pixel comes out under ${MIN_DOT_MM} mm, too fine to hold on film or mesh, the panel says so.`,
      riso: [
        "Printing on a riso? Start from the ",
        { text: "Riso palette", href: "/palettes/riso" },
        ": fluorescent pink, blue and black, in the hex codes printers use for those inks.",
      ] as FaqPart[],
    },
  },

  algorithms: {
    title: `${ALGORITHMS.length} algorithms, one face`,
    text: "Dithering decides which pixels get ink, and every algorithm decides differently. Each has a page that shows how it works.",
    open: "Open in the editor",
  },

  /** For search engines: what the app does. */
  features: [
    `${ALGORITHMS.length} dithering algorithms`,
    "Halftone screens in five dot shapes, with adjustable size and angle",
    "CMYK and RGB halftone",
    `${PALETTE_PRESETS.length} palettes, custom palettes and palettes taken from the image`,
    "ASCII art, saved as an image or as text",
    "Animated GIF dithering",
    "A file per ink for screen printing and risograph",
    "SVG export with vector halftone dots",
    "Print size in millimeters, centimeters or inches",
    "Images are processed on the device and never uploaded",
  ],
  browser: "Requires a modern web browser",

  /**
   * The questions. The visible list and the FAQPage structured data are both
   * built from this array, so they can't drift apart.
   */
  faq: [
    {
      question: "What is dithering?",
      answer: [
        "Drawing a picture with fewer colors than it has. The few there are get laid out in dots, and from a distance the eye mixes them back into grays and blends. Newspapers print photos that way, and early computers showed them that way. The ",
        { text: "algorithms", href: "/algorithms" },
        " are different rules for where each dot goes.",
      ],
    },
    {
      question: "Is PixelSynth free?",
      answer: [
        "Yes. There is no account, no watermark and no limit on how much you make.",
      ],
    },
    {
      question: "Are my images uploaded?",
      answer: [
        "No. The editor runs in your browser, so your image goes from your disk to the tab and no further. You can check: open one, turn off your connection and keep working. Plates, SVG and animated GIFs are the exception, since each loads its code the first time you use it. The ",
        { text: "privacy page", href: "/privacy" },
        " lists what the site does count.",
      ],
    },
    {
      question: "Which files can I open and save?",
      answer: [
        `It opens PNG, JPEG, WebP, AVIF, BMP and GIF, and scales anything over ${MAX_IMAGE_SIZE} px down to that. It saves PNG, GIF, SVG, a ZIP with a file per ink and, for ASCII, plain text. PNGs and GIFs can come out enlarged ${ENLARGED.slice(0, -1).join(", ")} or ${ENLARGED.at(-1)}, with every pixel still a sharp square.`,
      ],
    },
    {
      question: "Can I use it for screen printing or risograph?",
      answer: [
        "Yes. Set the width it will print at under Tile and print size, then choose Plates under Export. You get a ZIP with a PNG or an SVG per ink, all the same size and in register. ",
        { text: "CMYK", href: "/effects/cmyk-halftone" },
        " makes four plates. A palette, like the ",
        { text: "riso", href: "/palettes/riso" },
        " one, makes one for each color except the lightest, which is left to the paper.",
      ],
    },
    {
      question: "Can I use it for laser engraving?",
      answer: [
        "Yes. Stay in 1-bit with ",
        { text: "Stucki", href: "/algorithms/stucki" },
        " or ",
        { text: "Atkinson", href: "/algorithms/atkinson" },
        ". Type the width in pixels your engraving needs in Output size, up to the image’s own, and its width in millimeters in Print size. Save the PNG at ×1, not at the larger size Export suggests: it carries that width for the laser software to read. If ×1 isn’t on the list, turn Print size off, save it at ×1 and set the width in the laser software. Turn off the software’s own dithering, or it will dither the dots again.",
      ],
    },
    {
      question: "Can I sell what I make with it?",
      answer: [
        "Yes. PixelSynth claims nothing over your images. The rights to a result follow the picture you started from, so check those when it isn’t yours.",
      ],
    },
    {
      question: "Does it work on a phone?",
      answer: [
        "Yes, in the browser, with the same controls in tabs under the image.",
      ],
    },
  ] as FaqEntry[],
};

export type HomeTexts = typeof HOME;
