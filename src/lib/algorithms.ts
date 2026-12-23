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
  },
  {
    id: "ordered",
    name: "Ordered",
  },
  {
    id: "noise",
    name: "Noise-based",
  },
  {
    id: "screen",
    name: "Halftone screen",
  },
  {
    id: "ascii",
    name: "ASCII",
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
    complexity: "medium",
    year: "1976",
    author: "Robert W. Floyd & Louis Steinberg",
  },
  {
    slug: "jarvis-judice-and-ninke-jjn",
    name: "Jarvis, Judice, and Ninke (JJN)",
    shortName: "Jarvis–Judice–Ninke",
    category: "error-diffusion",
    complexity: "medium",
    year: "1976",
    author: "J. F. Jarvis, C. N. Judice & W. H. Ninke",
  },
  {
    slug: "stucki",
    name: "Stucki",
    shortName: "Stucki",
    category: "error-diffusion",
    complexity: "medium",
    year: "1981",
    author: "Peter Stucki",
  },
  {
    slug: "burkes",
    name: "Burkes",
    shortName: "Burkes",
    category: "error-diffusion",
    complexity: "medium",
    year: "1988",
    author: "Daniel Burkes",
  },
  {
    slug: "sierra",
    name: "Sierra",
    shortName: "Sierra",
    category: "error-diffusion",
    complexity: "medium",
    year: "1989",
    author: "Frankie Sierra",
  },
  {
    slug: "two-row-sierra",
    name: "Two-Row Sierra",
    shortName: "Two-Row Sierra",
    category: "error-diffusion",
    complexity: "medium",
    year: "1990",
    author: "Frankie Sierra",
  },
  {
    slug: "sierra-lite",
    name: "Sierra Lite",
    shortName: "Sierra Lite",
    category: "error-diffusion",
    complexity: "medium",
    year: "1990",
    author: "Frankie Sierra",
  },
  {
    slug: "atkinson",
    name: "Atkinson",
    shortName: "Atkinson",
    category: "error-diffusion",
    complexity: "medium",
    year: "1984",
    author: "Bill Atkinson (Apple)",
  },
  {
    slug: "dot-diffusion",
    name: "Dot Diffusion",
    shortName: "Dot Diffusion",
    category: "error-diffusion",
    complexity: "medium",
    year: "1987",
    author: "Donald E. Knuth",
  },
  {
    slug: "riemersma",
    name: "Riemersma",
    shortName: "Riemersma",
    category: "error-diffusion",
    complexity: "medium",
    year: "1998",
    author: "Thiadmer Riemersma",
  },
  {
    slug: "ostromoukhov",
    name: "Ostromoukhov",
    shortName: "Ostromoukhov",
    category: "error-diffusion",
    complexity: "medium",
    year: "2001",
    author: "Victor Ostromoukhov",
  },
  {
    slug: "bayer-2-2",
    name: "Bayer 2×2",
    shortName: "Bayer 2×2",
    category: "ordered",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "bayer-4-4",
    name: "Bayer 4×4",
    shortName: "Bayer 4×4",
    category: "ordered",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "bayer-8-8",
    name: "Bayer 8×8",
    shortName: "Bayer 8×8",
    category: "ordered",
    complexity: "low",
    year: "1973",
    author: "Bryce Bayer",
  },
  {
    slug: "clustered-dot-halftone-ordered",
    name: "Clustered Dot (Halftone Ordered)",
    shortName: "Clustered Dot",
    category: "ordered",
    complexity: "low",
    year: "1980s",
    author: "Various researchers",
  },
  {
    slug: "blue-noise",
    name: "Blue Noise",
    shortName: "Blue Noise",
    category: "ordered",
    complexity: "high",
    year: "1993",
    author: "Robert Ulichney",
  },
  {
    slug: "knoll",
    name: "Knoll Pattern Dither",
    shortName: "Knoll",
    category: "ordered",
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
    complexity: "low",
    year: null,
    author: null,
  },
  {
    slug: "void-and-cluster",
    name: "Void-and-Cluster",
    shortName: "Void-and-Cluster",
    category: "noise",
    complexity: "high",
    year: "1993",
    author: "Robert Ulichney",
  },
  {
    slug: "halftone",
    name: "Halftone",
    shortName: "Halftone",
    category: "screen",
    complexity: "medium",
    year: "1880s",
    author: "Frederic Ives",
  },
  {
    slug: "line-screen",
    name: "Line Screen",
    shortName: "Line Screen",
    category: "screen",
    complexity: "medium",
    year: null,
    author: null,
  },
  {
    slug: "cross-hatch",
    name: "Cross-Hatch",
    shortName: "Cross-Hatch",
    category: "screen",
    complexity: "medium",
    year: null,
    author: null,
  },
  {
    slug: "ascii",
    name: "ASCII",
    shortName: "ASCII",
    category: "ascii",
    complexity: "low",
    year: "1960s",
    author: null,
  },
  {
    slug: "edge-ascii",
    name: "Edge ASCII",
    shortName: "Edge ASCII",
    category: "ascii",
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

export function algorithmsByCategory() {
  return ALGORITHM_CATEGORIES.map((category) => ({
    ...category,
    algorithms: ALGORITHMS.filter((a) => a.category === category.id),
  }));
}
