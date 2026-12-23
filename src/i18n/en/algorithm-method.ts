/**
 * How each algorithm decides, around what the engine's own data says of it
 * (components/algorithm-method.tsx): the rows of its fact sheet, the names
 * and notes of its diagram, and its pseudocode.
 */

/** "sixteenths", "42nds": what a kernel's weights are counted in. */
function parts(divisor: number) {
  const words: Record<number, string> = {
    2: "halves",
    3: "thirds",
    4: "quarters",
    5: "fifths",
    6: "sixths",
    8: "eighths",
    16: "sixteenths",
  };
  if (words[divisor]) return words[divisor];
  const last = divisor % 10;
  const teen = divisor % 100 >= 11 && divisor % 100 <= 13;
  const suffix =
    !teen && last === 1 ? "sts" : !teen && last === 2 ? "nds" : "ths";
  return `${divisor}${suffix}`;
}

/** What a screen draws in a cell, which its diagram shows. */
type Draws = "dots" | "lines" | "hatch";

/** The shares of a kernel, as the lines of its code add them. */
type Tap = { x: string; y: string; share: string };

const DECIDE = "  pixel = gray < t ? black : white";
const WITH_PALETTE =
  "# with a palette, t shifts the color before nearest_color";

export const ALGORITHM_METHOD = {
  facts: {
    neighbors: "Neighbors",
    weights: "Weights",
    byGray: "By gray level",
    carried: "Error carried",
    all: "All",
    memory: "Error memory",
    pixels: (count: number) => `${count} pixels`,
    classes: "Class matrix",
    matrix: "Matrix",
    levels: "Gray levels",
    mix: "Color mix",
    mixed: (colors: number) => `${colors} palette colors`,
    dots: "Default screen",
    lines: "Default lines",
    screen: (size: number, angle: number) => `${size} px at ${angle}°`,
    cell: "Cell",
    edges: "Edge filter",
    sobel: "Sobel, 3×3",
    ramp: "Default ramp",
    characters: (count: number) => `${count} characters`,
    thresholds: "Thresholds",
    random: "Random, seeded",
    scan: "Scan",
    scans: {
      serpentine: "Serpentine",
      raster: "Left to right",
      curve: "Hilbert curve",
      classes: "Class by class",
      any: "Any order",
    },
  },

  diagrams: {
    /** A grid's rows and columns, for a screen reader. */
    row: (n: number) => `Row ${n}`,
    column: (n: number) => `Column ${n}`,

    weights: {
      title: "Error weights",
      caption: (divisor: number) =>
        `Error diffusion weights, as a fraction of ${divisor}, by position relative to the current pixel`,
      note: (divisor: number) =>
        `Shares of the rounding error, in ${parts(divisor)}.`,
      dropped: (share: string) => `The other ${share} is dropped.`,
      mirrored: "Mirrored on right-to-left rows.",
      /** Where a neighbor is from the current pixel. */
      columns: (steps: number) =>
        steps === 0
          ? "Same column"
          : `${Math.abs(steps)} ${steps < 0 ? "left" : "right"}`,
      rows: (steps: number) => (steps === 0 ? "Same row" : `${steps} below`),
      pixel: "pixel",
      current: "Current pixel",
    },
    variable: {
      title: "Weights by gray level",
      caption: "Share of the error each neighbor receives, by gray level",
      note: (levels: number) =>
        `Shares of the error at a few of ${levels} levels from black to mid-gray; lighter grays mirror darker ones.`,
      gray: "Gray",
      next: "Next pixel",
      behind: "Below, behind",
      below: "Below",
    },
    curve: {
      title: "Visiting order",
      caption: (side: number) =>
        `Visiting order of a Hilbert curve over ${side}×${side} pixels`,
      note: (side: number, memory: number, times: number) =>
        `How a Hilbert curve walks ${side}×${side} pixels. Each pixel gets the weighted errors of the last ${memory}, the newest ${times} times the oldest.`,
    },
    classes: {
      title: "Class matrix",
      caption: "Knuth’s class matrix: the order pixels are settled in",
      note: (side: number) =>
        `The order pixels are settled in, class 0 first, in every ${side}×${side} tile. Error only flows to higher classes.`,
    },
    matrix: {
      title: "Threshold matrix",
      caption: "Threshold ranks",
      cornerCaption: (shown: number, side: number) =>
        `Threshold ranks, top-left ${shown}×${shown} of ${side}×${side}`,
      note: (last: number) =>
        `Ranks 0 to ${last}, tiled across the image: a pixel turns white once its brightness passes its rank.`,
      corner: (shown: number, side: number) =>
        `Top-left ${shown}×${shown} of ${side}×${side}.`,
    },
    screen: {
      titles: {
        dots: "Screen cell",
        lines: "Line cell",
        hatch: "Hatch cell",
      } satisfies Record<Draws, string> as Record<Draws, string>,
      caption: (draws: Draws, size: number) =>
        `Threshold ranks of one ${size}×${size} ${{ dots: "dot", lines: "line", hatch: "hatch" }[draws]} cell at 0°`,
      notes: {
        dots: (size: number) =>
          `Ranks in one ${size}×${size} cell at 0°: the center inks first, and the dot grows as the tone darkens.`,
        lines: (size: number) =>
          `Ranks across one ${size}-pixel line spacing at 0°: the middle inks first, and the line widens as the tone darkens.`,
        /** `start` is the tone at which the second set begins, in percent. */
        hatch: (size: number, start: number) =>
          `Ranks in one ${size}×${size} cell at 0°: the middle rows ink first, a line that widens; at ${start}% ink the middle columns start across it, and once both are as thick they widen together.`,
      },
    },
    edges: {
      title: "Line characters",
      caption: "The line character of each edge direction",
      label: "Edge",
      directions: {
        upright: "Upright",
        rising: "Rising",
        level: "Level",
        falling: "Falling",
      },
      note: "The character a cell takes when an edge crosses it, by the edge’s direction; each covers 45°. The other cells take a character by tone.",
    },
    ramp: {
      title: "Character ramp",
      caption:
        "The standard ramp, lightest first, with the pixels each character inks",
      label: "Ink",
      note: (cell: string, count: number) =>
        `The standard ramp, sorted by the pixels each character inks in its ${cell} cell. The ${count} characters share the tones equally, from blank to full.`,
    },
    character: "Character",
    space: "Space",
    random: {
      title: "Thresholds",
      note: "A random threshold for every pixel, from a seeded generator: the grain holds still while you edit, and Reroll draws a new one.",
    },
  },

  code: {
    caption:
      "Pseudocode, written from the weights and matrices the editor runs.",

    diffusion: (serpentine: boolean, taps: Tap[]) => [
      "for each row y, top to bottom:",
      ...(serpentine
        ? [
            "  # odd rows go right to left, mirroring dx",
            "  for each x in the row:",
          ]
        : ["  for each x, left to right:"]),
      "    old = pixel[x][y]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    error = old - new",
      ...taps.map(
        ({ x, y, share }) => `    pixel[${x}][${y}] += error * ${share}`,
      ),
    ],
    variable: () => [
      "W = 128 rows of weights (r, dl, d), black to mid-gray",
      "for each row y, top to bottom:",
      "  # odd rows go right to left, mirroring dx",
      "  for each x in the row:",
      "    old = pixel[x][y]",
      "    level = original[x][y]  # 0…255",
      "    (r, dl, d) = W[min(level, 255 - level)]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    error = (old - new) / (r + dl + d)",
      "    pixel[x+1][y  ] += error * r",
      "    pixel[x-1][y+1] += error * dl",
      "    pixel[x  ][y+1] += error * d",
    ],
    curve: (memory: number, weights: readonly number[]) => [
      `queue = last ${memory} errors, oldest first, all 0`,
      `w = ${weights.join(", ")}`,
      "for each pixel along a Hilbert curve:",
      `  old = pixel + sum(queue[i] * w[i]) / ${weights.at(-1)}`,
      "  new = nearest_color(old)",
      "  drop the oldest error",
      "  queue.append(pixel - new)  # the original value",
      "  pixel = new",
    ],
    classes: (side: number) => [
      `C = ${side}×${side} class matrix, tiled`,
      `for each class k = 0 … ${side * side - 1}:`,
      "  for each pixel (x, y) with C[x][y] = k:",
      "    old = pixel[x][y]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    later = neighbors with C > k",
      "    # 2 for sides, 1 for corners",
      "    for each n in later:",
      "      pixel[n] += (old - new) * weight[n] / sum(weight[later])",
    ],
    matrix: (side: number) => [
      `M = ${side}×${side} matrix of ranks 0…${side * side - 1}`,
      "for each pixel (x, y):",
      `  t = (M[y mod ${side}][x mod ${side}] + 0.5) / ${side * side} * 255`,
      DECIDE,
      WITH_PALETTE,
    ],
    knoll: () => [
      "M = 4×4 matrix of ranks 0…15",
      "for each color c in the image:",
      "  mix = [], error = 0",
      "  repeat 16 times:",
      "    pick = nearest_color(c + error)",
      "    mix.append(pick)",
      "    error += c - pick",
      "  sort mix dark to light",
      "for each pixel (x, y):",
      "  pixel = mix of its color [M[y mod 4][x mod 4]]",
      "# in 1-bit, or matched by brightness: Bayer 4×4",
    ],
    yliluoma: () => [
      "M = 8×8 matrix of ranks 0…63",
      "for each color c in the image:",
      "  for each pair (a, b) of palette colors, s = 0…64:",
      "    mixed = a + (b - a) * s / 64",
      "    score = difference(c, mixed)",
      "          + 0.1 * (|s/64 - 0.5| + 0.5) * difference(a, b)",
      "  keep the pair and s with the lowest score",
      "for each pixel (x, y):",
      "  pixel = M[y mod 8][x mod 8] < s ? b : a",
      "# in 1-bit, or matched by brightness: Bayer 8×8",
    ],
    dots: () => [
      "for each pixel (x, y):",
      "  (u, v) = (x, y) rotated by the angle, in cells",
      "  (a, b) = distance from its cell center (0…1)",
      "  s = spot(a, b)  # round, ellipse, square, diamond or cross",
      "  # rank: share of pixels with a smaller s",
      "  t = 1 - rank(s)  # the center inks first",
      "  pixel = gray < t * 255 ? ink : paper",
      WITH_PALETTE,
    ],
    lines: () => [
      "for each pixel (x, y):",
      "  # u along the lines, v across, in line spacings",
      "  (u, v) = (x, y) rotated by the screen angle",
      "  v += displacement * blurred_gray / 255",
      "  v += wave * sin(2π * u / wavelength)",
      "  d = distance from v to its line's middle (0…1)",
      "  t = 1 - d",
      "  pixel = gray < t * 255 ? ink : paper",
      WITH_PALETTE,
    ],
    /** `start` is where the second set begins, as a share of ink. */
    hatch: (start: number) => [
      "for each pixel (x, y):",
      "  # u along the first lines, v across, in line spacings",
      "  (u, v) = (x, y) rotated by the screen angle",
      "  d1 = distance from v to its line's middle (0…1)",
      "  d2 = distance from u to its crossing line's middle (0…1)",
      `  # the first set waits at ${start} for the second to catch up`,
      `  s = min(d1 <= ${start} ? d1 : d1 + ${start}, d2 + ${start})`,
      "  # rank: share of pixels with a smaller s",
      "  t = 1 - rank(s)",
      "  pixel = gray < t * 255 ? ink : paper",
      WITH_PALETTE,
    ],
    ascii: (cell: string) => [
      "ramp = the set's characters, sorted by ink, lightest first",
      `for each cell of ${cell} pixels:`,
      "  g = mean gray of the cell's pixels",
      "  t = g / 255  # or 1 - g / 255 for dark characters",
      "  n = length(ramp)",
      "  draw ramp[min(n - 1, floor(t * n))] in the cell",
      "# with a palette, a cell is two colors: the darkest behind,",
      "# and in front the one whose mix with it comes closest",
    ],
    edges: (cell: string) => [
      `for each cell of ${cell} pixels:`,
      "  xx = yy = xy = 0",
      "  for each pixel of the cell:",
      "    (gx, gy) = Sobel gradient of the gray",
      "    xx += gx * gx;  yy += gy * gy;  xy += gx * gy",
      "  strong = xx + yy >= bar² * pixels  # bar: the Edges setting",
      "  steady = hypot(xx - yy, 2 * xy) >= 0.4 * (xx + yy)",
      "  if strong and steady:",
      "    a = atan2(2 * xy, xx - yy) / 2  # the gradient's direction",
      "    draw | / - or \\, whichever runs across a",
      "  else:",
      "    draw the cell's character by tone, as ASCII does",
    ],
    random: () => [
      "seed the random generator",
      "for each pixel (x, y):",
      "  t = random() * 255",
      DECIDE,
      WITH_PALETTE,
    ],
  },
};

export type AlgorithmMethodTexts = typeof ALGORITHM_METHOD;
