/**
 * Long-form copy of each algorithm page (/algorithms/<slug>). The fact sheet,
 * the weight diagram and the pseudocode come from the catalog and the engine;
 * this holds the prose around them. Keep it true to what the engine does
 * (src/lib/editor/dither.ts, matrices.ts, screen.ts). The prose is here in
 * English; i18n/pt-br/algorithm-guides.ts has it in Portuguese. Unit tests
 * check the lengths, the links and that the two say the same things.
 */

import type { Locale } from "@/i18n/locale";
import { ALGORITHM_WORDS as WORDS_PT_BR } from "@/i18n/pt-br/algorithm-guides";
import { getAlgorithm, type AlgorithmId } from "@/lib/algorithms";
import type { FaqEntry, FaqPart } from "@/lib/faq";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import { paletteHref } from "@/lib/palette-guides";

export type AlgorithmGuide = {
  /** Meta description, at most 160 characters. */
  description: string;
  /** Lede under the title. */
  intro: string;
  /** "How it works" paragraphs, before the weight diagram. */
  method: string[];
  /** "When to use it" points. */
  use: {
    bestFor: FaqPart[];
    worksWith: FaqPart[];
    watchOut: FaqPart[];
    animation: FaqPart[];
  };
  /** Comparison rows: this algorithm first, then three others. */
  compare: { slug: AlgorithmId; look: string }[];
  faq: FaqEntry[];
};

/** What a language writes of a guide: all of it but the choices behind it. */
export type AlgorithmWords = Omit<AlgorithmGuide, "compare"> & {
  /** How each one compared looks, in the guide's order, which names them. */
  compare: string[];
};

const algo = (slug: AlgorithmId, text?: string): FaqPart => ({
  text: text ?? getAlgorithm(slug)!.shortName,
  href: `/algorithms/${slug}`,
});

const palette = (id: string, text: string): FaqPart => ({
  text,
  href: paletteHref(id),
});

const RETRO_PALETTES: FaqPart[] = [
  palette("gameboy", "Game Boy"),
  ", ",
  palette("pico8", "PICO-8"),
  " or ",
  palette("nes", "NES"),
];

/** The best known of those the editor matches by color, not brightness. */
const COLOR_PALETTES: FaqPart[] = [
  palette("pico8", "PICO-8"),
  ", ",
  palette("nes", "NES"),
  " or ",
  palette("ega", "EGA"),
];

const DIFFUSION_FLICKER: FaqPart[] = [
  "Like most error diffusion, it flickers: a small change in one frame moves every later dot. For GIFs, ",
  algo("bayer-8-8"),
  " or ",
  algo("blue-noise"),
  " keep their dots in place.",
];

const ORDERED_STABLE =
  "Very stable. Each pixel’s threshold depends only on its position, so areas that don’t move stay identical from frame to frame, with no shimmer.";

const colorFaq = (name: string): FaqEntry => ({
  question: `Can I use ${name} with color palettes?`,
  answer: [
    "Yes, with any of them. In a palette of many colors, like ",
    palette("nes", "NES"),
    `, ${name} works on the red, green and blue channels. In one that runs from dark to light, like `,
    palette("gameboy", "Game Boy"),
    ", it follows that ramp by brightness. Match by, under Color, switches from one way to the other.",
  ],
});

export const ALGORITHM_GUIDES: Record<AlgorithmId, AlgorithmGuide> = {
  "floyd-steinberg": {
    description:
      "Learn how Floyd–Steinberg dithering spreads error to 4 neighbors, see it before and after, compare it to Atkinson and Bayer, and try it free in your browser.",
    intro:
      "Floyd–Steinberg is the most widely used error-diffusion dithering algorithm. Published by Robert W. Floyd and Louis Steinberg in 1976, it reduces a grayscale or color image to a few colors, even pure black and white, while keeping smooth gradients and fine detail.",
    method: [
      "The image is scanned pixel by pixel. Each pixel is rounded to the nearest available color, and the rounding error is passed on to four neighbors that haven’t been processed yet: 7/16 to the right, 3/16 below-left, 5/16 below and 1/16 below-right. Because all of the error is carried forward, the average brightness of every area is preserved: a 25% gray comes out as roughly one lit pixel in four.",
      "The weights were chosen so that a flat 50% gray becomes a clean checkerboard. On the right-to-left rows of the serpentine scan, PixelSynth mirrors them.",
    ],
    use: {
      bestFor: [
        "photos, portraits and gradients where you want as much detail as possible from very few colors.",
      ],
      worksWith: [
        "1-bit output and small retro palettes like ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "“worm” patterns, short chains of dots, in flat midtones and in areas close to white or black.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "floyd-steinberg", look: "Smooth, detailed, balanced" },
      {
        slug: "atkinson",
        look: "Higher contrast, classic Mac look, loses shadow detail",
      },
      {
        slug: "jarvis-judice-and-ninke-jjn",
        look: "Smoother, fewer worms, slower",
      },
      { slug: "bayer-8-8", look: "Visible grid pattern, stable in animation" },
    ],
    faq: [
      {
        question: "Is Floyd–Steinberg the best dithering algorithm?",
        answer: [
          "It’s the best all-rounder for still images. ",
          algo("atkinson"),
          " gives more contrast, ",
          algo("jarvis-judice-and-ninke-jjn"),
          " smoother gradients, and ",
          algo("bayer-8-8", "Bayer"),
          " or ",
          algo("blue-noise"),
          " are better for animation.",
        ],
      },
      colorFaq("Floyd–Steinberg"),
      {
        question: "How do I get rid of worm patterns?",
        answer: [
          "Lower Error diffusion, so less error travels from pixel to pixel, add a touch of Noise, under Adjust, or switch to an algorithm with a wider spread such as ",
          algo("stucki"),
          ".",
        ],
      },
    ],
  },

  "jarvis-judice-and-ninke-jjn": {
    description:
      "How Jarvis–Judice–Ninke dithering spreads error over 12 neighbors for smoother gradients than Floyd–Steinberg. Examples, comparison and a free online tool.",
    intro:
      "Jarvis, Judice and Ninke (JJN) is an error-diffusion algorithm that spreads each pixel’s error over 12 neighbors across three rows. J. F. Jarvis, C. N. Judice and W. H. Ninke of Bell Labs described it in 1976, the same year as Floyd–Steinberg, in a survey of ways to show continuous-tone pictures on two-level displays. The wider spread gives smoother gradients and fewer artifacts, at the cost of speed.",
    method: [
      "Pixels are processed one at a time and rounded to the nearest available color. The error is split into 48ths: 7 and 5 go to the next two pixels on the same row, and the two rows below receive weights that fall off with distance, 3, 5, 7, 5, 3 and then 1, 3, 5, 3, 1.",
      "Because each pixel’s error is shared by three times as many neighbors as in Floyd–Steinberg, no single neighbor gets a large push, and the dots settle into a more even, less structured texture. The price is three times as many updates per pixel, and fine edges come out slightly softer.",
    ],
    use: {
      bestFor: [
        "photos with large smooth gradients, like skies and skin, where Floyd–Steinberg shows worms.",
      ],
      worksWith: [
        "1-bit and grayscale output, and palettes with only a few colors.",
      ],
      watchOut: [
        "slower renders on large images, and edges a touch softer than with ",
        algo("floyd-steinberg"),
        " or ",
        algo("stucki"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      {
        slug: "jarvis-judice-and-ninke-jjn",
        look: "Smooth, even, slightly soft",
      },
      { slug: "floyd-steinberg", look: "Sharper, more worms, faster" },
      { slug: "stucki", look: "Same footprint, a little crisper" },
      { slug: "sierra", look: "Close to JJN, less work" },
    ],
    faq: [
      {
        question: "Is JJN dithering slow?",
        answer: [
          "It updates 12 neighbors per pixel instead of 4, so it does about three times the work of Floyd–Steinberg. PixelSynth runs it in a background worker, so large images take a moment longer but the page stays responsive.",
        ],
      },
      {
        question: "Why is it called JJN?",
        answer: [
          "After its authors, J. F. Jarvis, C. N. Judice and W. H. Ninke, who published it in 1976. It’s also known as minimized average error dithering.",
        ],
      },
    ],
  },

  stucki: {
    description:
      "Stucki dithering refines Jarvis–Judice–Ninke with simpler weights for crisp, clean detail. See how it works, compare it and try it free in your browser.",
    intro:
      "Stucki is an error-diffusion algorithm introduced by Peter Stucki at IBM Research in 1981. It uses the same 12-neighbor footprint as Jarvis–Judice–Ninke, but with weights that are powers of two and a steeper falloff, which gives a crisper, cleaner result with excellent detail.",
    method: [
      "Each pixel is rounded to the nearest available color and its error is split into 42nds: 8 and 4 to the next two pixels on the same row, 2, 4, 8, 4, 2 on the row below and 1, 2, 4, 2, 1 two rows down.",
      "Weights that are powers of two were cheap for the hardware of the time, since multiplying by 8, 4 or 2 is a bit shift. And because more of the error stays next to the current pixel than in JJN (8/42 instead of 7/48), edges stay sharper while the wide footprint still smooths out gradients.",
    ],
    use: {
      bestFor: [
        "detailed photos and illustrations where you want JJN’s smoothness with sharper edges.",
      ],
      worksWith: [
        "1-bit output, laser engraving and grayscale palettes like ",
        palette("grayscale-4", "Grayscale 4"),
        ".",
      ],
      watchOut: [
        "the same cost as JJN, 12 neighbors per pixel; ",
        algo("burkes"),
        " looks nearly the same for less work.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "stucki", look: "Crisp, clean, detailed" },
      {
        slug: "jarvis-judice-and-ninke-jjn",
        look: "Same footprint, slightly softer",
      },
      { slug: "burkes", look: "Nearly identical, two rows, faster" },
      { slug: "floyd-steinberg", look: "Tighter spread, more worms" },
    ],
    faq: [
      {
        question: "Is Stucki good for laser engraving?",
        answer: [
          "Yes. It keeps fine detail and gives clean, well-separated dots. Stay in 1-bit, set Output size to one pixel per laser dot, turn on Print size with the width of the piece and save the PNG at ×1, not at the larger size Export suggests: laser software opens it at that width, one pixel per dot. Then turn its own dithering off.",
        ],
      },
      {
        question: "Why does Stucki divide by 42?",
        answer: [
          "Its weights add up to 42, so dividing by 42 hands out exactly all of the error. The weights themselves are powers of two, which 1980s hardware could apply with bit shifts.",
        ],
      },
    ],
  },

  burkes: {
    description:
      "Burkes dithering keeps Stucki’s weights on two rows instead of three, for nearly the same quality with less work. How it works, examples and a free online tool.",
    intro:
      "Burkes is an error-diffusion algorithm by Daniel Burkes, shared in 1988 as a simplification of Stucki. It keeps Stucki’s first two rows of weights and drops the third, so each pixel’s error reaches 7 neighbors instead of 12. The result looks nearly the same as Stucki and renders a little faster.",
    method: [
      "Each pixel is rounded to the nearest available color and the error is split into 32nds: 8 and 4 go to the next two pixels on the same row, and 2, 4, 8, 4, 2 to the five pixels below, over two rows only.",
      "Dividing by 32 is a single bit shift, which Stucki’s 42 is not, and only one row ahead has to be kept in memory. Dropping the third row makes the texture slightly less smooth than Stucki’s in large gradients, but on most images the two are hard to tell apart.",
    ],
    use: {
      bestFor: [
        "large images and quick iteration, when you want Stucki-like quality.",
      ],
      worksWith: [
        "1-bit, grayscale and retro palettes like ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "slightly more structure than ",
        algo("stucki"),
        " or ",
        algo("jarvis-judice-and-ninke-jjn", "JJN"),
        " in wide, smooth gradients.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "burkes", look: "Crisp, balanced, efficient" },
      { slug: "stucki", look: "Marginally smoother, slower" },
      { slug: "floyd-steinberg", look: "4 neighbors, more worms" },
      { slug: "atkinson", look: "Only 3/4 of the error, more contrast" },
    ],
    faq: [
      {
        question: "When should I pick Burkes over Floyd–Steinberg?",
        answer: [
          "When ",
          algo("floyd-steinberg"),
          " shows worms in smooth areas. Burkes spreads the error wider, over 7 neighbors on two rows, for a more even texture, while staying cheaper than Stucki or JJN.",
        ],
      },
      colorFaq("Burkes"),
    ],
  },

  sierra: {
    description:
      "Sierra dithering spreads error over 10 neighbors on three rows, close to JJN quality for less work. Learn how it works, compare it and try it free online.",
    intro:
      "Sierra, sometimes called Sierra-3, is an error-diffusion algorithm Frankie Sierra published in 1989. It spreads each pixel’s error over 10 neighbors across three rows, a footprint close to Jarvis–Judice–Ninke’s but with fewer, simpler weights. It gives natural, crisp textures and smooth gradients at a lower cost than JJN.",
    method: [
      "Each pixel is rounded to the nearest available color and its error split into 32nds: 5 and 3 to the next two pixels on the row, 2, 4, 5, 4, 2 on the row below, and 2, 3, 2 on the three pixels centered two rows down.",
      "Compared with JJN, Sierra drops the two outer corners of the bottom row and divides by 32, a bit shift, instead of 48. That saves work on every pixel while keeping the wide, three-row spread that smooths gradients and suppresses worm patterns.",
    ],
    use: {
      bestFor: [
        "photos and gradients where you want JJN-like smoothness, a little faster.",
      ],
      worksWith: [
        "1-bit output and small palettes like ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "it’s still slower than the two-row filters on very large images; ",
        algo("two-row-sierra"),
        " trades a little smoothness for speed.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "sierra", look: "Natural, smooth, crisp" },
      {
        slug: "jarvis-judice-and-ninke-jjn",
        look: "Nearly identical, more work",
      },
      { slug: "two-row-sierra", look: "Two rows, slightly grainier" },
      { slug: "floyd-steinberg", look: "Sharper, more worms" },
    ],
    faq: [
      {
        question:
          "What’s the difference between Sierra, Two-Row Sierra and Sierra Lite?",
        answer: [
          "The same idea at three sizes: Sierra spreads the error over 10 neighbors on three rows, ",
          algo("two-row-sierra"),
          " over 7 on two rows and ",
          algo("sierra-lite"),
          " over just 3. Smaller filters are faster and grainier.",
        ],
      },
      colorFaq("Sierra"),
    ],
  },

  "two-row-sierra": {
    description:
      "Two-Row Sierra dithering spreads error over 7 neighbors on two rows: faster than Sierra, smoother than Floyd–Steinberg. See examples and try it free online.",
    intro:
      "Two-Row Sierra is the reduced version of the Sierra filter that Frankie Sierra published a year after it, in 1990. It drops the third row and spreads each pixel’s error over 7 neighbors on just two rows, so it runs faster while keeping most of the smoothness of the full filter.",
    method: [
      "Each pixel is rounded to the nearest available color and its error is split into 16ths: 4 and 3 go to the next two pixels on the row, and 1, 2, 3, 2, 1 to the five pixels below.",
      "It has the same footprint as Burkes, but its weights fall off more gently: the pixel two steps ahead gets 3/16 instead of Burkes’ 2/16, and the one straight below 3/16 instead of 4/16. The error spreads a little wider along the row, for a softer, more even texture.",
    ],
    use: {
      bestFor: [
        "a good middle ground between speed and smoothness on large images.",
      ],
      worksWith: [
        "1-bit output and retro palettes like the ",
        palette("gameboy", "Game Boy"),
        "’s four greens.",
      ],
      watchOut: [
        "slightly grainier gradients than the three-row ",
        algo("sierra"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "two-row-sierra", look: "Soft, even, fast" },
      { slug: "sierra", look: "Smoother, more work" },
      { slug: "sierra-lite", look: "Grainier, fastest" },
      { slug: "burkes", look: "Same footprint, crisper" },
    ],
    faq: [
      {
        question: "Two-Row Sierra or Burkes?",
        answer: [
          "Both reach the same 7 neighbors. ",
          algo("burkes"),
          " keeps more of the error close to the current pixel for a crisper look; Two-Row Sierra spreads it more evenly for a softer one.",
        ],
      },
      colorFaq("Two-Row Sierra"),
    ],
  },

  "sierra-lite": {
    description:
      "Sierra Lite is among the smallest error-diffusion filters: 3 neighbors, weights 2-1-1 over 4. Fast, with a Floyd–Steinberg-like look. Free to try online.",
    intro:
      "Sierra Lite, also known as Filter Lite, is the smallest filter in Frankie Sierra’s family and one of the cheapest error-diffusion algorithms there is. Each pixel’s error goes to just three neighbors, which makes it very fast while staying close to Floyd–Steinberg in look.",
    method: [
      "Each pixel is rounded to the nearest available color and its error is split into quarters: half goes to the next pixel on the row, and the other half is shared by two pixels on the row below.",
      "With so few neighbors the error doesn’t travel far, so the texture is a little coarser and more directional than Floyd–Steinberg’s, with more visible worms in flat areas. In exchange, it’s among the fastest in PixelSynth, and at small output sizes, where each dot is large anyway, the difference is hard to see.",
    ],
    use: {
      bestFor: ["quick previews, very large images and fast iteration."],
      worksWith: [
        "low-resolution pixel art, where each dot is big, like the ",
        { text: "pixel art preset", href: PIXEL_ART_LINK },
        ".",
      ],
      watchOut: [
        "more worms and directional streaks than larger filters such as ",
        algo("two-row-sierra"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "sierra-lite", look: "Fast, slightly coarse" },
      { slug: "floyd-steinberg", look: "Similar, a bit more even" },
      { slug: "two-row-sierra", look: "Smoother, 7 neighbors" },
      { slug: "atkinson", look: "More contrast, clipped extremes" },
    ],
    faq: [
      {
        question: "Is Sierra Lite as good as Floyd–Steinberg?",
        answer: [
          "Close. Both use a tiny footprint; ",
          algo("floyd-steinberg"),
          " spreads its error over 4 neighbors instead of 3, which gives a slightly more even texture. Sierra Lite is a little faster.",
        ],
      },
      colorFaq("Sierra Lite"),
    ],
  },

  atkinson: {
    description:
      "Atkinson dithering, the look of the original Macintosh: 6 neighbors and only 3/4 of the error kept, for crisp contrast. How it works, examples and a free tool.",
    intro:
      "Atkinson dithering was written by Bill Atkinson at Apple for the original Macintosh, released in 1984 with a screen that showed only black and white. It diffuses only three quarters of each pixel’s error, so highlights and shadows clip to clean white and black while midtones keep a crisp, stippled texture.",
    method: [
      "Each pixel is rounded to the nearest available color and 1/8 of its error goes to each of six neighbors: two to the right, three on the row below and one two rows down. That hands out 6/8 of the error; the remaining quarter is simply dropped.",
      "Dropping error means that near-black areas never build up enough brightness to place a white dot, and near-white areas never collect enough darkness for a black one. Small errors vanish instead of spreading, so the image gains contrast and clean flat areas, at the cost of detail in deep shadows and bright highlights.",
    ],
    use: {
      bestFor: [
        "high-contrast images, line art, screenshots, well-lit faces and a retro Mac look.",
      ],
      worksWith: ["1-bit output, laser engraving and small palettes."],
      watchOut: [
        "lost detail in shadows and highlights; dark photos can turn solid black, so raise Brightness or Gamma first.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "atkinson", look: "Crisp, high contrast, clipped extremes" },
      { slug: "floyd-steinberg", look: "Full tonal range, softer" },
      { slug: "bayer-4-4", look: "Regular grid, retro game look" },
      { slug: "stucki", look: "Smooth and detailed" },
    ],
    faq: [
      {
        question: "Why is Atkinson dithering called the Mac look?",
        answer: [
          "Bill Atkinson, who also wrote MacPaint and HyperCard, designed it at Apple for the original Macintosh, whose screen could show only black and white. Its crisp stipple became the look of the era.",
        ],
      },
      {
        question: "Is Atkinson good for laser engraving?",
        answer: [
          "Yes. Its clean, separated dots and solid blacks and whites engrave well. Stay in 1-bit, set Output size to one pixel per laser dot, turn on Print size with the width of the piece and save the PNG at ×1, not at the larger size Export suggests.",
        ],
      },
    ],
  },

  "dot-diffusion": {
    description:
      "Dot diffusion, Knuth’s 1987 halftoning: an 8×8 class matrix decides which neighbors take each pixel’s error. Even texture, local changes. Free online tool.",
    intro:
      "Dot diffusion is the halftoning method Donald E. Knuth published in 1987. Like error diffusion, it passes each pixel’s rounding error to its neighbors, but the order comes from an 8×8 class matrix tiled across the image instead of a scan: a pixel only feeds the neighbors settled after it. The error stays close to where it came from, so the texture is even and free of worms, and every tile can be processed at once.",
    method: [
      "Knuth’s class matrix numbers the 64 pixels of each 8×8 tile from 0 to 63. Pixels are settled class by class: the class-0 pixel of every tile first, then class 1, and so on. Each one is rounded to the nearest available color, and its error is shared among its neighbors of a higher class, the ones still to come: two parts for each neighbor beside, above or below it, one part for each corner.",
      "A pixel whose neighbors all come before it has nowhere to send its error and drops it; Knuth called these pixels barons, and arranged the matrix so there are few of them. Because error only flows toward higher classes, it never wanders far, which keeps the texture even and any change local.",
    ],
    use: {
      bestFor: [
        "even, worm-free textures in 1-bit, print-like looks, and images where only part of the picture changes.",
      ],
      worksWith: [
        "1-bit, ",
        palette("newsprint", "Newsprint"),
        " and ",
        palette("grayscale-4", "Grayscale 4"),
        ".",
      ],
      watchOut: [
        "a faint 8-pixel period in flat areas, and softer fine detail than ",
        algo("floyd-steinberg"),
        "; a little Sharpen before dithering brings it back.",
      ],
      animation: [
        "Calmer than scanline error diffusion: error never travels far, so a change only stirs the dots around it, and still areas away from the motion stay put.",
      ],
    },
    compare: [
      { slug: "dot-diffusion", look: "Even texture, local error" },
      { slug: "floyd-steinberg", look: "More detail, worms" },
      { slug: "bayer-8-8", look: "Regular grid, fully stable" },
      { slug: "riemersma", look: "No rows either, clumpier grain" },
    ],
    faq: [
      {
        question: "What is the class matrix?",
        answer: [
          "An 8×8 table holding the numbers 0 to 63, tiled across the image. It sets the order pixels are settled in, and so which neighbors receive each pixel’s error: only those with a higher number.",
        ],
      },
      {
        question: "Dot diffusion or Floyd–Steinberg?",
        answer: [
          algo("floyd-steinberg"),
          " keeps more fine detail. Dot diffusion gives a more even texture without worms, and its changes stay local, so it is steadier in animations where only part of the frame moves.",
        ],
      },
      colorFaq("dot diffusion"),
    ],
  },

  riemersma: {
    description:
      "Riemersma dithering walks the image along a Hilbert curve and spreads each error over the next 16 pixels. No row streaks, an organic grain. Free online tool.",
    intro:
      "Riemersma dithering, published by Thiadmer Riemersma in 1998, doesn’t scan the image row by row. It follows a Hilbert curve, a path that fills the image in ever smaller squares, and corrects each pixel with the errors of the last 16 pixels on that path. Because the path turns in every direction, so does the error, and none of the directional streaks of row-by-row diffusion appear.",
    method: [
      "The pixels are visited along a Hilbert curve: a continuous path whose consecutive steps are always neighbors, and that finishes each small square before moving on to the next. PixelSynth lays the curve over the smallest power-of-two square that covers the image and skips the points outside it.",
      "The algorithm keeps the errors of the last 16 pixels in a queue. Before a pixel is rounded, the queued errors are added to it, each weighted by its age: the newest counts 16 times the oldest, along the ramp 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 8, 9, 11, 13, 16, and the sum is divided by 16. The error stored for the pixel is its original value minus the color it got, so each error is counted for 16 pixels, then forgotten.",
    ],
    use: {
      bestFor: [
        "organic textures, illustrations and photos where row-by-row diffusion leaves streaks.",
      ],
      worksWith: ["1-bit and small palettes like ", ...RETRO_PALETTES, "."],
      watchOut: [
        "a slightly clumpy grain that can trace the curve’s square turns in flat areas, and a little less sharpness than ",
        algo("floyd-steinberg"),
        ".",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "riemersma", look: "Organic grain, no row direction" },
      { slug: "floyd-steinberg", look: "Sharper, worms in flat areas" },
      { slug: "ostromoukhov", look: "Even blue-noise dots" },
      { slug: "dot-diffusion", look: "Even texture, local error" },
    ],
    faq: [
      {
        question: "What is a Hilbert curve?",
        answer: [
          "A path that visits every pixel of a square once, without jumps: it fills each quarter of the square before moving to the next, and each quarter the same way, down to single pixels. Consecutive pixels on it are always neighbors in the image, which is what lets Riemersma pass error along it.",
        ],
      },
      {
        question: "Riemersma or Floyd–Steinberg?",
        answer: [
          algo("floyd-steinberg"),
          " keeps a little more detail and a finer texture. Riemersma has no row direction, so it avoids the streaks scanline diffusion can leave in flat areas, at the cost of a slightly clumpier grain.",
        ],
      },
      colorFaq("Riemersma"),
    ],
  },

  ostromoukhov: {
    description:
      "Ostromoukhov dithering: error diffusion whose weights change with each gray level, for even blue-noise dots without worms. How it works, and a free tool.",
    intro:
      "Ostromoukhov dithering is the error diffusion Victor Ostromoukhov presented at SIGGRAPH 2001. It sends each pixel’s error to just three neighbors, like a pared-down Floyd–Steinberg, but the share each one gets changes with the gray level being rendered, from a table tuned so that every tone comes out as evenly spread, blue-noise dots. It keeps the detail of error diffusion without its worms and regular patches.",
    method: [
      "Pixels are processed row by row in alternating directions (serpentine). Each one is rounded to the nearest available color, and its error goes to three neighbors: the next pixel in the row, the one below and behind, and the one directly below. All of the error is carried forward.",
      "What sets it apart is where the weights come from: a table of 128 entries, one per gray level from black to mid-gray (lighter levels mirror the darker ones), looked up with the pixel’s original brightness. Ostromoukhov tuned the table so that the dots spread like blue noise at every level, which removes the worm-like chains and the regular patches fixed weights produce at some gray levels.",
      "With a palette, PixelSynth looks the weights up by the pixel’s brightness when colors are matched by color, and by where the pixel sits between its two nearest ramp colors when they are matched by brightness.",
    ],
    use: {
      bestFor: [
        "photos and smooth gradients in 1-bit, skies and skin, wherever Floyd–Steinberg’s worms show.",
      ],
      worksWith: [
        "1-bit, ",
        palette("grayscale-4", "Grayscale 4"),
        " and small palettes like ",
        ...RETRO_PALETTES,
        ".",
      ],
      watchOut: [
        "the table is tuned for gray levels, so on busy color palettes the gain over ",
        algo("floyd-steinberg"),
        " is smaller.",
      ],
      animation: DIFFUSION_FLICKER,
    },
    compare: [
      { slug: "ostromoukhov", look: "Even blue-noise dots, no worms" },
      { slug: "floyd-steinberg", look: "Same detail, worms in flat areas" },
      { slug: "blue-noise", look: "Fine grain, stable in animation" },
      { slug: "riemersma", look: "No row direction, clumpier" },
    ],
    faq: [
      {
        question: "Ostromoukhov or Floyd–Steinberg?",
        answer: [
          "Both keep about the same detail, and both carry all of the error forward. Ostromoukhov spreads the dots more evenly at every gray level, so flat areas and gradients look calmer, without the worms and regular patches of ",
          algo("floyd-steinberg"),
          ".",
        ],
      },
      {
        question: "Why only three neighbors?",
        answer: [
          "Three neighbors keep the method as fast and as sharp as Floyd–Steinberg. Varying their weights with the gray level does what a larger fixed kernel can’t: it removes the patterns fixed weights fall into at particular levels.",
        ],
      },
      colorFaq("Ostromoukhov"),
    ],
  },

  "bayer-2-2": {
    description:
      "Bayer 2×2 ordered dithering: the smallest threshold matrix, 5 gray levels and bold pixel patterns. How it works, examples and a free online dithering tool.",
    intro:
      "Bayer 2×2 is the smallest ordered dithering matrix, from the method Bryce Bayer published at Kodak in 1973. It compares each pixel with one of just four thresholds, so it can show only five gray levels, each as a bold, regular pattern. The result is chunky and graphic, closer to a textile or a pixel-art tile than to a photo.",
    method: [
      "A 2×2 matrix of thresholds is tiled across the image. Each pixel is compared with the threshold at its position in the tile: brighter pixels turn white, darker ones black. Nothing is carried between pixels, so every pixel can be computed on its own, in any order.",
      "The four ranks are placed so that each new level lights the pixel farthest from those already lit: a dark gray lights one pixel per cell, 50% gives a perfect checkerboard, and the next level leaves just one pixel dark. With so few levels, gradients break into visible bands.",
    ],
    use: {
      bestFor: ["bold graphic looks, small icons and tiny pixel art."],
      worksWith: [
        "palettes where a checkerboard reads as a mix of two colors, like ",
        palette("cga-cyan-magenta", "CGA"),
        " or ",
        palette("zx-spectrum", "ZX Spectrum"),
        ".",
      ],
      watchOut: [
        "only five levels between each pair of colors, so gradients band; ",
        algo("bayer-4-4"),
        " gives 17.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      { slug: "bayer-2-2", look: "Bold, 5 levels, banding" },
      { slug: "bayer-4-4", look: "17 levels, classic retro" },
      { slug: "bayer-8-8", look: "65 levels, smooth" },
      { slug: "floyd-steinberg", look: "Organic, detailed" },
    ],
    faq: [
      {
        question: "Is Bayer dithering good for animated GIFs?",
        answer: [
          "Yes. Each pixel’s threshold depends only on its position, so still areas stay identical from frame to frame, and regular patterns also compress well in GIF files.",
        ],
      },
      {
        question: "Bayer 2×2, 4×4 or 8×8?",
        answer: [
          "The bigger the matrix, the more gray levels and the finer the pattern: 5 for 2×2, 17 for ",
          algo("bayer-4-4", "4×4"),
          ", 65 for ",
          algo("bayer-8-8", "8×8"),
          ". Pick 2×2 when you want the pattern itself to be the look.",
        ],
      },
    ],
  },

  "bayer-4-4": {
    description:
      "Bayer 4×4 ordered dithering: 17 gray levels in a regular cross-hatch, the texture of retro games and early computers. How it works, examples and a free tool.",
    intro:
      "Bayer 4×4 is the classic ordered dither: a 4×4 threshold matrix, from Bryce Bayer’s 1973 method, tiled across the image. It renders 17 gray levels as a regular cross-hatch, the texture of early computer graphics and retro games, and it’s fast, predictable and perfectly stable in animation.",
    method: [
      "The 4×4 matrix holds the ranks 0 to 15, built by nesting the 2×2 pattern inside itself. Each pixel is compared with the threshold at its position in the tile: brighter pixels turn white, darker ones black. Nothing is carried between pixels.",
      "Because each level lights the pixel farthest from those already lit, every gray is spread as evenly as the grid allows, which produces the characteristic cross-hatch. Sixteen thresholds give 17 levels: enough for gradients that look smooth from a distance, few enough that the pattern stays part of the look.",
    ],
    use: {
      bestFor: [
        "retro game and demoscene looks, UI graphics and animated GIFs.",
      ],
      worksWith: ["small palettes like ", ...RETRO_PALETTES, "."],
      watchOut: [
        "the grid is visible on photos, and it can beat into moiré when the result is resized by a fraction instead of a whole multiple.",
      ],
      animation: [
        ORDERED_STABLE,
        " ",
        { text: "Mercury", href: "/gallery/mercury" },
        ", in the gallery, is a GIF made with it.",
      ],
    },
    compare: [
      { slug: "bayer-4-4", look: "Classic cross-hatch, stable" },
      { slug: "bayer-2-2", look: "Chunkier, 5 levels" },
      { slug: "bayer-8-8", look: "Finer, 65 levels" },
      { slug: "blue-noise", look: "No grid, fine grain, also stable" },
    ],
    faq: [
      {
        question: "Why is Bayer dithering used for games and GIFs?",
        answer: [
          "It’s cheap, every pixel can be computed independently, and the pattern is fixed to the pixel grid, so whatever stays still doesn’t shimmer from frame to frame. The regular texture also compresses well.",
        ],
      },
      {
        question: "Why does my dithered image show moiré when resized?",
        answer: [
          "The pattern repeats every 4 pixels, so scaling by a fraction makes it beat against the new pixel grid. PixelSynth enlarges the view and the export nearest-neighbor by whole multiples, which keeps it crisp; resize by whole multiples elsewhere too.",
        ],
      },
    ],
  },

  "bayer-8-8": {
    description:
      "Bayer 8×8 ordered dithering: 65 gray levels, smooth gradients and a fine regular pattern that stays stable in animation. How it works, and a free online tool.",
    intro:
      "Bayer 8×8 is the largest Bayer matrix in PixelSynth: 64 thresholds tiled every 8 pixels, from Bryce Bayer’s 1973 method. It renders 65 gray levels, so gradients look smooth while keeping the tidy, regular texture of ordered dithering, and it stays perfectly stable from frame to frame.",
    method: [
      "The 8×8 matrix holds the ranks 0 to 63, built by nesting the 2×2 pattern inside itself twice. Each pixel is compared with the threshold at its position in the tile: brighter pixels turn white, darker ones black. Nothing is carried between pixels.",
      "Every level lights the pixel farthest from those already lit, so dots are spread as evenly as the grid allows. With 64 thresholds the steps between levels are small enough for smooth gradients, and the cross-hatch is fine enough to recede on most images.",
    ],
    use: {
      bestFor: [
        "smooth gradients with an ordered look, animations, and large images where speed matters.",
      ],
      worksWith: [
        "1-bit, ",
        palette("grayscale-4", "Grayscale 4"),
        " and any retro palette.",
      ],
      watchOut: [
        "the cross-hatch still shows in flat midtones, and photos look more mechanical than with error diffusion.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      { slug: "bayer-8-8", look: "Fine cross-hatch, 65 levels" },
      { slug: "bayer-4-4", look: "Coarser, 17 levels" },
      { slug: "blue-noise", look: "Grain instead of grid" },
      { slug: "floyd-steinberg", look: "Organic, flickers in animation" },
    ],
    faq: [
      {
        question: "Why not use an even bigger Bayer matrix?",
        answer: [
          "Past 64 thresholds the gain in smoothness is small, while the pattern becomes a larger tile. For a fine texture without any grid, try ",
          algo("blue-noise"),
          ", which uses a 64×64 mask with no regular structure.",
        ],
      },
      colorFaq("Bayer 8×8"),
    ],
  },

  "clustered-dot-halftone-ordered": {
    description:
      "Clustered-dot ordered dithering groups pixels into growing dots, like a printed halftone. How it works, examples, comparison and a free online tool.",
    intro:
      "Clustered-dot dithering is an ordered dither whose threshold matrix grows dots from the center of each cell instead of scattering them. Tiled every 4 pixels, it mimics the halftone dots of offset printing, and it’s how many laser printers rendered gray in the 1980s: clustered dots survive toner and ink much better than isolated pixels.",
    method: [
      "A 4×4 matrix of ranks 0 to 15 is tiled across the image, and each pixel is compared with the threshold at its position. Unlike Bayer, whose ranks jump across the cell, here consecutive ranks sit next to each other, so as the tone changes a single dot grows or shrinks in each cell, one pixel at a time.",
      "That gives 17 levels, like Bayer 4×4, but at a lower effective resolution: each 4×4 cell holds one dot, so detail finer than the cell is lost. What you get in return is the solid, printed look of a halftone screen, and dots that hold up on paper.",
    ],
    use: {
      bestFor: [
        "newspaper, comic and print-inspired looks, and printing on paper.",
      ],
      worksWith: [
        palette("newsprint", "Newsprint"),
        " and ",
        palette("riso", "Riso"),
        " palettes.",
      ],
      watchOut: [
        "less detail than dispersed dithers; for an angled screen with adjustable size and dot shape, use ",
        algo("halftone"),
        ".",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      {
        slug: "clustered-dot-halftone-ordered",
        look: "Dots on a fixed grid, print look",
      },
      { slug: "halftone", look: "Angled screen, adjustable size" },
      { slug: "bayer-4-4", look: "Dispersed dots, more detail" },
      { slug: "floyd-steinberg", look: "Organic, most detail" },
    ],
    faq: [
      {
        question: "Clustered or dispersed dots?",
        answer: [
          "Dispersed dithers like ",
          algo("bayer-4-4", "Bayer"),
          " scatter single pixels for the most detail on screens. Clustered dots group them, which reads as a print and reproduces far better on paper, where lone pixels smear or vanish.",
        ],
      },
      colorFaq("Clustered Dot"),
    ],
  },

  "blue-noise": {
    description:
      "Blue noise dithering spreads dots evenly with no visible grid, for a fine natural grain that stays stable in animation. How it works and a free online tool.",
    intro:
      "Blue noise dithering compares each pixel with a threshold mask whose values are spread as evenly as possible, with no repeating structure for the eye to pick out. The idea comes from Robert Ulichney’s work on digital halftoning, and the mask is built with his void-and-cluster method from 1993. It gives a fine, natural grain, with the speed and frame-to-frame stability of ordered dithering.",
    method: [
      "PixelSynth tiles a 64×64 threshold mask, 4,096 ranks, across the image. Each pixel turns white when its brightness exceeds the threshold at its position, exactly as with Bayer, and nothing is carried between pixels. What differs is the mask: its ranks are arranged so that at every gray level the lit pixels are spread evenly, with no clumps and no lattice.",
      "“Blue” describes the noise spectrum: its energy sits at high frequencies, the fine detail the eye blends most easily, with almost none at the low frequencies where noise reads as blotches. At 64 pixels, the tile is large enough that its repetition is practically invisible.",
    ],
    use: {
      bestFor: [
        "photos and gradients that should look natural, and animation.",
      ],
      worksWith: ["every palette, from 1-bit to ", ...RETRO_PALETTES, "."],
      watchOut: [
        "slightly less edge detail than error diffusion, since the mask doesn’t adapt to the image.",
      ],
      animation: [
        ORDERED_STABLE,
        " The grain stays put, like a still photo’s.",
      ],
    },
    compare: [
      { slug: "blue-noise", look: "Fine even grain, no grid" },
      { slug: "bayer-8-8", look: "Visible cross-hatch" },
      { slug: "floyd-steinberg", look: "Sharper, flickers in animation" },
      { slug: "random-dither", look: "Clumpy white noise" },
    ],
    faq: [
      {
        question: "Blue Noise or Floyd–Steinberg?",
        answer: [
          algo("floyd-steinberg"),
          " keeps a little more detail in stills. Blue Noise is steadier: its dots don’t shimmer in animations, and it has no worm patterns.",
        ],
      },
      {
        question:
          "What’s the difference between Blue Noise and Void-and-Cluster?",
        answer: [
          "Both masks are built with the void-and-cluster method. Blue Noise uses a large 64×64 mask, so no repetition shows; ",
          algo("void-and-cluster"),
          " uses the classic 16×16 array, whose faint period gives a more organic, slightly structured texture.",
        ],
      },
    ],
  },

  knoll: {
    description:
      "Knoll pattern dithering: ordered dithering for color palettes that mixes 16 palette colors to match each pixel. Stable, true colors. How it works, free tool.",
    intro:
      "Knoll pattern dithering, devised by Thomas Knoll at Adobe in 1999, is ordered dithering made for color palettes. Instead of nudging each pixel by a threshold and taking the nearest color, which skews hues with uneven palettes, it finds a mix of palette colors whose average matches the pixel and lets a 4×4 Bayer matrix lay that mix out. Colors stay true, and the pattern stays perfectly still in animation.",
    method: [
      "For each color in the image, the algorithm builds a mix of 16 palette colors, one at a time: it picks the palette color nearest to the target plus the error so far, then adds the difference between the target and that pick to the error. The 16 picks average out to the target as closely as the palette allows. Sorted from dark to light, they fill the 16 cells of the Bayer 4×4 matrix, and each pixel shows the pick its cell’s rank points to.",
      "PixelSynth works each mix out once per color and measures color differences in OKLab. In black and white, or with a palette matched by brightness, the mixes are the gray levels Bayer already draws, so Knoll is exactly Bayer 4×4. The picture above uses the PICO-8 palette, matched by color, where the difference shows.",
    ],
    use: {
      bestFor: [
        "color palettes in animation, sprites and UI art that should keep their colors.",
      ],
      worksWith: ["palettes matched by color, like ", ...COLOR_PALETTES, "."],
      watchOut: [
        "a mix can bring several colors into one cell, which looks speckled on busy palettes; ",
        algo("yliluoma"),
        " limits each mix to two colors.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      { slug: "knoll", look: "True colors, 4×4 grid" },
      { slug: "bayer-4-4", look: "Same grid, colors drift" },
      { slug: "yliluoma", look: "Two colors per mix, calmer" },
      { slug: "floyd-steinberg", look: "Detailed, flickers in animation" },
    ],
    faq: [
      {
        question: "Why not just use Bayer with a color palette?",
        answer: [
          algo("bayer-4-4", "Bayer"),
          " shifts a pixel’s three channels by the same amount, then takes the nearest color. With an uneven palette that pushes some colors toward the wrong hue. Knoll mixes the palette colors themselves, so each pattern averages to the color you started with.",
        ],
      },
      {
        question: "Is Knoll different from Bayer 4×4 in black and white?",
        answer: [
          "No. With two colors the only possible mix is a gray level, which ",
          algo("bayer-4-4"),
          " draws with the same matrix. Knoll makes a difference with a palette matched by color.",
        ],
      },
    ],
  },

  yliluoma: {
    description:
      "Yliluoma ordered dithering picks the two palette colors and the mix that best match each pixel, laid out by an 8×8 Bayer matrix. Clean patterns, free tool.",
    intro:
      "Joel Yliluoma’s ordered dithering for arbitrary palettes, published in 2011, answers the same question as Knoll’s: how to draw a color the palette lacks with a fixed pattern. For each color it picks the pair of palette colors and the share of each whose mix looks closest, penalizing pairs that are far apart, then lays the mix out with an 8×8 Bayer matrix. The patterns are calm, two-color and stable in animation.",
    method: [
      "For each color in the image, the algorithm tries pairs of palette colors at shares from 0 to 64 sixty-fourths. Each mix is scored by how different it looks from the target, plus a penalty that grows with how different its two colors are, and more so for uneven mixes, where a few stray pixels of a distant color would read as noise. The pair and share with the lowest score win.",
      "Each pixel then shows the second color when its rank in the 8×8 Bayer matrix is below the share, and the first otherwise, so a share of 16 lights 16 of every 64 pixels. PixelSynth works each mix out once per color, pairing the six palette colors nearest to it with any other, and measures differences in OKLab, a color space where distances follow how different colors look.",
      "In black and white, or with a palette matched by brightness, the best pair is always the two levels around the gray, so Yliluoma is exactly Bayer 8×8. The picture above uses the PICO-8 palette, matched by color.",
    ],
    use: {
      bestFor: [
        "pixel art and illustrations on fixed palettes, color GIFs, and anywhere Bayer’s color drift or Knoll’s speckles show.",
      ],
      worksWith: ["palettes matched by color, like ", ...COLOR_PALETTES, "."],
      watchOut: [
        "only two colors per mix, so colors far from any pair of palette colors come out flatter than with ",
        algo("knoll"),
        " or error diffusion.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      { slug: "yliluoma", look: "Two-color mixes, calm patterns" },
      { slug: "knoll", look: "Up to 16 colors per mix" },
      { slug: "bayer-8-8", look: "Same grid, colors drift" },
      { slug: "floyd-steinberg", look: "Detailed, flickers in animation" },
    ],
    faq: [
      {
        question: "Yliluoma or Knoll?",
        answer: [
          "Both keep colors true with a fixed pattern. ",
          algo("knoll"),
          " mixes up to 16 colors per cell and matches colors more closely; Yliluoma mixes just two, with a penalty for distant pairs, so its patterns are cleaner and less speckled. It also uses the larger 8×8 matrix, with 65 steps per mix.",
        ],
      },
      {
        question: "What does the penalty do?",
        answer: [
          "It keeps far-apart colors from mixing: a stray white pixel in a dark red area may average right but reads as noise. The penalty grows with how different the two colors are, most for uneven mixes, so the algorithm prefers colors that sit close together unless the target can’t be reached otherwise.",
        ],
      },
      {
        question: "Is Yliluoma different from Bayer 8×8 in black and white?",
        answer: [
          "No. With two colors the best pair is always black and white, mixed by the gray level, which is what ",
          algo("bayer-8-8"),
          " draws. The difference shows with a palette matched by color.",
        ],
      },
    ],
  },

  "random-dither": {
    description:
      "Random dithering compares each pixel with a random threshold for a coarse, grainy texture. How it works, why it looks noisy, examples and a free online tool.",
    intro:
      "Random dithering is the simplest way to break up banding: each pixel is compared with a random threshold instead of a fixed one. It’s the oldest idea in dithering, and it gives a coarse, grainy, photographic texture with no pattern at all.",
    method: [
      "For every pixel a random number between 0 and 255 is drawn, and the pixel turns white if its brightness is higher. On average a 30% gray lights 30% of the pixels, so tones come out right, but the dots fall wherever chance puts them: some clump together and some areas are left bare.",
      "That’s white noise, with energy at every frequency, including the low ones the eye sees as blotches, which is why random dither looks noisier than blue noise at the same density.",
    ],
    use: {
      bestFor: ["gritty film-grain, photocopy and glitch textures."],
      worksWith: [
        "1-bit, ",
        palette("sepia", "Sepia"),
        " and ",
        palette("cyanotype", "Cyanotype"),
        ".",
      ],
      watchOut: [
        "little detail and blotchy areas; for a fine grain, pick ",
        algo("blue-noise"),
        ".",
      ],
      animation: [
        "Stable. The random thresholds are seeded, so each pixel keeps the same one in every frame.",
      ],
    },
    compare: [
      { slug: "random-dither", look: "Coarse, clumpy grain" },
      { slug: "blue-noise", look: "Even, fine grain" },
      { slug: "void-and-cluster", look: "Organic, balanced" },
      { slug: "floyd-steinberg", look: "Detailed, sharp" },
    ],
    faq: [
      {
        question: "Why does random dithering look so noisy?",
        answer: [
          "Random thresholds let dots clump and leave gaps, which the eye sees as blotches. ",
          algo("blue-noise"),
          " spreads the same number of dots evenly, so it looks much finer.",
        ],
      },
      {
        question: "When is random dithering useful?",
        answer: [
          "When you want grit rather than precision: a photocopied zine, a lo-fi poster or a noisy texture to layer over other artwork with a transparent background.",
        ],
      },
    ],
  },

  "void-and-cluster": {
    description:
      "Void-and-cluster dithering, Robert Ulichney’s 1993 method: a balanced 16×16 mask of dots and voids for a smooth, organic texture. How it works and a free tool.",
    intro:
      "Void-and-cluster is Robert Ulichney’s 1993 method for building ordered dither arrays with blue-noise properties. It repeatedly finds the tightest cluster of dots and the largest void between them, and uses them to rank every position in the array. PixelSynth uses a classic 16×16 array, which gives a smooth, organic texture with a faint repeating rhythm.",
    method: [
      "Building the array starts from a few random dots, which are relaxed by moving the dot in the tightest cluster into the largest void until nothing changes. Then every position is ranked: removing dots from the tightest clusters numbers the ranks below, and filling the largest voids numbers the ranks above. Clusters and voids are measured with a Gaussian blur on a grid that wraps around, so the tile has no seams.",
      "Dithering with it works like Bayer: the 16×16 array of 256 ranks is tiled across the image, and each pixel turns white when its brightness exceeds the threshold at its position. That is a level for every gray an image can hold, with dots dispersed evenly and none of Bayer’s cross-hatch.",
    ],
    use: {
      bestFor: [
        "a smooth, organic texture that is still ordered, and animation.",
      ],
      worksWith: ["any palette, and 1-bit with two or three dot colors."],
      watchOut: [
        "the 16-pixel period can show faintly in large flat areas; ",
        algo("blue-noise"),
        " uses a 64×64 mask to hide it.",
      ],
      animation: [ORDERED_STABLE],
    },
    compare: [
      { slug: "void-and-cluster", look: "Organic, faint 16 px rhythm" },
      { slug: "blue-noise", look: "Same method, no visible repeat" },
      { slug: "bayer-8-8", look: "Regular cross-hatch" },
      { slug: "random-dither", look: "Unbalanced, clumpy grain" },
    ],
    faq: [
      {
        question: "What does void-and-cluster mean?",
        answer: [
          "A “cluster” is where dots are packed tightest, a “void” where the biggest gap is. The method ranks positions by repeatedly removing dots from clusters and filling voids, so every gray level is as evenly spread as possible.",
        ],
      },
      {
        question: "Void-and-Cluster or Blue Noise?",
        answer: [
          "They come from the same method. ",
          algo("blue-noise"),
          " uses a larger mask for a grain with no visible repetition; Void-and-Cluster’s smaller array has a slight rhythm that some images benefit from.",
        ],
      },
    ],
  },

  halftone: {
    description:
      "Halftone dithering: round, elliptical, square, diamond or cross dots on an angled screen, like newsprint and comics. Set size and angle, free in your browser.",
    intro:
      "Halftone turns an image into a grid of dots that grow in the shadows and shrink in the highlights, the way newspapers and magazines have printed photographs since the late 19th century; Frederic Ives patented an early halftone process in the 1880s. In PixelSynth you choose the screen size, the angle and the dot shape: round, elliptical, square, diamond or cross.",
    method: [
      "The image is covered by a grid of cells, turned to the screen angle (45° by default, the classic angle for black ink, where rows of dots are least noticeable). Each cell holds one dot. Every pixel is ranked by how close it is to its cell’s center (measured to suit the dot shape), and it is inked when the image there is darker than its threshold, so the dot grows from the center as the tone darkens.",
      "Ranking pixels as they actually fall on the rotated grid keeps every gray level exact. In CMYK mode each ink gets its own screen at the classic angles, cyan 15°, magenta 75°, yellow 0° and black 45°, which overprint into small rosettes instead of moiré.",
      "The shape decides how the dots meet. Round dots all touch their four neighbors at once, at 50% ink, which can show as a jump in a smooth gradient. The elliptical dot of print shops, the chain dot, touches along the screen first and across it later, so the midtones stay even. Diamond dots meet corner to corner at 50% ink, like a checkerboard, while square ones never touch: the paper between them narrows to a grid of lines. The cross is a plus sign whose arms only reach the neighbors’ past 50%, leaving squares of paper that close in.",
    ],
    use: {
      bestFor: [
        "newsprint, pop-art, comic and poster looks, screen printing and risograph.",
      ],
      worksWith: [
        palette("newsprint", "Newsprint"),
        " and ",
        palette("riso", "Riso"),
        " palettes, CMYK mode, and a transparent background to lay the dots over other artwork.",
      ],
      watchOut: [
        "small images leave few cells: a 400 px image with an 8 px screen is only about 50 dots across. For more detail use a larger image or a smaller Screen size.",
      ],
      animation: [
        "Stable. The screen is fixed, so only the dots under moving areas change.",
      ],
    },
    compare: [
      { slug: "halftone", look: "Angled dots, adjustable screen" },
      {
        slug: "clustered-dot-halftone-ordered",
        look: "Fixed 4×4 grid, no angle",
      },
      { slug: "line-screen", look: "Lines instead of dots" },
      { slug: "floyd-steinberg", look: "Scattered pixels, most detail" },
    ],
    faq: [
      {
        question: "How do I make a halftone effect from a photo?",
        answer: [
          "Open your photo in the editor and set Algorithm to Halftone. Screen size is the distance between dots, so a larger one gives bigger dots; then set the Screen angle and the Dot shape. A little Contrast makes the dots punchier. Save a PNG, or an SVG to scale it without limit.",
        ],
      },
      {
        question: "What screen angle should I use?",
        answer: [
          "45° is the classic choice: the eye is least sensitive to diagonal rows, so the screen recedes. 0° or 90° makes the grid a deliberate part of the look.",
        ],
      },
      {
        question: "Which dot shape should I use?",
        answer: [
          "Round is the classic newsprint dot. Ellipse is the one print shops use for portraits and smooth gradients: its dots join in two steps, so the midtones don’t jump. Square and diamond give a harder, more graphic texture, and Cross turns the screen into a pattern of plus signs.",
        ],
      },
      {
        question: "Can I make CMYK halftones?",
        answer: [
          "Yes. Choose CMYK under Color: cyan, magenta, yellow and black are each screened at their classic angle and overprinted on white, like a four-color print. Export as Plates to get each ink’s screen as a file of its own, in black, for films or riso masters.",
        ],
      },
      {
        question: "Can I export halftone dots as vectors?",
        answer: [
          "Yes. Choose SVG under Export. With one dot color, in CMYK or in RGB, the dots are drawn as their own outlines, round ones as true circles, a layer per ink, so they stay sharp at any size. With several dot colors or a palette, each pixel is drawn as a square instead.",
        ],
      },
    ],
  },

  "line-screen": {
    description:
      "Line screen dithering draws parallel lines whose thickness follows the tone, like an engraving or a banknote. Set spacing, angle and wave, free in your browser.",
    intro:
      "Line screen renders an image as parallel lines that thicken in the shadows and thin out in the highlights, like a copperplate engraving, a banknote portrait or an old scientific illustration. Set the spacing and the angle, let the bright areas lift the lines like an oscilloscope trace, or make them wave.",
    method: [
      "The image is crossed by parallel lines, a set spacing apart and turned to the screen angle. Every pixel is ranked by its distance to the middle of its line, and it is inked when the image there is darker than its threshold, so each line widens from its middle, one row of pixels at a time, as the tone darkens.",
      "Two options bend the lines. Displacement pushes them sideways where the image is bright, up to four line spacings, which draws the picture as a relief of ridges. Wave ripples them along their length, with an adjustable amplitude and wavelength.",
    ],
    use: {
      bestFor: [
        "engraving and banknote looks, posters, and ridgeline-style portraits.",
      ],
      worksWith: [
        "1-bit, ",
        palette("sepia", "Sepia"),
        " and ",
        palette("cyanotype", "Cyanotype"),
        ".",
      ],
      watchOut: [
        "the pixels between two lines limit how many thicknesses a line can take, so a small Screen size flattens the tones; keep it larger on small images.",
      ],
      animation: [
        "Stable without displacement: the lines stay put and only thicken where the image changes.",
      ],
    },
    compare: [
      { slug: "line-screen", look: "Engraved lines, adjustable" },
      { slug: "cross-hatch", look: "Lines crossed in the shadows" },
      { slug: "halftone", look: "Dots instead of lines" },
      { slug: "floyd-steinberg", look: "Scattered pixels, most detail" },
    ],
    faq: [
      {
        question: "How do I make an engraving effect from a photo?",
        answer: [
          "Open your photo in the editor and set Algorithm to Line Screen. Screen size is the distance between lines and Screen angle their direction. A little Contrast and Sharpen make the lines read like a burin’s cut.",
        ],
      },
      {
        question: "What does displacement do?",
        answer: [
          "It pushes each line sideways where the image is bright, so the lines trace the picture like a row of ridges or an oscilloscope. Light lines on a black background give the classic look.",
        ],
      },
      {
        question: "Can I export line screens as vectors?",
        answer: [
          "Yes. Choose SVG under Export: with one line color, in CMYK or in RGB, every line is drawn as a smooth outline, a layer per ink, sharp at any size. They are filled shapes, so a cutter follows their edges; a pen plotter, which wants a single stroke down the middle of each line, still needs them traced to centerlines.",
        ],
      },
    ],
  },

  "cross-hatch": {
    description:
      "Cross-hatch dithering shades an image with parallel lines, then a second set across them in the shadows, like a pen drawing or an etching. Free in your browser.",
    intro:
      "Cross-hatch shades an image the way a pen or a burin does: parallel lines that thicken as the tone darkens and, in the shadows, a second set drawn across them. Set the line spacing and the angle; the second set always runs at a right angle to the first.",
    method: [
      "The image is covered by a grid of cells, turned to the screen angle. A line runs through the middle of each cell, and every pixel is ranked by its distance to it. A second line crosses the cell at a right angle, and its pixels rank later: it only starts once the first lines cover 30% of the sheet. The first lines then wait until the second set is as thick, at about 50% ink, and from there both widen together. A pixel is inked when the image there is darker than its threshold.",
      "Ranking pixels as they actually fall on the rotated grid keeps every gray level exact, whatever the spacing: one set of lines in the highlights, a second set coming in through the midtones, and in the shadows a mesh whose squares of paper close in. In CMYK mode each ink is hatched at its own angle.",
    ],
    use: {
      bestFor: [
        "pen-and-ink and etching looks, comic-book shading and posters.",
      ],
      worksWith: [
        "1-bit, ",
        palette("sepia", "Sepia"),
        " and ",
        palette("newsprint", "Newsprint"),
        ", and CMYK mode, where the four inks hatch at their own angles.",
      ],
      watchOut: [
        "a small Screen size leaves only a few pixels per line, so the second set comes in abruptly; it is smoothest from 8 px up.",
      ],
      animation: [
        "Stable. The lines are fixed, so only their thickness changes where the image moves.",
      ],
    },
    compare: [
      { slug: "cross-hatch", look: "Lines crossed in the shadows" },
      { slug: "line-screen", look: "One set of lines, can bend" },
      { slug: "halftone", look: "Dots instead of lines" },
      { slug: "floyd-steinberg", look: "Scattered pixels, most detail" },
    ],
    faq: [
      {
        question: "How do I make a cross-hatch effect from a photo?",
        answer: [
          "Open your photo in the editor and set Algorithm to Cross-Hatch, then the Screen size, which is the distance between lines, and the Screen angle. A little Contrast helps: the second set of lines then only shows in the real shadows.",
        ],
      },
      {
        question: "What is the difference between Cross-Hatch and Line Screen?",
        answer: [
          algo("line-screen"),
          " draws one set of lines, which can bend with the image or wave. Cross-Hatch keeps its lines straight and adds a second set at a right angle from 30% ink on, so the midtones and shadows become a mesh instead of ever thicker lines.",
        ],
      },
      {
        question: "Can I export the hatching as vectors?",
        answer: [
          "Yes. Choose SVG under Export: with one line color, in CMYK or in RGB, the lines are drawn as smooth outlines, a layer per ink, sharp at any size.",
        ],
      },
    ],
  },

  ascii: {
    description:
      "ASCII art from any image: each cell becomes the character that matches its tone. Use a ramp, blocks, digits, your own characters or text. Free, in your browser.",
    intro:
      "ASCII art draws an image with characters instead of dots. The image is cut into cells and each one takes the character whose weight matches its tone, from a blank up to # or @. It is how the computers of the 1960s printed pictures at all, on printers that only knew text; ASCII itself, the character set, dates from 1963.",
    method: [
      "The image is cut into a grid of cells, 6 × 8 pixels each at the smallest size. A cell’s pixels are averaged to one gray, and that gray picks a character from a ramp sorted by how much ink each character has in the font: the characters share the tones equally, lightest first. The character is drawn with PixelSynth’s own 5 × 7 pixel font, in whole multiples of its size so it stays crisp.",
      "The standard ramp is the classic ten characters, in the order of this font’s ink: a space, then . - : + = * % @ #. Detailed uses all 95 printable characters, Blocks the shades ░▒▓█ and Digits the numerals. Your own characters are sorted the same way. A text works differently: its letters keep their order, repeating across the image line after line, and the tone decides how heavy each is drawn, from left out to twice as bold.",
      "With one dot color the characters are that color on the background; with two or three, each character takes the color of its cell’s tone band. In a palette every cell is two colors: the palette’s darkest behind (or its lightest, for dark characters) and, in front, the color whose mix with it comes closest to the cell. In CMYK each ink is a layer of characters of its own, shifted half a cell from the others.",
    ],
    use: {
      bestFor: [
        "terminal and retro-computer looks, posters and zines, and pictures you can paste as text.",
      ],
      worksWith: [
        "1-bit in green or amber on black, ",
        palette("gameboy", "Game Boy"),
        " and ",
        palette("c64", "Commodore 64"),
        ", and a larger Character size: fewer, larger characters read better.",
      ],
      watchOut: [
        "detail finer than a cell is lost: at the smallest Character size, an image 1,200 px wide is 200 characters across. Portraits need the face to fill the frame.",
      ],
      animation: [
        "Stable. A cell’s character depends only on its own pixels, so still areas keep their characters from frame to frame.",
      ],
    },
    compare: [
      { slug: "ascii", look: "Characters by tone" },
      { slug: "edge-ascii", look: "Characters, with traced outlines" },
      { slug: "halftone", look: "Dots instead of characters" },
      { slug: "bayer-4-4", look: "Pixel patterns on a fixed grid" },
    ],
    faq: [
      {
        question: "How do I convert an image to ASCII art?",
        answer: [
          "Open it in the editor and set Algorithm to ASCII. Pick a Character set and a Character size, then adjust Brightness and Contrast: ASCII keeps only a handful of tones, so a punchy image reads best.",
        ],
      },
      {
        question: "Can I save the result as text?",
        answer: [
          "Yes. Choose Text under Export to copy it or save a .txt file, with one character per cell, for anywhere that uses a monospaced font. The image formats (PNG, SVG, GIF) keep the colors and the pixel font.",
        ],
      },
      {
        question: "Can I use my own characters or a text?",
        answer: [
          "Yes. Choose Custom and type the characters: they are sorted from lightest to heaviest for you. Or choose Your text: the words repeat across the image in reading order and get bolder where the tone is fuller. The font has the accented letters of Portuguese; any other is drawn without its accent.",
        ],
      },
      {
        question: "Which font does it use?",
        answer: [
          "A 5 × 7 pixel font drawn for PixelSynth, in a 6 × 8 cell. It is built in, so the result is the same in every browser and exports as crisp pixels at any scale.",
        ],
      },
    ],
  },

  "edge-ascii": {
    description:
      "Edge ASCII traces an image’s outlines with | / - \\ and shades the rest with characters by tone, like hand-typed ASCII art. Free, in your browser.",
    intro:
      "Edge ASCII adds drawing to ASCII art. Where an edge crosses a cell, the cell takes the line character that follows it, a |, /, - or \\, the way people typing ASCII art by hand trace a contour. Everywhere else the cell is shaded by its tone, as in plain ASCII.",
    method: [
      "First the edges. The gray is smoothed a little, so the contour between two areas stays while the grain inside them goes. Then, for every pixel, a Sobel filter measures how fast the gray changes and in which direction. Each cell gathers its pixels’ gradients into a structure tensor, which gives the cell’s dominant direction and how well its pixels agree on it. A cell with a strong gradient that holds one direction is an edge, and takes the character that runs along it: | for an upright edge, - for a level one, / or \\ for the diagonals.",
      "The Edges setting moves the bar a gradient has to pass, from only the hardest contours to faint ones. Cells that stay under it, and cells whose pixels disagree (a corner, a texture), are shaded by tone with the chosen character set, as in ASCII, minus the four line characters: a dash that stood for a tone would read as an edge.",
    ],
    use: {
      bestFor: [
        "line-art and comic looks, logos, architecture and portraits with clear contours.",
      ],
      worksWith: [
        "a little Blur, under Adjust, to quiet texture; ",
        algo("ascii"),
        "’s character sets, sizes and colors, which it shares; 1-bit or ",
        palette("gameboy", "Game Boy"),
        ".",
      ],
      watchOut: [
        "busy textures (grass, hair, film grain) pass as edges and fill with lines: lower Edges, or add a little Blur.",
      ],
      animation: [
        "Mostly stable. An edge that sits right at the bar can come and go between frames.",
      ],
    },
    compare: [
      { slug: "edge-ascii", look: "Characters, with traced outlines" },
      { slug: "ascii", look: "Characters by tone only" },
      { slug: "cross-hatch", look: "Pen lines, crossed in the shadows" },
      { slug: "line-screen", look: "Lines that thicken with the tone" },
    ],
    faq: [
      {
        question: "What is Edge ASCII?",
        answer: [
          "ASCII art whose outlines are drawn with line characters instead of being left to the shading. It reads more like a drawing, and contours stay sharp even with few characters.",
        ],
      },
      {
        question: "How do I get only the outlines?",
        answer: [
          "Choose the Custom character set and clear its field. With no characters to shade with, only the line characters are drawn, on a blank background.",
        ],
      },
      {
        question: "Can I save it as text?",
        answer: [
          "Yes. Choose Text under Export to copy it or save a .txt file with one character per cell, lines included.",
        ],
      },
    ],
  },
};

/** An algorithm's guide in a language, over the English one's choices. */
export function getGuide(slug: AlgorithmId, locale: Locale): AlgorithmGuide {
  const guide = ALGORITHM_GUIDES[slug];
  if (locale === "en") return guide;
  const words = WORDS_PT_BR[slug];
  return {
    ...words,
    compare: guide.compare.map(({ slug }, n) => ({
      slug,
      look: words.compare[n],
    })),
  };
}

/** What it draws like, in a few words: "Crisp, clean, detailed". */
export const algorithmTexture = (slug: AlgorithmId, locale: Locale) =>
  getGuide(slug, locale).compare[0].look;
