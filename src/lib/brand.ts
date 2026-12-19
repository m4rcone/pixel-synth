/**
 * The mark and colors outside CSS: the logo component, the social cards and
 * the generated icons (scripts/generate-previews.mjs) read them from here.
 * Keep the colors equal to the tokens in src/app/globals.css.
 */

/**
 * The mark: a left-to-right ramp through a 4×4 Bayer matrix, literally the
 * output of an ordered-dither threshold map. [column, row] of each lit cell.
 */
export const MARK_CELLS: readonly (readonly [number, number])[] = [
  [0, 0],
  [2, 0],
  [3, 0],
  [1, 1],
  [3, 1],
  [2, 2],
  [3, 2],
  [3, 3],
];

export const BRAND_COLORS = {
  /** `--surface`: the paper every page, bar and panel sits on. */
  surface: "#151515",
  /** `--sunken`: the mat under images. */
  sunken: "#0e0e0e",
  /** `--fg`: ink, the text and the mark. */
  fg: "#f2f2f2",
  /** `--fg-strong`. */
  fgStrong: "#ffffff",
  /** `--fg-muted`: secondary text. */
  fgMuted: "#a6a6a6",
  /** `--fg-subtle`: captions. */
  fgSubtle: "#8a8a8a",
  /** `--line`: hairlines. */
  line: "#2a2a2a",
} as const;
