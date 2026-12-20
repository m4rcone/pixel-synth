import type { PaletteMatch } from "@/lib/palettes";
import { relativeLuminance, SRGB_TO_LINEAR, linearToOklab } from "./color";
import { luma, type Pixels, type Rgb } from "./pixels";
import {
  ASCII_CELL,
  ASCII_LIMITS,
  asciiCharacters,
  type AsciiSettings,
} from "./settings";
import { edgeIndex, wrapIndex } from "./tile";

/*
 * ASCII: the image cut into cells, each drawn as one character of a built-in
 * pixel font. Every other look decides pixel by pixel; this one decides cell
 * by cell, then draws the character's pixels.
 */

/** The font's glyphs, and the cell each sits in: a blank column and row. */
export const GLYPH = { width: 5, height: 7 } as const;
export const CELL = ASCII_CELL;

/**
 * The font, drawn for PixelSynth: the 95 printable ASCII characters from
 * the space to the tilde, 7 rows each, a row's 5 pixels as one base-32
 * digit (the leftmost pixel is the highest bit). A unit test holds every
 * glyph as a picture: change both together.
 */
const FONT =
  "00000004444404aaa0000aavavaa4fke5u4op248j3cik8lid44800002488842842224804lel40044v4400000c48000v00000000cc01248g0ehjlphe4c4444eeh1248vv2421he26aiv22vgu11he68guhhev124888ehhehheehhf12c0cc0cc00cc0c48248g84200v0v008421248eh12404eh1dlleehhhvhhuhhuhhuehggghesihhhisvgguggvvggugggehgnhhfhhhvhhhe44444e72222ichikokihggggggvhrllhhhhhpljhhehhhhheuhhugggehhhliduhhukihfgge11uv444444hhhhhhehhhhha4hhhlllahha4ahhhhha444v1248gve88888e0g84210e22222e4ah0000000000v842000000e1fhfggmphhu00egghe11djhhf00ehvge698s8880fhhf1eggmphhh40c444e20622icggikokic44444e00qllhh00mphhh00ehhhe0uhhugg0fhhf1100mpggg00fge1u88s889600hhhjd00hhha400hhlla00ha4ah0hhhf1e00v248v244844244444448442448008l200";

const SPACE = 32;
const LAST = 126;
/** The shades of the Blocks set, lightest first, as the codes cells carry. */
const SHADES = "░▒▓█";
const SHADE = 128;

/**
 * A character's pixels in its cell, row by row (1 = ink): a font glyph, or
 * a shade filling the whole cell. `code` is a character code from the space
 * to the tilde, or SHADE + n for a shade.
 */
function glyphPixels(code: number): Uint8Array {
  const pixels = new Uint8Array(CELL.width * CELL.height);
  if (code >= SHADE) {
    const shade = code - SHADE;
    for (let p = 0; p < pixels.length; p++) {
      const x = p % CELL.width;
      const y = (p / CELL.width) | 0;
      // A quarter, a half, three quarters, all of it.
      pixels[p] =
        shade === 0
          ? +!(x & 1 || y & 1)
          : shade === 1
            ? +!((x + y) & 1)
            : shade === 2
              ? +!(x & 1 && y & 1)
              : 1;
    }
    return pixels;
  }
  for (let y = 0; y < GLYPH.height; y++) {
    const row = parseInt(FONT[(code - SPACE) * GLYPH.height + y], 32);
    for (let x = 0; x < GLYPH.width; x++) {
      pixels[y * CELL.width + x] = (row >> (GLYPH.width - 1 - x)) & 1;
    }
  }
  return pixels;
}

/** The character a cell's code stands for, as text. */
export const cellCharacter = (code: number) =>
  code >= SHADE ? SHADES[code - SHADE] : String.fromCharCode(code);

/** A glyph as rows of "#" and ".", for tests and documentation. */
export function glyphPicture(character: string): string[] {
  const shade = SHADES.indexOf(character);
  const pixels = glyphPixels(
    shade < 0 ? character.charCodeAt(0) : SHADE + shade,
  );
  return Array.from({ length: CELL.height }, (_, y) =>
    Array.from({ length: CELL.width }, (_, x) =>
      pixels[y * CELL.width + x] ? "#" : ".",
    ).join(""),
  );
}

/** The share of its cell a character inks. */
export function glyphCoverage(character: string) {
  return (
    (glyphPicture(character).join("").split("#").length - 1) /
    (CELL.width * CELL.height)
  );
}

/** The ramps that ship: which characters, before sorting by ink. */
const RAMPS = {
  standard: " .:-=+*#%@",
  detailed: Array.from({ length: LAST - SPACE + 1 }, (_, n) =>
    String.fromCharCode(SPACE + n),
  ).join(""),
  blocks: ` ${SHADES}`,
  digits: " 0123456789",
};

const rampCache = new Map<string, Uint8Array>();

/** The characters Edge ASCII draws edges with, by the way the edge runs. */
const EDGES = {
  upright: "|".charCodeAt(0),
  rising: "/".charCodeAt(0),
  level: "-".charCodeAt(0),
  falling: "\\".charCodeAt(0),
};
const EDGE_CODES: readonly number[] = Object.values(EDGES);

/**
 * The codes of a set's characters from the lightest to the heaviest (equal
 * ink: in code order), each once. A set needs two to tell tones apart: one
 * character alone gets the space for company, and a set with none is the
 * space alone, which draws nothing (in Edge ASCII, the edges alone).
 * `outline` leaves out the line characters, which Edge ASCII keeps for its
 * edges: a dash that stood for a tone would read as one.
 */
export function asciiRamp(
  { set, custom }: Pick<AsciiSettings, "set" | "custom">,
  outline = false,
) {
  const characters =
    set === "custom" ? custom : RAMPS[set as keyof typeof RAMPS];
  const key = `${set} ${+outline} ${set === "custom" ? custom : ""}`;
  const hit = rampCache.get(key);
  if (hit) return hit;
  const codes = new Set<number>();
  for (const character of characters ?? "") {
    const shade = SHADES.indexOf(character);
    const code = shade < 0 ? character.charCodeAt(0) : SHADE + shade;
    if (outline && EDGE_CODES.includes(code)) continue;
    if (shade >= 0 || (code >= SPACE && code <= LAST)) codes.add(code);
  }
  if (codes.size < 2) codes.add(SPACE);
  const ink = (code: number) =>
    glyphPixels(code).reduce((sum, pixel) => sum + pixel, 0);
  const ramp = Uint8Array.from(
    [...codes].sort((a, b) => ink(a) - ink(b) || a - b),
  );
  if (rampCache.size > 32) rampCache.clear();
  rampCache.set(key, ramp);
  return ramp;
}

/** The cells an image is cut into. */
export type AsciiGrid = {
  /** A cell's size, in pixels. */
  width: number;
  height: number;
  /** Where the first cell starts: 0, or less when the grid is shifted. */
  left: number;
  top: number;
  columns: number;
  rows: number;
};

/**
 * The grid of cells over an image, for a character size. `phase` shifts it
 * by half a cell (1: across, 2: down, 3: both), so the four inks of a CMYK
 * image put their characters between each other's instead of on top. On a
 * repeating tile (`wrap`) a shifted grid has no cell more: the half cells
 * at two opposite edges are one cell, going around.
 */
export function asciiGrid(
  width: number,
  height: number,
  size: number,
  phase = 0,
  wrap = false,
): AsciiGrid {
  const cell = { width: CELL.width * size, height: CELL.height * size };
  const left = phase & 1 ? -(cell.width >> 1) : 0;
  const top = phase & 2 ? -(cell.height >> 1) : 0;
  return {
    ...cell,
    left,
    top,
    columns: Math.ceil((wrap ? width : width - left) / cell.width),
    rows: Math.ceil((wrap ? height : height - top) / cell.height),
  };
}

/**
 * The cell of a pixel, for the row of cells starting at `row`. Going
 * around a tile, the pixels past the last column belong to the first.
 */
const cellAt = (grid: AsciiGrid, row: number, x: number) =>
  row + ((((x - grid.left) / grid.width) | 0) % grid.columns);

/** The first cell of the row of cells a row of pixels is in. */
const cellRow = (grid: AsciiGrid, y: number) =>
  ((((y - grid.top) / grid.height) | 0) % grid.rows) * grid.columns;

/**
 * The mean of a plane (`stride` values per pixel, the one at `offset`, read
 * through `table` when given) over each cell's pixels, the ones marked in
 * `transparent` left out; NaN for a cell with none.
 */
export function cellMeans(
  plane: ArrayLike<number>,
  width: number,
  height: number,
  grid: AsciiGrid,
  transparent: Uint8Array | null,
  stride = 1,
  offset = 0,
  table: ArrayLike<number> | null = null,
): Float32Array {
  const sums = new Float64Array(grid.columns * grid.rows);
  const counts = new Uint32Array(sums.length);
  for (let y = 0; y < height; y++) {
    const row = cellRow(grid, y);
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (transparent?.[p]) continue;
      const cell = cellAt(grid, row, x);
      const value = plane[p * stride + offset];
      sums[cell] += table ? table[value] : value;
      counts[cell]++;
    }
  }
  return Float32Array.from(sums, (sum, cell) => sum / counts[cell]);
}

/** A value per cell, given to each of the cell's pixels. */
export function spreadCells(
  cells: ArrayLike<number>,
  width: number,
  height: number,
  grid: AsciiGrid,
): Float32Array {
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = cellRow(grid, y);
    for (let x = 0; x < width; x++) {
      out[y * width + x] = cells[cellAt(grid, row, x)];
    }
  }
  return out;
}

/**
 * A box blur: every pixel becomes the mean of the ones up to `radius` away
 * (the image's border repeated, or with `wrap` the other side, around a
 * repeating tile).
 */
function boxBlur(
  plane: Float32Array,
  width: number,
  height: number,
  radius: number,
  wrap: boolean,
): Float32Array {
  // Along the rows, then along the columns: a running sum each way.
  const pass = (
    from: Float32Array,
    count: number,
    lines: number,
    step: number,
    stride: number,
  ) => {
    const to = new Float32Array(from.length);
    const window = 2 * radius + 1;
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      let sum = 0;
      for (let k = -radius; k <= radius; k++) {
        sum += from[start + edgeIndex(k, count, wrap) * step];
      }
      for (let n = 0; n < count; n++) {
        to[start + n * step] = sum / window;
        sum +=
          from[start + edgeIndex(n + radius + 1, count, wrap) * step] -
          from[start + edgeIndex(n - radius, count, wrap) * step];
      }
    }
    return to;
  };
  return pass(pass(plane, width, height, 1, width), height, width, width, 1);
}

/**
 * The gray an edge is looked for in: blurred over a sixth of a cell each
 * way, so a contour between two areas stays while the grain inside them
 * goes. Transparent pixels stay out of it: an opaque pixel's neighbors
 * carry what the opaque ones around them hold, so the cutout's own border
 * is no edge.
 */
function edgeGray(
  gray: Float32Array,
  width: number,
  height: number,
  radius: number,
  transparent: Uint8Array | null,
  wrap: boolean,
): Float32Array {
  if (!transparent) return boxBlur(gray, width, height, radius, wrap);
  const opaque = Float32Array.from(transparent, (mark) => +!mark);
  const held = gray.map((value, p) => value * opaque[p]);
  const sums = boxBlur(held, width, height, radius, wrap);
  const shares = boxBlur(opaque, width, height, radius, wrap);
  return sums.map((sum, p) => (shares[p] > 0 ? sum / shares[p] : 0));
}

/**
 * How much of its length an edge must hold one direction to be drawn as a
 * line: below this (a corner, a texture) the cell keeps its tone character.
 */
const EDGE_COHERENCE = 0.4;

/**
 * The gradient (in gray levels per pixel of the font, as the root of its
 * mean square over a cell) an edge needs at each end of the Edges setting:
 * a contour through a cell's middle shows from a step of about 14 gray
 * levels at 100, 57 at the default and 232 at 0.
 */
const EDGE_FAINTEST = 3;
const EDGE_STRONGEST = 50;

/**
 * The line character of every cell an edge crosses, 0 for the others: the
 * Sobel gradient of each pixel of the smoothed gray, gathered per cell into
 * a structure tensor, gives the cell's dominant direction and how strongly
 * it holds. The line runs across the gradient: light beside dark is "|",
 * light over dark "-". On a repeating tile (`wrap`) the pixels at an edge
 * have the other side's for neighbors.
 */
export function cellEdges(
  gray: Float32Array,
  width: number,
  height: number,
  grid: AsciiGrid,
  transparent: Uint8Array | null,
  edges: number,
  wrap = false,
): Uint8Array {
  const count = grid.columns * grid.rows;
  const xx = new Float64Array(count);
  const yy = new Float64Array(count);
  const xy = new Float64Array(count);
  const counts = new Uint32Array(count);
  // In font pixels, so a contour counts the same at every character size.
  const size = grid.width / CELL.width;
  const smooth = edgeGray(gray, width, height, size, transparent, wrap);
  for (let y = 0; y < height; y++) {
    const up = edgeIndex(y - 1, height, wrap) * width;
    const at = y * width;
    const down = edgeIndex(y + 1, height, wrap) * width;
    const row = cellRow(grid, y);
    for (let x = 0; x < width; x++) {
      if (transparent?.[at + x]) continue;
      const l = edgeIndex(x - 1, width, wrap);
      const r = edgeIndex(x + 1, width, wrap);
      const gx =
        ((smooth[up + r] +
          2 * smooth[at + r] +
          smooth[down + r] -
          smooth[up + l] -
          2 * smooth[at + l] -
          smooth[down + l]) *
          size) /
        8;
      const gy =
        ((smooth[down + l] +
          2 * smooth[down + x] +
          smooth[down + r] -
          smooth[up + l] -
          2 * smooth[up + x] -
          smooth[up + r]) *
          size) /
        8;
      const cell = cellAt(grid, row, x);
      xx[cell] += gx * gx;
      yy[cell] += gy * gy;
      xy[cell] += gx * gy;
      counts[cell]++;
    }
  }
  // The slider is even to the eye when the threshold falls geometrically.
  const least =
    EDGE_STRONGEST * (EDGE_FAINTEST / EDGE_STRONGEST) ** (edges / 100);
  const out = new Uint8Array(count);
  for (let cell = 0; cell < count; cell++) {
    const energy = xx[cell] + yy[cell];
    if (!counts[cell] || energy < least * least * counts[cell]) continue;
    const across = xx[cell] - yy[cell];
    const skew = 2 * xy[cell];
    if (Math.hypot(across, skew) < EDGE_COHERENCE * energy) continue;
    // The gradient's direction, -90° to 90° (y points down): the line is
    // drawn across it.
    const angle = (Math.atan2(skew, across) * 90) / Math.PI;
    out[cell] =
      Math.abs(angle) < 22.5
        ? EDGES.upright
        : Math.abs(angle) > 67.5
          ? EDGES.level
          : angle > 0
            ? EDGES.rising
            : EDGES.falling;
  }
  return out;
}

/** What an ASCII render needs beyond the character settings. */
export type AsciiOptions = AsciiSettings & {
  /** Edge ASCII: cells an edge crosses take a line character. */
  outline: boolean;
};

/** The characters of an image: one per cell. */
export type AsciiCells = {
  grid: AsciiGrid;
  /** Each cell's character code (see `cellCharacter`), row by row. */
  codes: Uint8Array;
  /**
   * How heavy each is drawn: 0 not at all, 1 as the font has it, more for
   * the bolder versions a text is drawn in.
   */
  weights: Uint8Array;
};

/** The heaviest a text's characters get, for a character size. */
const heaviest = (size: number) => 1 + 2 * size;

/**
 * Gives each cell its character. `tone` is how much of the cell the
 * character should fill, 0–1 (NaN: nothing to draw); `lines` holds the line
 * characters of Edge ASCII, which win over the tone.
 *
 * A ramp's characters share the tones equally, lightest first. A text goes
 * cell by cell in reading order, repeating, a space between its copies, and
 * takes the tone as weight: not drawn in the emptiest cells, bolder and
 * bolder in the fuller ones.
 */
export function asciiCells(
  tone: ArrayLike<number>,
  grid: AsciiGrid,
  options: AsciiOptions,
  lines: Uint8Array | null = null,
): AsciiCells {
  const count = grid.columns * grid.rows;
  const codes = new Uint8Array(count).fill(SPACE);
  const weights = new Uint8Array(count);
  const text =
    options.set === "text"
      ? `${asciiCharacters(options.text, ASCII_LIMITS.text, true).trim()} `
      : null;
  const ramp = text ? null : asciiRamp(options, options.outline);
  const levels = text ? heaviest(options.size) + 1 : ramp!.length;
  for (let cell = 0; cell < count; cell++) {
    const t = tone[cell];
    if (Number.isNaN(t)) continue;
    if (lines?.[cell]) {
      codes[cell] = lines[cell];
      weights[cell] = 1;
      continue;
    }
    const level = Math.min(levels - 1, Math.max(0, Math.floor(t * levels)));
    if (text) {
      codes[cell] = text.charCodeAt(cell % text.length);
      weights[cell] = codes[cell] === SPACE ? 0 : level;
    } else {
      codes[cell] = ramp![level];
      weights[cell] = +(codes[cell] !== SPACE);
    }
  }
  return { grid, codes, weights };
}

const stampCache = new Map<number, Uint8Array>();

/**
 * A character's pixels in a cell `size` times the font's, at a weight: from
 * 2 on, every pixel also inks the ones to its right, then the ones below,
 * a pixel more each step, until the strokes are twice as thick.
 */
function stamp(code: number, size: number, weight: number): Uint8Array {
  const key = (code << 8) | (size << 4) | weight;
  const hit = stampCache.get(key);
  if (hit) return hit;
  const glyph = glyphPixels(code);
  const width = CELL.width * size;
  const height = CELL.height * size;
  const right = Math.ceil((weight - 1) / 2);
  const below = Math.floor((weight - 1) / 2);
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!glyph[((y / size) | 0) * CELL.width + ((x / size) | 0)]) continue;
      const toX = Math.min(width - 1, x + right);
      const toY = Math.min(height - 1, y + below);
      for (let v = y; v <= toY; v++) {
        pixels.fill(1, v * width + x, v * width + toX + 1);
      }
    }
  }
  if (stampCache.size > 1024) stampCache.clear();
  stampCache.set(key, pixels);
  return pixels;
}

/**
 * Draws the characters: for every pixel, the cell's number plus one where
 * its character inks it, 0 elsewhere. On a repeating tile (`wrap`), a
 * character that starts before an edge is finished from the other side.
 */
export function drawCells(
  { grid, codes, weights }: AsciiCells,
  width: number,
  height: number,
  size: number,
  wrap = false,
): Uint32Array {
  const out = new Uint32Array(width * height);
  for (let cell = 0; cell < codes.length; cell++) {
    if (!weights[cell]) continue;
    const pixels = stamp(codes[cell], size, weights[cell]);
    const left = grid.left + (cell % grid.columns) * grid.width;
    const top = grid.top + ((cell / grid.columns) | 0) * grid.height;
    if (
      wrap &&
      (left < 0 ||
        top < 0 ||
        left + grid.width > width ||
        top + grid.height > height)
    ) {
      for (let y = 0; y < grid.height; y++) {
        const row = wrapIndex(top + y, height) * width;
        for (let x = 0; x < grid.width; x++) {
          if (pixels[y * grid.width + x]) {
            out[row + wrapIndex(left + x, width)] = cell + 1;
          }
        }
      }
      continue;
    }
    const fromX = Math.max(0, left);
    const toX = Math.min(width, left + grid.width);
    const toY = Math.min(height, top + grid.height);
    for (let y = Math.max(0, top); y < toY; y++) {
      const row = (y - top) * grid.width - left;
      for (let x = fromX; x < toX; x++) {
        if (pixels[row + x]) out[y * width + x] = cell + 1;
      }
    }
  }
  return out;
}

/** The characters as text: a line per row of cells. */
export function cellsText({ grid, codes, weights }: AsciiCells): string {
  const lines: string[] = [];
  for (let row = 0; row < grid.rows; row++) {
    let line = "";
    for (let column = 0; column < grid.columns; column++) {
      const cell = row * grid.columns + column;
      line += weights[cell] ? cellCharacter(codes[cell]) : " ";
    }
    lines.push(line);
  }
  return `${lines.join("\n")}\n`;
}

/** How a 1-bit ASCII render reads its gray. */
export type AsciiTone = {
  /** Lit pixels form the characters (light on dark) instead of unlit ones. */
  light: boolean;
  /** How far the threshold sits from the classic midpoint, in gray levels. */
  bias?: number;
  /** Which way the grid is shifted (see `asciiGrid`). */
  phase?: number;
  /** The image is a repeating tile: cells and edges go around it. */
  wrap?: boolean;
};

/**
 * The characters of a gray image (0–255): each cell's mean gray picks its
 * character, heavier for more light (`light`) or for less.
 */
export function grayCells(
  gray: Float32Array,
  width: number,
  height: number,
  options: AsciiOptions,
  { light, bias = 0, phase = 0, wrap = false }: AsciiTone,
  transparent: Uint8Array | null = null,
): AsciiCells {
  const grid = asciiGrid(width, height, options.size, phase, wrap);
  const means = cellMeans(gray, width, height, grid, transparent);
  const tone = means.map((mean) => {
    const lit = (mean - bias) / 255;
    return light ? lit : 1 - lit;
  });
  return asciiCells(
    tone,
    grid,
    options,
    options.outline
      ? cellEdges(gray, width, height, grid, transparent, options.edges, wrap)
      : null,
  );
}

/**
 * A gray image (0–255) as 1-bit ASCII (0 or 255 per pixel): the dither of
 * the ASCII algorithms.
 */
export function asciiBits(
  gray: Float32Array,
  width: number,
  height: number,
  options: AsciiOptions,
  tone: AsciiTone,
  transparent: Uint8Array | null = null,
): Uint8Array {
  const cells = grayCells(gray, width, height, options, tone, transparent);
  const [ink, paper] = tone.light ? [255, 0] : [0, 255];
  return Uint8Array.from(
    drawCells(cells, width, height, options.size, tone.wrap),
    (cell) => (cell ? ink : paper),
  );
}

/**
 * The gray (0–255) the tone bands of a 1-bit ASCII render follow: each
 * cell's mean, so a character is one color.
 */
export function cellGray(
  gray: Float32Array,
  width: number,
  height: number,
  size: number,
  transparent: Uint8Array | null,
): Float32Array {
  const grid = asciiGrid(width, height, size);
  return spreadCells(
    cellMeans(gray, width, height, grid, transparent),
    width,
    height,
    grid,
  );
}

/**
 * An image as ASCII in a palette: the index of each pixel's color. Every
 * cell is two colors: the palette's darkest (its lightest with `dark`)
 * behind, and in front the color that, mixed with it in some share, comes
 * closest to the cell's mean color (in OKLab). Matched by brightness, the
 * one in front is the dimmest color that reaches the cell's brightness.
 * The character is picked as 1-bit picks it, by brightness: how far the
 * cell sits from the color behind to the one in front. So black and white
 * as a palette draw what 1-bit draws.
 *
 * `linear` takes the cell's mean, and brightness, in linear light. `wrap`:
 * the image is a repeating tile, and edges are looked for around it.
 */
export function asciiToPalette(
  src: Pixels,
  palette: Rgb[],
  match: PaletteMatch,
  options: AsciiOptions,
  linear: boolean,
  transparent: Uint8Array | null,
  wrap = false,
): Uint8Array {
  const { width, height, data } = src;
  const out = new Uint8Array(width * height);
  const levels = palette.map(linear ? relativeLuminance : luma);
  let back = 0;
  levels.forEach((level, index) => {
    if (options.dark ? level > levels[back] : level < levels[back]) {
      back = index;
    }
  });
  out.fill(back);
  if (palette.length < 2) return out;

  const grid = asciiGrid(width, height, options.size);
  const table = linear ? SRGB_TO_LINEAR : null;
  const channels = [0, 1, 2].map((channel) =>
    cellMeans(data, width, height, grid, transparent, 4, channel, table),
  );
  // A mean color's brightness, on the scale of `levels`.
  const weights = linear ? [0.2126, 0.7152, 0.0722] : [0.299, 0.587, 0.114];
  // Mean colors in OKLab, and every palette color as a step away from the
  // one behind.
  const lab = (r: number, g: number, b: number) =>
    linear
      ? linearToOklab(r, g, b)
      : linearToOklab(
          SRGB_TO_LINEAR[Math.round(r)],
          SRGB_TO_LINEAR[Math.round(g)],
          SRGB_TO_LINEAR[Math.round(b)],
        );
  const colors = palette.map(([r, g, b]) =>
    linearToOklab(SRGB_TO_LINEAR[r], SRGB_TO_LINEAR[g], SRGB_TO_LINEAR[b]),
  );
  const origin = colors[back];
  const steps = colors.map(([L, a, b]) => [
    L - origin[0],
    a - origin[1],
    b - origin[2],
  ]);
  const byBrightness = match === "brightness";

  const count = grid.columns * grid.rows;
  const tone = new Float32Array(count);
  const front = new Uint8Array(count);
  for (let cell = 0; cell < count; cell++) {
    const r = channels[0][cell];
    if (Number.isNaN(r)) {
      tone[cell] = NaN;
      continue;
    }
    const g = channels[1][cell];
    const b = channels[2][cell];
    // How far the cell's brightness sits from the color behind.
    const lift =
      weights[0] * r + weights[1] * g + weights[2] * b - levels[back];
    const [L, A, B] = byBrightness ? origin : lab(r, g, b);
    const dL = L - origin[0];
    const da = A - origin[1];
    const db = B - origin[2];
    let best = Infinity;
    let pick = -1;
    let mix = 0;
    for (let index = 0; index < palette.length; index++) {
      if (index === back) continue;
      const reach = levels[index] - levels[back];
      let share = 0;
      let miss: number;
      if (byBrightness) {
        if (!reach) continue;
        // What the color can't reach first; then the dimmest that reaches.
        const short = Math.max(0, lift * Math.sign(reach) - Math.abs(reach));
        miss = short * 1e3 + Math.abs(reach);
      } else {
        const [sL, sa, sb] = steps[index];
        const length = sL * sL + sa * sa + sb * sb;
        if (!length) continue;
        share = Math.min(
          1,
          Math.max(0, (dL * sL + da * sa + db * sb) / length),
        );
        miss =
          (dL - share * sL) ** 2 +
          (da - share * sa) ** 2 +
          (db - share * sb) ** 2;
      }
      if (miss < best) {
        best = miss;
        pick = index;
        mix = share;
      }
    }
    if (pick < 0) {
      tone[cell] = NaN;
      continue;
    }
    const reach = levels[pick] - levels[back];
    // Between two colors equally bright, only the mix can tell.
    tone[cell] = reach ? Math.min(1, Math.max(0, lift / reach)) : mix;
    front[cell] = pick;
  }

  let lines: Uint8Array | null = null;
  if (options.outline) {
    const gray = new Float32Array(width * height);
    for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
      gray[p] = luma([data[i], data[i + 1], data[i + 2]]);
    }
    lines = cellEdges(
      gray,
      width,
      height,
      grid,
      transparent,
      options.edges,
      wrap,
    );
  }
  const drawn = drawCells(
    asciiCells(tone, grid, options, lines),
    width,
    height,
    options.size,
  );
  for (let p = 0; p < out.length; p++) {
    if (drawn[p]) out[p] = front[drawn[p] - 1];
  }
  return out;
}
