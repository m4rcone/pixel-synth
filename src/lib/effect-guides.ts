/**
 * The words of the effects' pages, and which pictures go with them. Every
 * control is named as the editor's panel names it, and the numbers that are
 * the editor's come from its own limits, so a change there reaches the copy.
 * The words are here in English; i18n/pt-br/effect-guides.ts has them in
 * Portuguese, over the same pictures and formats. Unit tests check the
 * works, the figures, the lengths and that the two say the same things.
 */

import type { AlgorithmId } from "@/lib/algorithms";
import { ALGORITHMS } from "@/lib/algorithms";
import type { Focus } from "@/components/crisp-picture";
import type { Locale } from "@/i18n/locale";
import { EFFECT_WORDS as WORDS_PT_BR } from "@/i18n/pt-br/effect-guides";
import {
  MAX_ANIMATION_FRAMES,
  MAX_ANIMATION_PIXELS,
} from "@/lib/editor/animation-limits";
import {
  ASCII_CELL,
  ASCII_LIMITS,
  MISREGISTER_LIMITS,
  SCREEN_LIMITS,
} from "@/lib/editor/settings";
import type { EffectId } from "@/lib/effects";
import type { FaqEntry, FaqPart } from "@/lib/faq";
import type { EffectFigureId, PresetId } from "@/lib/figures";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";

export type EffectRecipe = {
  /** The figure made with it, whose settings the page lists. */
  figure: EffectFigureId;
  name: string;
  text: string;
};

/** What the export window saves, by the names i18n gives them. */
export type EffectFormat = "png" | "svg" | "gif" | "plates" | "text";

export type EffectFile = {
  /** What it is for. */
  use: string;
  save: EffectFormat;
  text: string;
};

export type EffectGuide = {
  /** For search results, before the site's name. */
  title: string;
  description: string;
  /** What the editor sets for it, in a line. */
  line: string;
  heading: string;
  lead: string;
  /** The gallery's work it opens with, and where a crop of it centers. */
  cover: {
    work: string;
    focus?: Focus;
    /** Its dots are large enough to draw at half their size on a phone. */
    fine?: boolean;
    /** How much of the original shows at first, in percent (half of it). */
    split?: number;
  };
  /** Settings to start from. A GIF's page compares two algorithms instead. */
  recipes: EffectRecipe[];
  stepsTitle: string;
  steps: { title: string; text: string }[];
  files: EffectFile[];
  /** Over the gallery's other works made with it. */
  worksTitle: string;
  faq: FaqEntry[];
  algorithms: AlgorithmId[];
  palettes: PresetId[];
};

/** What a language writes of a guide: all of it but the choices behind it. */
export type EffectWords = Omit<
  EffectGuide,
  "cover" | "recipes" | "files" | "algorithms" | "palettes"
> & {
  /** In the guide's order, which has their figures. */
  recipes: Omit<EffectRecipe, "figure">[];
  /** In the guide's order, which has their formats. */
  files: Omit<EffectFile, "save">[];
};

const { min: SCREEN_MIN, max: SCREEN_MAX } = SCREEN_LIMITS.size;
const SLIP = MISREGISTER_LIMITS.max;
const CHARACTER = {
  min: ASCII_CELL.height * ASCII_LIMITS.size.min,
  max: ASCII_CELL.height * ASCII_LIMITS.size.max,
};

const algorithm = (slug: AlgorithmId, text: string): FaqPart => ({
  text,
  href: `/algorithms/${slug}`,
});

export const EFFECT_GUIDES: Record<EffectId, EffectGuide> = {
  halftone: {
    title: "Halftone Effect Online: Photo to PNG or SVG",
    description:
      "Turn a photo into a halftone in your browser. Set dot size, angle and shape, choose the ink and the paper, and save a PNG, a vector SVG or a plate for print.",
    line: `Round, ellipse, square, diamond or cross dots, ${SCREEN_MIN} to ${SCREEN_MAX} pixels apart.`,
    heading: "Turn a photo into halftone dots",
    lead: "A halftone prints every gray with a single ink: large dots where the photo is dark, small ones where it is light. Set the distance between the dots, their angle and their shape, then pick the ink and the paper.",
    cover: { work: "free-flight", focus: { x: 0.55, y: 0.1 }, fine: true },
    recipes: [
      {
        figure: "halftone-newsprint",
        name: "Newsprint",
        text: "This one ships with the editor, as a button under Looks. Small round dots at 45°, near black on warm paper, with some contrast added so the whites open up.",
      },
      {
        figure: "halftone-big-dots",
        name: "Big dots, two colors",
        text: "Eleven pixels from dot to dot leaves a portrait with little more than its light and shadow. It reads best large, on a cover or a poster.",
      },
      {
        figure: "halftone-crosses",
        name: "Crosses",
        text: "Dot shape has five options, and the cross is the one that looks woven. At 0° the grid lines up with the edges of the picture.",
      },
    ],
    stepsTitle: "How to make a halftone",
    steps: [
      {
        title: "Open a photo",
        text: "Choose a file, paste it, or drop it on the page. Strong light and a plain background give the cleanest dots.",
      },
      {
        title: "Set Algorithm to Halftone",
        text: "It is in the list under Dither. As you move through the list, each algorithm shows on your photo.",
      },
      {
        title: "Shape the screen",
        text: `Screen size is the distance between dots, from ${SCREEN_MIN} to ${SCREEN_MAX} px. Screen angle turns the grid, and at 45° the eye notices it least. Dot shape goes from round to cross.`,
      },
      {
        title: "Clean up the tones",
        text: "Under Adjust, more Contrast shrinks the dots in the lights and fills in the shadows. Small moves change a halftone a lot.",
      },
      {
        title: "Pick the ink and the paper",
        text: "Under Color, Dots is the ink and Background the paper. Check Transparent to save the dots alone.",
      },
    ],
    files: [
      {
        use: "Posts, slides, web pages",
        save: "png",
        text: "Enlarged ×2, ×4 or ×8 without smoothing, so every dot keeps its edge.",
      },
      {
        use: "Posters, stickers, cutting",
        save: "svg",
        text: "The dots become smooth outlines, sharp at any size. That needs a look with one dot color, CMYK or RGB.",
      },
      {
        use: "Screen printing",
        save: "plates",
        text: "Give it a Print size first, and the panel reads the screen in LPI. The plate comes out in black, for film.",
      },
    ],
    worksTitle: "More halftones",
    faq: [
      {
        question: "What is a halftone?",
        answer: [
          "A way to print grays with one ink. The picture becomes a grid of dots, small in the light areas and large in the dark ones, and from a distance the eye mixes them with the paper. Newspapers have printed photographs this way since the 1880s. ",
          algorithm("halftone", "How the Halftone algorithm works"),
          ".",
        ],
      },
      {
        question: "How do I make the dots larger?",
        answer: [
          `Raise Screen size, which goes up to ${SCREEN_MAX} px. Lowering Output size does it too: the photo is dithered with fewer pixels, so every dot takes up more of the picture.`,
        ],
      },
      {
        question: "Can I get the halftone as a vector file?",
        answer: [
          "Yes. Export as SVG and the dots are smooth shapes, in a layer per ink. That covers looks with one dot color, CMYK and RGB. With a palette, or with two or three dot colors, the SVG draws every pixel as a square instead.",
        ],
      },
      {
        question: "Which screen angle should I use?",
        answer: [
          "45° for a single ink. At 0° or 90° the rows are easier to see, which can be what you want. In CMYK the editor gives each ink an angle of its own.",
        ],
      },
      {
        question: "Can I set the screen in lines per inch?",
        answer: [
          "Turn on Print size, under Size, and type the width it will print at. The panel then shows the LPI that your Screen size gives at that width. Move Screen size until it reads the number your printer asked for.",
        ],
      },
    ],
    algorithms: ["halftone", "clustered-dot-halftone-ordered", "line-screen"],
    palettes: ["newsprint", "riso", "cyanotype"],
  },

  risograph: {
    title: "Risograph Effect Online: Riso Look for Photos",
    description:
      "Give a photo the look of a risograph print. Dither it to fluorescent pink, blue and black or to your own inks, slip the plates, and export a file per ink.",
    line: "A few flat inks, and a slider to slip them out of register.",
    heading: "Make a photo look riso printed",
    lead: "A risograph lays down one bright ink at a time, and the paper never lands in quite the same place twice. Dither a photo to two, three or four inks, then slip them a few pixels apart.",
    cover: { work: "gazanias" },
    recipes: [
      {
        figure: "risograph-misregistered",
        name: "Out of register",
        text: "The Riso palette, the grain of Floyd–Steinberg and a Misregistration of 3 px. Where two inks overlap they darken each other, and where they part the paper shows.",
      },
      {
        figure: "risograph-screen",
        name: "Four colors of your own",
        text: "Navy, coral, amber and cream as a Custom palette, matched by brightness. Only the light of the photo counts, so any snapshot can take the colors of your poster.",
      },
      {
        figure: "risograph-two-inks",
        name: "Two inks and the paper",
        text: "Green and pink over cream, dithered with Atkinson. Exported as Plates, each ink gets a file of its own, one for each pass through the machine.",
      },
    ],
    stepsTitle: "How to get the riso look",
    steps: [
      {
        title: "Choose the inks",
        text: "Under Color, pick Palette and then Riso pink & blue: fluorescent pink, blue and black on off-white paper. For the inks your printer stocks, pick Custom and enter their hex codes.",
      },
      {
        title: "Decide how they match",
        text: "Match by Brightness runs the inks from the shadows to the lights, whatever colors the photo had. Match by Color gives each area the nearest ink.",
      },
      {
        title: "Choose the grain",
        text: "Floyd–Steinberg and Blue Noise look like a fine grain, Halftone like a grid of dots.",
      },
      {
        title: "Slip the plates",
        text: `Misregistration moves every ink up to ${SLIP} px off its place, each in a direction of its own. Reroll draws other directions.`,
      },
    ],
    files: [
      {
        use: "A risograph",
        save: "plates",
        text: "One file per ink, in black, with the lightest color left to the paper. They come out in register, because the press adds a slip of its own.",
      },
      {
        use: "Posts and mockups",
        save: "png",
        text: "The picture as you see it, with the inks where you slipped them.",
      },
      {
        use: "Large prints",
        save: "svg",
        text: "A layer per color, every pixel a sharp square, all in register.",
      },
    ],
    worksTitle: "More in a few inks",
    faq: [
      {
        question: "Can I print the result on a real risograph?",
        answer: [
          "Yes. Export as Plates and you get a ZIP with a PNG or an SVG for each ink, all the same size. In black, each one is what the machine needs to burn that ink’s master. Set a Print size before exporting and the files open at that width.",
        ],
      },
      {
        question: "Are these the real Riso ink colors?",
        answer: [
          "The pink (#FF48B0) and the blue (#0078BF) of the ",
          { text: "Riso palette", href: "/palettes/riso" },
          " are the screen values printers use for Riso’s Fluorescent Pink and Blue inks. The pink on paper is brighter than any screen can show, so expect a stronger print.",
        ],
      },
      {
        question: "How many inks can I use?",
        answer: [
          `A Custom palette takes ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors. On a riso every ink is another pass through the machine, so two or three plus the paper is usual.`,
        ],
      },
      {
        question: "Do the inks mix where they overlap?",
        answer: [
          "They do with Misregistration: where two inks meet, they darken each other like transparent ink. In register every pixel belongs to a single ink, and the dots do the mixing from a distance.",
        ],
      },
    ],
    algorithms: ["blue-noise", "floyd-steinberg", "halftone"],
    palettes: ["riso", "newsprint", "cyanotype"],
  },

  "cmyk-halftone": {
    title: "CMYK Halftone Effect & Color Separation",
    description:
      "Split a photo into cyan, magenta, yellow and black halftone screens, each at its own angle. Set the dot size, shift the plates and export a file per ink.",
    line: "Four inks, each screened at its own angle, with a file of each for the press.",
    heading: "Turn a photo into a CMYK halftone",
    lead: "Cyan, magenta, yellow and black, each in dots at an angle of its own, printed over one another on white. Magazines and billboards are made this way. Here the dots can be as large as you like, and every ink can leave as a file.",
    cover: { work: "v8", focus: { x: 0.95 }, fine: true },
    recipes: [
      {
        figure: "cmyk-rosettes",
        name: "Rosettes up close",
        text: "Dots 14 px apart, large enough to count. The four grids cross at different angles, and the small flowers they draw are called rosettes.",
      },
      {
        figure: "cmyk-misregistered",
        name: "Slipped plates",
        text: "Misregistration moves each ink 4 px off its place, like a comic printed in a hurry. The edges come apart into cyan, magenta and yellow.",
      },
      {
        figure: "cmyk-lines",
        name: "Lines for dots",
        text: "The same four inks through Line Screen. The lines of each one run at its own angle and weave together like cloth.",
      },
    ],
    stepsTitle: "How to make a CMYK halftone",
    steps: [
      {
        title: "Set Color to CMYK",
        text: "The photo is separated into four inks, and each one is dithered by itself.",
      },
      {
        title: "Set Algorithm to Halftone",
        text: "Cyan is screened at 15°, magenta at 75°, yellow at 0° and black at 45°, so the grids never fall on top of each other.",
      },
      {
        title: "Size the dots",
        text: `Screen size goes from ${SCREEN_MIN} to ${SCREEN_MAX} px. Around 6 px it reads as a printed page, past 12 px as a blown-up comic.`,
      },
      {
        title: "Balance the black",
        text: "Black ink sets how much of the gray shared by the other three prints in black. At 0% there is no black at all, and the shadows are a mix of colors.",
      },
    ],
    files: [
      {
        use: "Screen printing",
        save: "plates",
        text: "Four files the same size and in register, in black for film or each in the color of its ink, plus the print they make together.",
      },
      {
        use: "Posters and shirts",
        save: "svg",
        text: "A layer per ink, with the dots of a halftone as smooth outlines.",
      },
      {
        use: "Posts, slides, web pages",
        save: "png",
        text: "Enlarged ×2, ×4 or ×8 without smoothing.",
      },
    ],
    worksTitle: "More in process inks",
    faq: [
      {
        question: "Which angle does each ink use?",
        answer: [
          "Cyan 15°, magenta 75°, yellow 0° and black 45°, the traditional set. The three strongest inks sit 30° apart, which keeps the pattern they make together small.",
        ],
      },
      {
        question: "Can I export the color separations?",
        answer: [
          "Yes. Choose Plates in the export window and you get a ZIP with a PNG or an SVG for cyan, magenta, yellow and black. Black files suit film, and the ones in color show what each ink adds.",
        ],
      },
      {
        question: "Does it use a color profile?",
        answer: [
          "No. The separation is a formula, with the amount of black up to you, and the files are RGB. That gives you the look of process printing and plates you can print. For a job that has to match a proof, separate the photo in your layout software.",
        ],
      },
      {
        question: "Does CMYK need halftone dots?",
        answer: [
          "No, every algorithm works with the four inks. ",
          algorithm("floyd-steinberg", "Floyd–Steinberg"),
          " turns them into a fine colored grain, and ",
          algorithm("ascii", "ASCII"),
          " writes the picture four times, once in each ink.",
        ],
      },
    ],
    algorithms: ["halftone", "line-screen", "floyd-steinberg"],
    palettes: ["riso", "newsprint", "pico8"],
  },

  "1-bit": {
    title: "1-Bit Image Converter & Dithering Online",
    description: `Turn any image into 1-bit: two colors, every pixel on or off. ${ALGORITHMS.length} dithering algorithms, any ink on any paper, and PNG files with one bit per pixel.`,
    line: `Every pixel on or off, with ${ALGORITHMS.length} ways to decide which.`,
    heading: "Turn an image into 1-bit",
    lead: `One bit per pixel leaves two choices, on or off. Dithering spreads them so the eye still sees the grays in between. The editor has ${ALGORITHMS.length} ways to do it, and both colors are yours to pick.`,
    cover: { work: "tiger", focus: { y: 0.6 } },
    recipes: [
      {
        figure: "1-bit-classic-mac",
        name: "Classic Mac",
        text: "Atkinson, written by Bill Atkinson at Apple for the Macintosh. It drops a quarter of the error on purpose, so the lights go clean white and the darks solid black.",
      },
      {
        figure: "1-bit-stencil",
        name: "Stencil",
        text: "No dithering at all. With Algorithm on None, Threshold alone decides which grays turn black. Two flat shapes, good for a sticker or a linocut.",
      },
      {
        figure: "1-bit-bayer",
        name: "A sky in Bayer",
        text: "Bayer 8×8 at 200 × 250 pixels, amber on indigo. The pattern repeats every eight pixels, so a smooth sky turns into bands of regular texture.",
      },
    ],
    stepsTitle: "How to make a 1-bit image",
    steps: [
      {
        title: "Open an image",
        text: "It opens in 1-bit already: Floyd–Steinberg, white dots on black.",
      },
      {
        title: "Go through the algorithms",
        text: "Each one shows on your image as you point at it in the list. Error diffusion gives a fine grain, Ordered a regular pattern, Noise-based a rougher one.",
      },
      {
        title: "Set the size in pixels",
        text: "Lower Output size for fewer, larger pixels. It takes an exact width too.",
      },
      {
        title: "Balance the two",
        text: "Contrast and Threshold decide how much goes dark. Linear light, under More options, keeps the midtones as bright as they were.",
      },
      {
        title: "Pick the colors",
        text: "Under Color, Dots and Background take any color, and the background can be transparent.",
      },
    ],
    files: [
      {
        use: "E-ink, receipts, LED panels",
        save: "png",
        text: "Type the width of the display or the print head in Output size and export at ×1: one pixel, one dot.",
      },
      {
        use: "Laser engraving",
        save: "png",
        text: "Set a Print size and export at ×1: laser software opens it at that width, one pixel per dot.",
      },
      {
        use: "Stickers and shirts",
        save: "svg",
        text: "With Transparent checked, only the ink is saved, ready to print on any color.",
      },
    ],
    worksTitle: "More in 1-bit",
    faq: [
      {
        question: "What does 1-bit mean?",
        answer: [
          "Each pixel is stored in a single bit, so it can only be one of two colors. Early computer screens, fax machines and receipt printers work that way, and dithering is how they show a photograph.",
        ],
      },
      {
        question: "Which algorithm is best for 1-bit?",
        answer: [
          algorithm("floyd-steinberg", "Floyd–Steinberg"),
          " suits most photos. ",
          algorithm("atkinson", "Atkinson"),
          " gives more contrast, ",
          algorithm("bayer-4-4", "Bayer"),
          " a pattern you can see, and ",
          algorithm("blue-noise", "Blue Noise"),
          " an even grain. The list previews them all on your image, so compare before you choose.",
        ],
      },
      {
        question: "Does the PNG really have one bit per pixel?",
        answer: [
          "Yes, when the result has two colors. PNGs are saved with a palette and with the fewest bits that fit it, so the files are small too.",
        ],
      },
      {
        question: "Can I use more than one ink?",
        answer: [
          "Dot colors goes up to three. Each one takes the highlights, the midtones or the shadows, over the same background.",
        ],
      },
    ],
    algorithms: ["floyd-steinberg", "atkinson", "bayer-8-8"],
    palettes: ["gameboy-pocket", "grayscale-4", "cyanotype"],
  },

  "pixel-art": {
    title: "Image to Pixel Art Converter, Free Online",
    description:
      "Turn a photo into pixel art in your browser. Set the size in pixels, use PICO-8, Game Boy, NES or your own colors, and export every pixel as a clean square.",
    line: "Fewer, larger pixels in the colors of a console.",
    heading: "Turn a photo into pixel art",
    lead: "Pixel art from a photo comes down to two decisions: how many pixels, and which colors. Set both here, with the palettes of old consoles and computers at hand, and save every pixel as a clean square.",
    cover: { work: "mount-fuji", focus: { x: 0.45, y: 1 } },
    recipes: [
      {
        figure: "pixel-art-game-boy",
        name: "Game Boy",
        text: "A button under Looks: about as many pixels as the console’s screen, in its four greens, with the checkered shading of Bayer 4×4.",
      },
      {
        figure: "pixel-art-pico-8",
        name: "PICO-8, 100 pixels wide",
        text: "Each area takes the nearest of the console’s sixteen colors, and Bayer 4×4 fills in the shades between them. At this size a flower still holds together.",
      },
      {
        figure: "pixel-art-own-colors",
        name: "Its own eight colors",
        text: "From image takes the palette out of the photo, eight colors here. With Algorithm on None every pixel gets the nearest one, so the areas stay flat and the edges hard.",
      },
    ],
    stepsTitle: "How to turn a photo into pixel art",
    steps: [
      {
        title: "Crop to the subject",
        text: "A small picture has no room for the background. Crop and rotate is in the menu under the file’s name.",
      },
      {
        title: "Press Pixel art, under Looks",
        text: "It sets the PICO-8 palette, a small pattern and about 128 × 96 pixels.",
      },
      {
        title: "Change the size",
        text: "Type a width in Output size. Start around 160 pixels and go down until the subject begins to break up.",
      },
      {
        title: "Change the colors",
        text: `Under Color there are ${PALETTE_PRESETS.length} palettes, From image, and Custom, which also reads palettes downloaded from Lospec.`,
      },
      {
        title: "Pattern or flat",
        text: "Bayer 2×2 and 4×4 give the checkered shading of old games. None keeps every area flat.",
      },
    ],
    files: [
      {
        use: "Avatars and posts",
        save: "png",
        text: "At ×8 each pixel becomes a square of 8, so a small picture fills a post and stays sharp.",
      },
      {
        use: "Games and sprites",
        save: "png",
        text: "At ×1 it is saved at its real size, with a palette of the colors it uses.",
      },
      {
        use: "Animations",
        save: "gif",
        text: "Open a GIF and every frame comes out in the same colors.",
      },
    ],
    worksTitle: "More pixel art",
    faq: [
      {
        question: "What size should pixel art be?",
        answer: [
          "The Game Boy’s screen has 160 × 144 pixels, the NES draws 256 × 240 and PICO-8 128 × 128. A portrait or an object reads well from about 100 pixels wide, a landscape needs more.",
        ],
      },
      {
        question: "Can I use my own palette?",
        answer: [
          `Yes. A Custom palette takes ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors: type or paste hex codes, or import a HEX, GPL, PAL or Paint.NET file, the formats Lospec offers.`,
        ],
      },
      {
        question: "Will it look drawn by hand?",
        answer: [
          "It will look like a photo at the size and in the colors of pixel art. If you want the lines of a drawing, export at ×1 and finish it in a pixel editor: the grid and the palette are already right.",
        ],
      },
      {
        question: "Why does my pixel art look blurry in other apps?",
        answer: [
          "Many viewers smooth small images when they enlarge them. Export at ×4 or ×8 and each pixel is saved as a block, with nothing left to smooth.",
        ],
      },
    ],
    algorithms: ["bayer-2-2", "bayer-4-4", "yliluoma"],
    palettes: ["pico8", "gameboy", "nes"],
  },

  "ascii-art": {
    title: "Image to ASCII Art: Letters, Words & Blocks",
    description:
      "Turn an image into ASCII art with letters, digits, blocks or a text of your own that repeats across it. Copy it as text or save a PNG, an SVG or a GIF.",
    line: "Characters picked by how dark they print, or a text of yours that repeats.",
    heading: "Turn an image into ASCII art",
    lead: "The image is cut into a grid, and each cell gets a character as heavy as its tone. Use a ready set, choose the characters yourself, or write a sentence and let it draw the picture.",
    cover: {
      work: "meow",
      focus: { x: 0.45, y: 0.05 },
      fine: true,
      split: 58,
    },
    recipes: [
      {
        figure: "ascii-words",
        name: "Your own words",
        text: `Your text repeats ENCORE across a concert, bolder where the lights are brighter. It takes up to ${ASCII_LIMITS.text} characters, so a chorus fits.`,
      },
      {
        figure: "ascii-blocks",
        name: "Blocks",
        text: "Four shades, ░▒▓█, in place of letters, like the graphics of a text-mode game. Orange on near black here.",
      },
      {
        figure: "ascii-outlines",
        name: "Outlines",
        text: "Edge ASCII follows the contours with slashes, bars and dashes and fills the rest by tone. Edges sets how faint a contour can be and still get a line.",
      },
    ],
    stepsTitle: "How to turn an image into ASCII art",
    steps: [
      {
        title: "Set Algorithm to ASCII",
        text: "Or to Edge ASCII, which traces the outlines too.",
      },
      {
        title: "Choose a Character set",
        text: "Standard, Detailed with 95 characters, Blocks, Digits, Custom, or Your text.",
      },
      {
        title: "Set the Character size",
        text: `From ${CHARACTER.min} to ${CHARACTER.max} px tall. The panel counts the characters across and down.`,
      },
      {
        title: "Push the Contrast",
        text: "Characters hold fewer tones than dots do. One subject on a plain background reads best.",
      },
      {
        title: "Pick the colors",
        text: "One ink on one background, or a palette, CMYK or RGB for characters in color.",
      },
    ],
    files: [
      {
        use: "Code, chats, a README",
        save: "text",
        text: "Copy it, or save a .txt with a line for each row. It needs a monospaced font.",
      },
      {
        use: "Posts and prints",
        save: "png",
        text: "The characters as you see them, in their colors, enlarged without smoothing.",
      },
      {
        use: "Animations",
        save: "gif",
        text: "Every frame of a GIF, written again in characters.",
      },
    ],
    worksTitle: "More ASCII art",
    faq: [
      {
        question: "Can I copy the ASCII art as text?",
        answer: [
          "Yes. In the export window choose Text, then copy it or save a .txt. Paste it where the font is monospaced, or the columns won’t line up.",
        ],
      },
      {
        question: "Why does the pasted text look taller than the image?",
        answer: [
          `The editor draws its characters in cells of ${ASCII_CELL.width} × ${ASCII_CELL.height} pixels, and most text has more space between lines. Set the line height to about 0.8 where you paste it and the proportions come back.`,
        ],
      },
      {
        question: "Can I choose the characters?",
        answer: [
          `Yes, up to ${ASCII_LIMITS.custom} of them, with the Custom set. The editor sorts them from the lightest to the heaviest by itself.`,
        ],
      },
      {
        question: "Does it work with animated GIFs?",
        answer: [
          "Yes. Every frame is drawn in characters and the export is a GIF. As text, it saves the frame on screen.",
        ],
      },
    ],
    algorithms: ["ascii", "edge-ascii", "clustered-dot-halftone-ordered"],
    palettes: ["cga-cyan-magenta", "c64", "gameboy"],
  },

  engraving: {
    title: "Engraving Effect Online: Photo to Line Art",
    description:
      "Draw a photo with lines that swell in the shadows, bend with the light, ripple or cross. Pick the ink and the paper and save a PNG or an SVG with smooth edges.",
    line: "Lines that swell in the shadows, bend with the light or cross.",
    heading: "Draw a photo in engraved lines",
    lead: "Engravers shade with lines: thicker in the dark parts, and with a second set across them where it gets darker still. Line Screen and Cross-Hatch do the same to a photo, and a few sliders bend the lines.",
    cover: { work: "lion", focus: { y: 0.3 }, fine: true },
    recipes: [
      {
        figure: "engraving-relief",
        name: "Relief",
        text: "Displacement lifts the lines where the image is bright, by up to three line spacings here, and a marble head rises like a landscape.",
      },
      {
        figure: "engraving-hatch",
        name: "Cross-hatch",
        text: "One set of lines draws the light tones, and a second crosses it in the shadows. Brown on cream at 45°, like a plate in an old encyclopedia.",
      },
      {
        figure: "engraving-waves",
        name: "Waves",
        text: "Wave ripples every line. The shading still comes from how thick each one gets, so the planet still looks round.",
      },
    ],
    stepsTitle: "How to make an engraving",
    steps: [
      {
        title: "Set Algorithm to Line Screen",
        text: "Or to Cross-Hatch. Both are under Halftone screen in the list.",
      },
      {
        title: "Set the lines",
        text: "Screen size is the distance between them and Screen angle their direction. At 0° they run level.",
      },
      {
        title: "Bend them",
        text: "With Line Screen, Displacement raises the lines where the photo is bright, and Wave ripples them all.",
      },
      {
        title: "Open the shadows",
        text: "Lines close up fast in dark areas. Raise Gamma or Brightness, under Adjust, until the paper shows between them.",
      },
      {
        title: "Pick the ink and the paper",
        text: "Under Color, Dots colors the lines and Background the paper.",
      },
    ],
    files: [
      {
        use: "Posters, cutting, engraving",
        save: "svg",
        text: "Every line is a closed shape with smooth edges, sharp at any size. That needs one dot color, CMYK or RGB.",
      },
      {
        use: "Posts, slides, web pages",
        save: "png",
        text: "Enlarged ×2, ×4 or ×8 without smoothing.",
      },
      {
        use: "Screen printing",
        save: "plates",
        text: "A file per ink, in black for film, with the print size you set.",
      },
    ],
    worksTitle: "More drawn in lines",
    faq: [
      {
        question: "Can I send the SVG to a pen plotter?",
        answer: [
          "It opens, but the lines are filled shapes whose width changes, so a pen would trace their outlines. For printing, cutting and laser engraving that is the shape you want.",
        ],
      },
      {
        question: "Which photos work best?",
        answer: [
          "One subject, light from the side and a plain background. Faces, statues and animals hold up well. Crowds and foliage turn into noise, unless the image is large and the lines are close together.",
        ],
      },
      {
        question: "Can the lines be in color?",
        answer: [
          "Yes. Any ink on any paper in 1-bit. In CMYK and RGB each ink or light draws a set of lines at an angle of its own, and a palette works too.",
        ],
      },
      {
        question: "What is the difference between Line Screen and Cross-Hatch?",
        answer: [
          algorithm("line-screen", "Line Screen"),
          " draws one set of lines that get thicker in the dark, and can bend them. ",
          algorithm("cross-hatch", "Cross-Hatch"),
          " starts the same way and adds a second set across the first as the tone darkens, the way a pen shades.",
        ],
      },
    ],
    algorithms: ["line-screen", "cross-hatch", "halftone"],
    palettes: ["sepia", "newsprint", "cyanotype"],
  },

  "dithered-gif": {
    title: "Dither a GIF Online: Animated Dithering",
    description: `Dither an animated GIF in your browser, up to ${MAX_ANIMATION_FRAMES} frames. Halftone, ASCII, pixel art or 1-bit, with the same colors in every frame, saved as a GIF.`,
    line: `Every frame dithered alike, up to ${MAX_ANIMATION_FRAMES} of them, and saved as a GIF.`,
    heading: "Dither an animated GIF",
    lead: "Open a GIF and every frame goes through the same settings, with one palette for all of them. Any look works on it: halftone dots, ASCII, engraved lines, the greens of a Game Boy.",
    cover: { work: "mercury" },
    recipes: [],
    stepsTitle: "How to dither a GIF",
    steps: [
      {
        title: "Open the GIF",
        text: `Up to ${MAX_ANIMATION_FRAMES} frames. A heavy one is scaled down until it fits.`,
      },
      {
        title: "Choose the look",
        text: "Every algorithm and palette works on a GIF. Bayer, Blue Noise and the halftone screens hold still between frames.",
      },
      {
        title: "Step through it",
        text: "K plays and pauses. The comma and the period go back and forward a frame.",
      },
      {
        title: "Export as GIF",
        text: "It keeps the timing of the original, and can enlarge it without smoothing.",
      },
    ],
    files: [
      {
        use: "The animation",
        save: "gif",
        text: "Every frame, with the same colors and the timing it came with.",
      },
      {
        use: "A frame of it",
        save: "png",
        text: "Stop at the frame you want and export it like a still image.",
      },
      {
        use: "A frame for the press",
        save: "plates",
        text: "The frame on screen, with a file per ink.",
      },
    ],
    worksTitle: "More GIFs",
    faq: [
      {
        question: "Is there a size limit?",
        answer: [
          `${MAX_ANIMATION_FRAMES} frames, and ${MAX_ANIMATION_PIXELS / 1_000_000} million pixels adding all of them up. A GIF over the pixel limit opens at a smaller size, and one with more frames has to be trimmed first.`,
        ],
      },
      {
        question: "Can I open a video?",
        answer: [
          "No, only GIFs. Turn the part you want into a GIF first, then open it here.",
        ],
      },
      {
        question: "Why does my GIF flicker after dithering?",
        answer: [
          "Error diffusion passes a remainder from pixel to pixel, so a small change in one corner moves the dots of the whole frame. Choose an ordered algorithm such as ",
          algorithm("bayer-4-4", "Bayer 4×4"),
          " or ",
          algorithm("blue-noise", "Blue Noise"),
          " and only what moves will change.",
        ],
      },
      {
        question: "Do all the frames share the same colors?",
        answer: [
          "Yes, even with From image, which looks at the whole animation before choosing. The colors don’t jump from one frame to the next.",
        ],
      },
    ],
    algorithms: ["bayer-4-4", "blue-noise", "halftone"],
    palettes: ["gameboy", "pico8", "cga-cyan-magenta"],
  },
};

/** An effect's guide in a language, over the English one's choices. */
export function getEffectGuide(id: EffectId, locale: Locale): EffectGuide {
  const guide = EFFECT_GUIDES[id];
  if (locale === "en") return guide;
  const words = WORDS_PT_BR[id];
  return {
    ...guide,
    ...words,
    recipes: guide.recipes.map((recipe, n) => ({
      ...recipe,
      ...words.recipes[n],
    })),
    files: guide.files.map((file, n) => ({ ...file, ...words.files[n] })),
  };
}
