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
  /** `--board`: the dark page every view sits on. */
  board: "#1b1b1b",
  /** `--well`: neutral image well. */
  well: "#0b0b0b",
  /** `--sheet`: light paper, the chrome over the board. */
  sheet: "#f4f4f1",
  /** `--fg` on the board. */
  fg: "#e8e8e8",
  /** `--fg-strong` on the board. */
  fgStrong: "#ffffff",
  /** `--fg-muted` on the board. */
  fgMuted: "#a8a8a8",
  /** `--fg` on the sheet. */
  ink: "#111111",
  /** `--fg-muted` on the sheet. */
  inkMuted: "#5c5c5c",
  /** `--primary`: selection and the primary action. */
  primary: "#2f5bff",
  /** `--accent` on the board. */
  accent: "#7c95ff",
  /** `--line-strong` on the board. */
  lineStrong: "rgba(255, 255, 255, 0.24)",
} as const;
