/**
 * Single source of truth for the dithering algorithm catalog.
 *
 * `slug` doubles as the algorithm id used by the editor and as the public
 * anchor (`/algorithms#algorithm-<slug>`) and detail URL
 * (`/algorithms/<slug>`) — never change an existing slug.
 */

export const ALGORITHM_CATEGORIES = [
  {
    id: "error-diffusion",
    name: "Error diffusion",
    description:
      "Each pixel is rounded to black or white and the rounding error is pushed onto the neighbors still to be processed. Organic and detailed.",
  },
  {
    id: "ordered",
    name: "Ordered",
    description:
      "Each pixel is compared with a threshold matrix tiled across the image. Fast, parallel and deliberately textured.",
  },
  {
    id: "noise",
    name: "Noise-based",
    description:
      "Thresholds come from noise instead of a fixed pattern, trading structure for grain.",
  },
  {
    id: "screen",
    name: "Halftone screen",
    description:
      "A grid of dots or lines, turned to an angle like a print screen, grows with the tone. Screen size, angle and dot shape are adjustable.",
  },
  {
    id: "ascii",
    name: "ASCII",
    description:
      "The image is cut into cells and each becomes a character of a built-in pixel font, picked by its tone. Choose the characters, type your own or flow a text across the image.",
  },
] as const;

export type AlgorithmCategory = (typeof ALGORITHM_CATEGORIES)[number]["id"];

export type AlgorithmInfo = {
  slug: string;
  /** Full display name. */
  name: string;
  /** Compact name for tight UI (selects, steppers, footer). */
  shortName: string;
  category: AlgorithmCategory;
  era: "classic" | "modern";
  description: string;
  /**
   * How involved the method is, not its speed: "low" for a fixed threshold
   * per pixel or a character per cell, "medium" for error diffusion
   * (sequential, with an error buffer), a rotated screen or edges found
   * first, "high" when the threshold matrix itself is built by optimization
   * (void-and-cluster) or each color's mix of palette colors is searched
   * for (Knoll, Yliluoma).
   */
  complexity: "low" | "medium" | "high";
  year: string | null;
  author: string | null;
  /**
   * A palette (matched by color) to show it with, for algorithms that only
   * differ from others with one: in 1-bit, Knoll is Bayer 4×4.
   */
  previewPalette?: { id: string; name: string };
  /**
   * For the algorithms that mix palette colors: the one they come down to
   * where there are no colors to mix (1-bit, CMYK's inks, a palette matched
   * by brightness), pixel for pixel.
   */
  unmixed?: string;
};

/**
 * The algorithm picker's swatches, in one sprite: a gray ramp, dark to light,
 * dithered with each algorithm (in its `previewPalette` where it has one),
 * stacked in catalog order, then the ramp without dithering. Each is
 * `width` × `height` px.
 */
export const ALGORITHM_SWATCHES = {
  src: "/specimens/swatches.png",
  width: 48,
  height: 24,
} as const;

export const ALGORITHMS = [
  {
    slug: "floyd-steinberg",
    name: "Floyd–Steinberg",
    shortName: "Floyd–Steinberg",
    category: "error-diffusion",
    era: "classic",
    description:
      "Diffuses the quantization error across 4 neighboring pixels. Produces smooth and detailed results with an excellent balance between quality and performance.",
    complexity: "medium",
    year: "1976",
    author: "Robert W. Floyd & Louis Steinberg",
  },
  {
    slug: "jarvis-judice-and-ninke-jjn",
    name: "Jarvis, Judice, and Ninke (JJN)",
    shortName: "Jarvis–Judice–Ninke",
    category: "error-diffusion",
    era: "classic",
    description:
      "Spreads the error over 12 neighbors for smoother, more natural textures, at a slower speed.",
    complexity: "medium",
    year: "1976",
    author: "J.F. Jarvis, C.N. Judice & W.H. Ninke",
  },
  {
    slug: "stucki",
    name: "Stucki",
    shortName: "Stucki",
    category: "error-diffusion",
    era: "classic",
    description:
      "The reach of JJN with weights that are powers of two. Produces sharper results with excellent detail preservation.",
    complexity: "medium",
    year: "1981",
    author: "Peter Stucki",
  },
  {
    slug: "burkes",
    name: "Burkes",
    shortName: "Burkes",
    category: "error-diffusion",
    era: "classic",
    description:
      "A faster variant of Stucki with comparable quality. Uses diffusion across two lines for efficient processing.",
    complexity: "medium",
    year: "1988",
    author: "Daniel Burkes",
  },
  {
    slug: "sierra",
    name: "Sierra",
    shortName: "Sierra",
    category: "error-diffusion",
    era: "classic",
    description:
      "Balances quality and performance with a three-line diffusion. Produces natural and crisp textures.",
    complexity: "medium",
    year: "1989",
    author: "Frankie Sierra",
  },
  {
    slug: "two-row-sierra",
    name: "Two-Row Sierra",
    shortName: "Two-Row Sierra",
    category: "error-diffusion",
    era: "classic",
    description:
      "Reduced version of Sierra using two diffusion rows. Faster execution with slight quality loss.",
    complexity: "medium",
    year: "1990",
    author: "Frankie Sierra",
  },
  {
    slug: "sierra-lite",
    name: "Sierra Lite",
    shortName: "Sierra Lite",
    category: "error-diffusion",
    era: "classic",
    description:
      "Lightweight and fast variant of Sierra, ideal for real-time applications or previews.",
    complexity: "medium",
    year: "1990",
    author: "Frankie Sierra",
  },
  {
    slug: "atkinson",
    name: "Atkinson",
    shortName: "Atkinson",
    category: "error-diffusion",
    era: "classic",
    description:
      "Passes on only 3/4 of the error, so highlights and shadows clip to clean white and black. The crisp, stippled look of the early Macintosh.",
    complexity: "medium",
    year: "1984",
    author: "Bill Atkinson (Apple)",
  },
  {
    slug: "dot-diffusion",
    name: "Dot Diffusion",
    shortName: "Dot Diffusion",
    category: "error-diffusion",
    era: "classic",
    description:
      "Settles pixels in the order of an 8×8 class matrix and hands each error to the neighbors still to come. An even, worm-free texture whose changes stay local.",
    complexity: "medium",
    year: "1987",
    author: "Donald E. Knuth",
  },
  {
    slug: "riemersma",
    name: "Riemersma",
    shortName: "Riemersma",
    category: "error-diffusion",
    era: "modern",
    description:
      "Walks the image along a Hilbert curve and corrects each pixel by the error of the last 16. No row streaks: an organic, slightly clumpy grain.",
    complexity: "medium",
    year: "1998",
    author: "Thiadmer Riemersma",
  },
  {
    slug: "ostromoukhov",
    name: "Ostromoukhov",
    shortName: "Ostromoukhov",
    category: "error-diffusion",
    era: "modern",
    description:
      "Error diffusion with weights that change with the gray level, tuned so every tone comes out as blue noise. Floyd–Steinberg's detail without its worms.",
    complexity: "medium",
    year: "2001",
    author: "Victor Ostromoukhov",
  },
  {
    slug: "bayer-2-2",
    name: "Bayer 2×2",
    shortName: "Bayer 2×2",
    category: "ordered",
    era: "classic",
    description:
      "Smallest Bayer matrix. Produces visible patterns and a distinct pixelated look.",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "bayer-4-4",
    name: "Bayer 4×4",
    shortName: "Bayer 4×4",
    category: "ordered",
    era: "classic",
    description:
      "Common Bayer matrix. Strikes a balance between smoothness and perceptible patterning.",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "bayer-8-8",
    name: "Bayer 8×8",
    shortName: "Bayer 8×8",
    category: "ordered",
    era: "classic",
    description:
      "Larger Bayer matrix that minimizes visible patterns, resulting in smoother gradients.",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "clustered-dot-halftone-ordered",
    name: "Clustered Dot (Halftone Ordered)",
    shortName: "Clustered Dot",
    category: "ordered",
    era: "classic",
    description:
      "Groups pixels to simulate offset printing. Ideal for ink-dot or halftone-style appearances.",
    complexity: "low",
    year: "1980s",
    author: "Various researchers",
  },
  {
    slug: "blue-noise",
    name: "Blue Noise",
    shortName: "Blue Noise",
    category: "ordered",
    era: "modern",
    description:
      "Compares each pixel with a tiled blue-noise threshold matrix. Dots spread evenly with no visible grid, for a fine, natural grain.",
    complexity: "high",
    year: "1993",
    author: "Robert Ulichney",
  },
  {
    slug: "knoll",
    name: "Knoll Pattern Dither",
    shortName: "Knoll",
    category: "ordered",
    era: "modern",
    description:
      "For palettes: mixes 16 palette colors that average to each pixel and lets a Bayer matrix pick one. Ordered dithering that keeps colors true; in 1-bit it is Bayer 4×4.",
    complexity: "high",
    year: "1999",
    author: "Thomas Knoll (Adobe)",
    previewPalette: { id: "pico8", name: "PICO-8" },
    unmixed: "bayer-4-4",
  },
  {
    slug: "yliluoma",
    name: "Yliluoma Ordered Dither",
    shortName: "Yliluoma",
    category: "ordered",
    era: "modern",
    description:
      "For palettes: finds the two colors and the mix that best match each pixel, then an 8×8 Bayer matrix lays them out. Clean, low-noise patterns; in 1-bit it is Bayer 8×8.",
    complexity: "high",
    year: "2011",
    author: "Joel Yliluoma",
    previewPalette: { id: "pico8", name: "PICO-8" },
    unmixed: "bayer-8-8",
  },
  {
    slug: "random-dither",
    name: "Random Dither",
    shortName: "Random",
    category: "noise",
    era: "modern",
    description:
      "Compares each pixel with a random threshold, for a coarse, grainy texture.",
    complexity: "low",
    year: null,
    author: null,
  },
  {
    slug: "void-and-cluster",
    name: "Void-and-Cluster",
    shortName: "Void-and-Cluster",
    category: "noise",
    era: "modern",
    description:
      "Generates a procedurally balanced distribution of dots and voids. Produces a smooth, organic texture.",
    complexity: "high",
    year: "1993",
    author: "Robert Ulichney",
  },
  {
    slug: "halftone",
    name: "Halftone",
    shortName: "Halftone",
    category: "screen",
    era: "classic",
    description:
      "Round, elliptical, square, diamond or cross-shaped dots on an angled grid that grow with the shadows, like newsprint. Set the screen size and angle.",
    complexity: "medium",
    year: "1880s",
    author: "Frederic Ives",
  },
  {
    slug: "line-screen",
    name: "Line Screen",
    shortName: "Line Screen",
    category: "screen",
    era: "classic",
    description:
      "Parallel lines whose thickness follows the tone, like an engraving or a banknote. Set the line spacing and angle, let the light lift the lines like an oscilloscope, or make them wave.",
    complexity: "medium",
    year: null,
    author: null,
  },
  {
    slug: "cross-hatch",
    name: "Cross-Hatch",
    shortName: "Cross-Hatch",
    category: "screen",
    era: "classic",
    description:
      "Parallel lines that thicken with the tone, crossed by a second set in the shadows, like a pen drawing or an etching. Set the line spacing and angle.",
    complexity: "medium",
    year: null,
    author: null,
  },
  {
    slug: "ascii",
    name: "ASCII",
    shortName: "ASCII",
    category: "ascii",
    era: "classic",
    description:
      "Turns the image into characters: each cell takes the one whose ink matches its tone, from a ramp like .:-=+*#%@, block shades, digits, your own characters or your text.",
    complexity: "low",
    year: "1960s",
    author: null,
  },
  {
    slug: "edge-ascii",
    name: "Edge ASCII",
    shortName: "Edge ASCII",
    category: "ascii",
    era: "modern",
    description:
      "ASCII with drawn outlines: cells an edge crosses take the line character that follows it (| / - \\), the rest shade by tone.",
    complexity: "medium",
    year: null,
    author: null,
  },
] as const satisfies readonly AlgorithmInfo[];

export type AlgorithmId = (typeof ALGORITHMS)[number]["slug"];

export type Algorithm = (typeof ALGORITHMS)[number];

const bySlug = new Map<string, Algorithm>(
  ALGORITHMS.map((algorithm) => [algorithm.slug, algorithm]),
);

export function getAlgorithm(slug: string): Algorithm | undefined {
  return bySlug.get(slug);
}

export function isAlgorithmId(value: string): value is AlgorithmId {
  return bySlug.has(value);
}

export function getCategory(category: AlgorithmCategory) {
  return ALGORITHM_CATEGORIES.find((c) => c.id === category)!;
}

/** The palette an algorithm is shown with; null for 1-bit. */
export function previewPalette(algorithm: AlgorithmInfo) {
  return algorithm.previewPalette ?? null;
}

/**
 * What an algorithm that mixes palette colors gives where there are none
 * to mix (see `unmixed`); null for the others.
 */
export function unmixedAlgorithm(algorithm: AlgorithmInfo): Algorithm | null {
  return algorithm.unmixed ? (getAlgorithm(algorithm.unmixed) ?? null) : null;
}

/** Name before the word "dithering": "Random Dither" reads "Random". */
export function ditheringName(algorithm: Pick<AlgorithmInfo, "name">) {
  return algorithm.name.replace(/ Dither$/, "");
}

export function getCategoryName(category: AlgorithmCategory) {
  return getCategory(category).name;
}

export function algorithmsByCategory() {
  return ALGORITHM_CATEGORIES.map((category) => ({
    ...category,
    algorithms: ALGORITHMS.filter((a) => a.category === category.id),
  }));
}
