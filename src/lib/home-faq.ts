import { EXPORT_FACTORS } from "@/lib/editor/export";
import { MAX_IMAGE_SIZE } from "@/lib/editor/resize";
import type { FaqEntry } from "@/lib/faq";

const ENLARGED = EXPORT_FACTORS.filter((factor) => factor > 1).map(
  (factor) => `×${factor}`,
);

/**
 * The home's questions. The visible list and the FAQPage structured data are
 * both built from this array, so they can't drift apart.
 */
export const HOME_FAQ: FaqEntry[] = [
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
];
