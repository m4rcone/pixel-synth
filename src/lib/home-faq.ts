import { EXPORT_FACTORS } from "@/lib/editor/export";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import type { FaqEntry } from "@/lib/faq";
import { MAX_PALETTE_COLORS, MIN_PALETTE_COLORS } from "@/lib/palettes";

/**
 * The landing page FAQ. The visible list and the FAQPage structured data are
 * both built from this array, so they can't drift apart.
 */
export const HOME_FAQ: FaqEntry[] = [
  {
    question: "What is dithering?",
    answer: [
      "A way to show more tones than a palette has by arranging its colors in patterns of dots, so the eye blends them.",
    ],
  },
  {
    question: "Is it free and private?",
    answer: [
      "Yes. No account, no watermark, no usage limits, and every pixel is processed in your browser: your images never leave your device. The anonymous page-view counter never sees them; the ",
      { text: "privacy page", href: "/privacy" },
      " has the details.",
    ],
  },
  {
    question: "Which algorithm should I use?",
    answer: [
      { text: "Floyd–Steinberg", href: "/algorithms/floyd-steinberg" },
      " for detail, ",
      { text: "Atkinson", href: "/algorithms/atkinson" },
      " for crisp retro highlights, ",
      { text: "Bayer", href: "/algorithms/bayer-8-8" },
      " for a regular pattern, ",
      { text: "Blue Noise", href: "/algorithms/blue-noise" },
      " for a smooth grain.",
    ],
  },
  {
    question: "How do I make Game Boy style images?",
    answer: [
      "Choose the ",
      { text: "Game Boy palette", href: "/palettes/game-boy" },
      ", or apply the ",
      { text: "pixel art preset", href: PIXEL_ART_LINK },
      " and switch its palette to Game Boy.",
    ],
  },
  {
    question: "Can I use my own palette, like one from Lospec?",
    answer: [
      "Yes. Choose the ",
      { text: "Custom palette", href: "/palettes#palette-custom" },
      ` and press Import: paste hex codes, or open a palette file downloaded from Lospec (HEX, GPL, PAL or Paint.NET TXT). It takes ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors.`,
    ],
  },
  {
    question: "Can I use it for album covers, posters or social posts?",
    answer: [
      `Yes. Export PNGs up to ×${EXPORT_FACTORS.at(-1)}, enlarged without smoothing, so the dots stay crisp at any size. In 1-bit mode, give the dots up to three colors and make the background transparent to lay the dither over other artwork.`,
    ],
  },
  {
    question: "Can I use it for laser engraving?",
    answer: [
      "Yes. Stay in 1-bit, pick ",
      { text: "Atkinson", href: "/algorithms/atkinson" },
      " or ",
      { text: "Floyd–Steinberg", href: "/algorithms/floyd-steinberg" },
      ", set the output size to the width in pixels your engraving needs (up to the image’s own width) and its printed width under Print size, then save the PNG at ×1: the file carries that size for your laser software to read. Turn off the software’s own dithering.",
    ],
  },
  {
    question: "Can I use it for screen printing or risograph?",
    answer: [
      "Yes. In the Export dialog, Plates saves a ZIP with one file per ink and the image they print together, all the same size and in register, as PNGs or SVGs. CMYK splits into the four process inks; a palette into a plate per color, with the lightest left as the paper unless you ask for its plate too. Give the image a print size first and every file carries it. ",
      { text: "The Great Wave", href: "/editor?work=the-great-wave" },
      " from the gallery opens in CMYK, ready to try.",
    ],
  },
  {
    question: "Can I sell what I make with it?",
    answer: [
      "Yes. There is no watermark and no account, and the site claims nothing over what you make. The rights to a result follow the image you started from, so check those when it isn’t yours. The works in the ",
      { text: "gallery", href: "/gallery" },
      " are in the public domain or released under CC0.",
    ],
  },
  {
    question: "Does it work offline?",
    answer: [
      "Opening the site needs a connection. With an image open, though, dithering it and saving a PNG or a GIF keep working if the connection drops, since every pixel is processed in your browser. Plates and SVG load their code the first time you save one, so they need a connection that once.",
    ],
  },
];
