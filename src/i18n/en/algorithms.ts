import { PANEL } from "@/i18n/en/panel";
import {
  ALGORITHMS,
  type Algorithm,
  type AlgorithmCategory,
  type AlgorithmId,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import type { FaqEntry, FaqPart } from "@/lib/faq";

const algorithm = (slug: AlgorithmId): FaqPart => ({
  text: PANEL.algorithms[slug],
  href: `/algorithms/${slug}`,
});

/**
 * The algorithms' pages: the library's own, and what the page of each one
 * shares with the others. An algorithm's own words are in
 * lib/algorithm-guides.ts and, translated, in i18n/pt-br/algorithm-guides.ts;
 * those around its diagram and its code, in algorithm-method.ts.
 */
export const ALGORITHM_PAGES = {
  index: {
    title: "Dithering Algorithms Compared",
    description: `Compare ${ALGORITHMS.length} dithering algorithms on the same portrait: Floyd–Steinberg, Atkinson, Bayer, blue noise, halftone, ASCII and more, each with how it works.`,
    name: "Algorithms",
    /** What the library is, for search engines. */
    collection: "Dithering algorithms",
    heading: "Dithering algorithms, on the same face",
    text: `One marble bust through all ${ALGORITHMS.length}. What changes is where the dots go: handed on from pixel to pixel, set by a grid or by noise, grown into a print screen, or turned into characters.`,
    open: "Try them on your image",

    filter: "Show algorithms",
    all: "All",
    showing: (count: number, family: string) =>
      `Showing the ${count} ${family} algorithms`,

    /** Where to start, by what the picture is for. */
    picks: "Which one to start with",
    uses: [
      {
        use: "A photo in one color",
        text: [
          algorithm("floyd-steinberg"),
          " keeps gradients and fine detail. ",
          algorithm("atkinson"),
          " lets go of some of both for more contrast, the look of the first Macintosh.",
        ],
      },
      {
        use: "A GIF",
        text: [
          algorithm("bayer-4-4"),
          " or ",
          algorithm("blue-noise"),
          ". Their dots stay where they are from one frame to the next, while error diffusion flickers.",
        ],
      },
      {
        use: "A poster, a shirt or a riso print",
        text: [
          algorithm("halftone"),
          ", ",
          algorithm("line-screen"),
          " or ",
          algorithm("cross-hatch"),
          ". You set the size and the angle of the screen, and it exports as vectors with a layer per ink.",
        ],
      },
      {
        use: "Pixel art",
        text: [
          algorithm("bayer-2-2"),
          " or ",
          algorithm("bayer-4-4"),
          ", with a small palette and a small Output size, so each dot shows.",
        ],
      },
      {
        use: "Many colors out of a few",
        text: [
          algorithm("yliluoma"),
          " and ",
          algorithm("knoll"),
          " look for mixes of the palette’s colors that come close to each pixel, then lay them out on a grid.",
        ],
      },
      {
        use: "A laser engraver",
        text: [
          algorithm("stucki"),
          " or ",
          algorithm("atkinson"),
          ": crisp dots, well apart, that a laser can burn one by one.",
        ],
      },
      {
        use: "Text",
        text: [
          algorithm("ascii"),
          " draws with characters, and ",
          algorithm("edge-ascii"),
          " also traces the outlines. Either can be copied as text or saved as a .txt file.",
        ],
      },
    ] as { use: string; text: FaqPart[] }[],

    demo: {
      title: "Error diffusion, one pixel at a time",
      text: "Each pixel turns black or white, and what that changed in brightness goes to neighbors still to come. Pick another way to share it and the texture changes.",
    },

    faq: [
      {
        question:
          "What is the difference between error diffusion and ordered dithering?",
        answer: [
          "Error diffusion rounds a pixel to the nearest color and hands the difference to the pixels after it, so dots gather wherever the image needs them. Ordered dithering compares each pixel with a fixed grid of thresholds, which gives a regular pattern. The first looks organic and keeps more detail; the second is graphic, and holds still in a GIF.",
        ],
      },
      {
        question: "Which dithering algorithm is best?",
        answer: [
          "It depends on what the picture is for. For a photograph, ",
          algorithm("floyd-steinberg"),
          " is the usual first choice, and ",
          algorithm("ostromoukhov"),
          " gives a more even grain without its worm-like streaks. The surest way is to try them: the editor shows each one on your image as you move down its list.",
        ],
      },
      {
        question: "Is halftone a kind of dithering?",
        answer: [
          "Yes. Both draw a tone with dots of a few colors. Dithering usually changes how many dots there are, all the size of a pixel, while a halftone keeps them on a grid and changes how large each one is. PixelSynth does both. See the ",
          { text: "halftone effect", href: "/effects/halftone" },
          ".",
        ],
      },
    ] as FaqEntry[],

    card: {
      title: "Dithering algorithms",
      text: `${ALGORITHMS.length} of them on the same face, from error diffusion to ASCII.`,
      alt: "One marble bust through six dithering algorithms",
    },
  },

  /** What each family is, over its algorithms. */
  families: {
    "error-diffusion":
      "Each pixel is rounded to black or white and the rounding error is pushed onto the neighbors still to be processed. Organic and detailed.",
    ordered:
      "Each pixel is compared with a threshold matrix tiled across the image. Fast, parallel and deliberately textured.",
    noise:
      "Thresholds come from noise instead of a fixed pattern, trading structure for grain.",
    screen:
      "A grid of dots or lines, turned to an angle like a print screen, grows with the tone. Screen size, angle and dot shape are adjustable.",
    ascii:
      "The image is cut into cells and each becomes a character of a built-in pixel font, picked by its tone. Choose the characters, type your own or flow a text across the image.",
  } satisfies Record<AlgorithmCategory, string> as Record<
    AlgorithmCategory,
    string
  >,

  /** Each algorithm in a sentence or two, for search engines. */
  descriptions: {
    "floyd-steinberg":
      "Diffuses the quantization error across 4 neighboring pixels. Produces smooth and detailed results with an excellent balance between quality and performance.",
    "jarvis-judice-and-ninke-jjn":
      "Spreads the error over 12 neighbors for smoother, more natural textures, at a slower speed.",
    stucki:
      "The reach of JJN with weights that are powers of two. Produces sharper results with excellent detail preservation.",
    burkes:
      "A faster variant of Stucki with comparable quality. Uses diffusion across two lines for efficient processing.",
    sierra:
      "Balances quality and performance with a three-line diffusion. Produces natural and crisp textures.",
    "two-row-sierra":
      "Reduced version of Sierra using two diffusion rows. Faster execution with slight quality loss.",
    "sierra-lite":
      "Lightweight and fast variant of Sierra, ideal for real-time applications or previews.",
    atkinson:
      "Passes on only 3/4 of the error, so highlights and shadows clip to clean white and black. The crisp, stippled look of the early Macintosh.",
    "dot-diffusion":
      "Settles pixels in the order of an 8×8 class matrix and hands each error to the neighbors still to come. An even, worm-free texture whose changes stay local.",
    riemersma:
      "Walks the image along a Hilbert curve and corrects each pixel by the error of the last 16. No row streaks: an organic, slightly clumpy grain.",
    ostromoukhov:
      "Error diffusion with weights that change with the gray level, tuned so every tone comes out as blue noise. Floyd–Steinberg's detail without its worms.",
    "bayer-2-2":
      "Smallest Bayer matrix. Produces visible patterns and a distinct pixelated look.",
    "bayer-4-4":
      "Common Bayer matrix. Strikes a balance between smoothness and perceptible patterning.",
    "bayer-8-8":
      "Larger Bayer matrix that minimizes visible patterns, resulting in smoother gradients.",
    "clustered-dot-halftone-ordered":
      "Groups pixels to simulate offset printing. Ideal for ink-dot or halftone-style appearances.",
    "blue-noise":
      "Compares each pixel with a tiled blue-noise threshold matrix. Dots spread evenly with no visible grid, for a fine, natural grain.",
    knoll:
      "For palettes: mixes 16 palette colors that average to each pixel and lets a Bayer matrix pick one. Ordered dithering that keeps colors true; in 1-bit it is Bayer 4×4.",
    yliluoma:
      "For palettes: finds the two colors and the mix that best match each pixel, then an 8×8 Bayer matrix lays them out. Clean, low-noise patterns; in 1-bit it is Bayer 8×8.",
    "random-dither":
      "Compares each pixel with a random threshold, for a coarse, grainy texture.",
    "void-and-cluster":
      "Generates a procedurally balanced distribution of dots and voids. Produces a smooth, organic texture.",
    halftone:
      "Round, elliptical, square, diamond or cross-shaped dots on an angled grid that grow with the shadows, like newsprint. Set the screen size and angle.",
    "line-screen":
      "Parallel lines whose thickness follows the tone, like an engraving or a banknote. Set the line spacing and angle, let the light lift the lines like an oscilloscope, or make them wave.",
    "cross-hatch":
      "Parallel lines that thicken with the tone, crossed by a second set in the shadows, like a pen drawing or an etching. Set the line spacing and angle.",
    ascii:
      "Turns the image into characters: each cell takes the one whose ink matches its tone, from a ramp like .:-=+*#%@, block shades, digits, your own characters or your text.",
    "edge-ascii":
      "ASCII with drawn outlines: cells an edge crosses take the line character that follows it (| / - \\), the rest shade by tone.",
  } satisfies Record<AlgorithmId, string> as Record<AlgorithmId, string>,

  /** Its name in full: "Knoll Pattern Dither". */
  fullName: ({ name }: Algorithm): string => name,
  /** "Atkinson dithering", "Random dithering". */
  heading: ({ shortName }: Algorithm) => `${shortName} dithering`,
  /** Its page's title, before the site's name. */
  title: ({ shortName }: Algorithm) => `${shortName} Dithering: How It Works`,
  card: ({ shortName }: Algorithm, texture: string) => ({
    title: `${shortName} dithering`,
    text: `${texture}. How it works, and an editor to try it in.`,
  }),
  cardAlt: "A marble bust dithered with this algorithm",

  chooseImage: "Choose an image",
  openThis: "Open this one",
  note: "It opens in the editor with this algorithm, and stays on your device.",
  original: "The marble bust before dithering, under two colored lights",

  method: "How it works",
  /** The fact sheet's rows that come from the catalog. */
  facts: {
    author: "Author",
    authors: "Authors",
    year: "Published",
    family: "Family",
    complexity: "Complexity",
    levels: {
      low: "Low",
      medium: "Medium",
      high: "High",
    } satisfies Record<AlgorithmInfo["complexity"], string> as Record<
      AlgorithmInfo["complexity"],
      string
    >,
    animation: "In animation",
    /** How the dots behave from one frame of a GIF to the next. */
    looks: {
      still: "Stable",
      mostly: "Mostly stable",
      locally: "Flickers locally",
      flickers: "Flickers",
    },
  },

  use: {
    title: "When to use it",
    bestFor: "Best for",
    worksWith: "Goes with",
    watchOut: "Watch out for",
    animation: "In a GIF",
  },

  neighbors: "Next to its neighbors",
  works: (name: string) => `Made with ${name}`,
  next: "Next algorithm",
};

export type AlgorithmPagesTexts = typeof ALGORITHM_PAGES;
