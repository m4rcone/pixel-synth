import { describe, expect, it } from "vitest";
import {
  asciiBits,
  asciiCells,
  asciiGrid,
  asciiRamp,
  asciiToPalette,
  CELL,
  cellCharacter,
  cellEdges,
  cellMeans,
  cellsText,
  drawCells,
  glyphCoverage,
  glyphPicture,
  type AsciiOptions,
} from "../ascii";
import { dither } from "../dither";
import { renderPixels, renderText } from "../pipeline";
import { createPixels, luminance, type Pixels, type Rgb } from "../pixels";
import {
  ACCENTED,
  ASCII_LIMITS,
  asciiCharacters,
  characterCount,
  DEFAULT_SETTINGS,
  type EditorSettings,
} from "../settings";

/**
 * The font, as pictures: eight characters to a block, their names first,
 * then their seven rows of five pixels side by side. The font in `ascii.ts`
 * is these pictures packed: change a glyph here, and the test says what no
 * longer matches.
 */
const SHEET: string[][] = [
  [
    " !\"#$%&'",
    "..... ..#.. .#.#. .#.#. ..#.. ##... .##.. ..#..",
    "..... ..#.. .#.#. .#.#. .#### ##..# #..#. ..#..",
    "..... ..#.. .#.#. ##### #.#.. ...#. #.#.. .#...",
    "..... ..#.. ..... .#.#. .###. ..#.. .#... .....",
    "..... ..#.. ..... ##### ..#.# .#... #.#.# .....",
    "..... ..... ..... .#.#. ####. #..## #..#. .....",
    "..... ..#.. ..... .#.#. ..#.. ...## .##.# .....",
  ],
  [
    "()*+,-./",
    "...#. .#... ..... ..... ..... ..... ..... .....",
    "..#.. ..#.. ..#.. ..#.. ..... ..... ..... ....#",
    ".#... ...#. #.#.# ..#.. ..... ..... ..... ...#.",
    ".#... ...#. .###. ##### ..... ##### ..... ..#..",
    ".#... ...#. #.#.# ..#.. .##.. ..... ..... .#...",
    "..#.. ..#.. ..#.. ..#.. ..#.. ..... .##.. #....",
    "...#. .#... ..... ..... .#... ..... .##.. .....",
  ],
  [
    "01234567",
    ".###. ..#.. .###. ##### ...#. ##### ..##. #####",
    "#...# .##.. #...# ...#. ..##. #.... .#... ....#",
    "#..## ..#.. ....# ..#.. .#.#. ####. #.... ...#.",
    "#.#.# ..#.. ...#. ...#. #..#. ....# ####. ..#..",
    "##..# ..#.. ..#.. ....# ##### ....# #...# .#...",
    "#...# ..#.. .#... #...# ...#. #...# #...# .#...",
    ".###. .###. ##### .###. ...#. .###. .###. .#...",
  ],
  [
    "89:;<=>?",
    ".###. .###. ..... ..... ...#. ..... .#... .###.",
    "#...# #...# .##.. .##.. ..#.. ..... ..#.. #...#",
    "#...# #...# .##.. .##.. .#... ##### ...#. ....#",
    ".###. .#### ..... ..... #.... ..... ....# ...#.",
    "#...# ....# .##.. .##.. .#... ##### ...#. ..#..",
    "#...# ...#. .##.. ..#.. ..#.. ..... ..#.. .....",
    ".###. .##.. ..... .#... ...#. ..... .#... ..#..",
  ],
  [
    "@ABCDEFG",
    ".###. .###. ####. .###. ###.. ##### ##### .###.",
    "#...# #...# #...# #...# #..#. #.... #.... #...#",
    "....# #...# #...# #.... #...# #.... #.... #....",
    ".##.# #...# ####. #.... #...# ####. ####. #.###",
    "#.#.# ##### #...# #.... #...# #.... #.... #...#",
    "#.#.# #...# #...# #...# #..#. #.... #.... #...#",
    ".###. #...# ####. .###. ###.. ##### #.... .####",
  ],
  [
    "HIJKLMNO",
    "#...# .###. ..### #...# #.... #...# #...# .###.",
    "#...# ..#.. ...#. #..#. #.... ##.## #...# #...#",
    "#...# ..#.. ...#. #.#.. #.... #.#.# ##..# #...#",
    "##### ..#.. ...#. ##... #.... #.#.# #.#.# #...#",
    "#...# ..#.. ...#. #.#.. #.... #...# #..## #...#",
    "#...# ..#.. #..#. #..#. #.... #...# #...# #...#",
    "#...# .###. .##.. #...# ##### #...# #...# .###.",
  ],
  [
    "PQRSTUVW",
    "####. .###. ####. .#### ##### #...# #...# #...#",
    "#...# #...# #...# #.... ..#.. #...# #...# #...#",
    "#...# #...# #...# #.... ..#.. #...# #...# #...#",
    "####. #...# ####. .###. ..#.. #...# #...# #.#.#",
    "#.... #.#.# #.#.. ....# ..#.. #...# #...# #.#.#",
    "#.... #..#. #..#. ....# ..#.. #...# .#.#. #.#.#",
    "#.... .##.# #...# ####. ..#.. .###. ..#.. .#.#.",
  ],
  [
    "XYZ[\\]^_",
    "#...# #...# ##### .###. ..... .###. ..#.. .....",
    "#...# #...# ....# .#... #.... ...#. .#.#. .....",
    ".#.#. #...# ...#. .#... .#... ...#. #...# .....",
    "..#.. .#.#. ..#.. .#... ..#.. ...#. ..... .....",
    ".#.#. ..#.. .#... .#... ...#. ...#. ..... .....",
    "#...# ..#.. #.... .#... ....# ...#. ..... .....",
    "#...# ..#.. ##### .###. ..... .###. ..... #####",
  ],
  [
    "`abcdefg",
    ".#... ..... #.... ..... ....# ..... ..##. .....",
    "..#.. ..... #.... ..... ....# ..... .#..# .####",
    "...#. .###. #.##. .###. .##.# .###. .#... #...#",
    "..... ....# ##..# #.... #..## #...# ###.. #...#",
    "..... .#### #...# #.... #...# ##### .#... .####",
    "..... #...# #...# #...# #...# #.... .#... ....#",
    "..... .#### ####. .###. .#### .###. .#... .###.",
  ],
  [
    "hijklmno",
    "#.... ..#.. ...#. #.... .##.. ..... ..... .....",
    "#.... ..... ..... #.... ..#.. ..... ..... .....",
    "#.##. .##.. ..##. #..#. ..#.. ##.#. #.##. .###.",
    "##..# ..#.. ...#. #.#.. ..#.. #.#.# ##..# #...#",
    "#...# ..#.. ...#. ##... ..#.. #.#.# #...# #...#",
    "#...# ..#.. #..#. #.#.. ..#.. #...# #...# #...#",
    "#...# .###. .##.. #..#. .###. #...# #...# .###.",
  ],
  [
    "pqrstuvw",
    "..... ..... ..... ..... .#... ..... ..... .....",
    "####. .#### ..... ..... .#... ..... ..... .....",
    "#...# #...# #.##. .#### ###.. #...# #...# #...#",
    "#...# #...# ##..# #.... .#... #...# #...# #...#",
    "####. .#### #.... .###. .#... #...# #...# #.#.#",
    "#.... ....# #.... ....# .#..# #..## .#.#. #.#.#",
    "#.... ....# #.... ####. ..##. .##.# ..#.. .#.#.",
  ],
  [
    "xyz{|}~",
    "..... ..... ..... ...#. ..#.. .#... .....",
    "..... #...# ..... ..#.. ..#.. ..#.. .....",
    "#...# #...# ##### ..#.. ..#.. ..#.. .#...",
    ".#.#. #...# ...#. .#... ..#.. ...#. #.#.#",
    "..#.. .#### ..#.. ..#.. ..#.. ..#.. ...#.",
    ".#.#. ....# .#... ..#.. ..#.. ..#.. .....",
    "#...# .###. ##### ...#. ..#.. .#... .....",
  ],
  [
    "ÀÁÂÃÇÉÊÍ",
    ".#... ...#. ..#.. .##.# .###. ...#. ..#.. ...#.",
    "..#.. ..#.. .#.#. #.##. #...# ..#.. .#.#. ..#..",
    ".###. .###. .###. ..... #.... ##### ##### .....",
    "#...# #...# #...# .###. #.... #.... #.... .###.",
    "##### ##### ##### #...# #...# ####. ####. ..#..",
    "#...# #...# #...# ##### .###. #.... #.... ..#..",
    "#...# #...# #...# #...# ..#.. ##### ##### .###.",
  ],
  [
    "ÓÔÕÚÜàáâ",
    "...#. ..#.. .##.# ...#. .#.#. .#... ...#. ..#..",
    "..#.. .#.#. #..#. ..#.. ..... ..#.. ..#.. .#.#.",
    ".###. .###. .###. #...# #...# ..... ..... .....",
    "#...# #...# #...# #...# #...# .#### .#### .####",
    "#...# #...# #...# #...# #...# #...# #...# #...#",
    "#...# #...# #...# #...# #...# #..## #..## #..##",
    ".###. .###. .###. .###. .###. .##.# .##.# .##.#",
  ],
  [
    "ãçéêíóôõ",
    ".##.# ..... ...#. ..#.. ...#. ...#. ..#.. .##.#",
    "#.##. ..... ..#.. .#.#. ..#.. ..#.. .#.#. #.##.",
    "..... .###. .###. .###. ..... ..... ..... .....",
    ".#### #.... #...# #...# .##.. .###. .###. .###.",
    "#...# #...# ##### ##### ..#.. #...# #...# #...#",
    "#..## .###. #.... #.... ..#.. #...# #...# #...#",
    ".##.# ..#.. .###. .###. .###. .###. .###. .###.",
  ],
  [
    "úü",
    "...#. .#.#.",
    "..#.. .....",
    "#...# #...#",
    "#...# #...#",
    "#...# #...#",
    "#..## #..##",
    ".##.# .##.#",
  ],
];

const GLYPHS = SHEET.flatMap(([characters, ...rows]) =>
  [...characters].map((character, n) => ({
    character,
    picture: rows.map((row) => row.split(" ")[n]),
  })),
);

/** Letters of the font's own size, so the pictures below are its pixels. */
const ASCII = { ...DEFAULT_SETTINGS.ascii, size: 1 };
const OPTIONS: AsciiOptions = { ...ASCII, outline: false };
const OUTLINE: AsciiOptions = { ...OPTIONS, outline: true };

/** A gray image (0–255) from a function of the pixel. */
function grayOf(
  width: number,
  height: number,
  at: (x: number, y: number) => number,
) {
  const gray = new Float32Array(width * height);
  for (let p = 0; p < gray.length; p++) {
    gray[p] = at(p % width, (p / width) | 0);
  }
  return gray;
}

/** An opaque image from a function of the pixel. */
function imageOf(
  width: number,
  height: number,
  at: (x: number, y: number) => Rgb,
): Pixels {
  const pixels = createPixels(width, height);
  for (let p = 0; p < width * height; p++) {
    pixels.data.set([...at(p % width, (p / width) | 0), 255], p * 4);
  }
  return pixels;
}

/**
 * The cell at a column and row of a render as a picture, "#" where `inked`
 * holds, read a pixel of the font at a time.
 */
function cellPicture(
  width: number,
  column: number,
  row: number,
  inked: (pixel: number) => boolean,
  size = 1,
) {
  return Array.from({ length: CELL.height }, (_, y) =>
    Array.from({ length: CELL.width }, (_, x) =>
      inked(
        (row * CELL.height + y) * size * width +
          (column * CELL.width + x) * size,
      )
        ? "#"
        : ".",
    ).join(""),
  );
}

const lit = (bits: Uint8Array) => (pixel: number) => bits[pixel] === 255;
const unlit = (bits: Uint8Array) => (pixel: number) => bits[pixel] === 0;
const characters = (ramp: Uint8Array) =>
  Array.from(ramp, cellCharacter).join("");

describe("the built-in font", () => {
  it("has a picture for printable ASCII and Portuguese's letters", () => {
    const printable = Array.from({ length: 95 }, (_, n) =>
      String.fromCharCode(32 + n),
    ).join("");
    expect(GLYPHS.map((glyph) => glyph.character).join("")).toBe(
      printable + ACCENTED,
    );
    expect(ACCENTED).toBe(ACCENTED.normalize("NFC"));
    expect([...ACCENTED].map((letter) => letter.toLowerCase())).toEqual([
      ..."àáâãçéêíóôõúü".repeat(2),
    ]);
  });

  it.each(GLYPHS)("draws “$character” as its picture", (glyph) => {
    // In its cell: a blank column to the right, a blank row below.
    expect(glyphPicture(glyph.character)).toEqual([
      ...glyph.picture.map((row) => `${row}.`),
      ".".repeat(CELL.width),
    ]);
  });

  it("tells every character from the others", () => {
    const pictures = GLYPHS.map((glyph) => glyph.picture.join("\n"));
    expect(new Set(pictures).size).toBe(GLYPHS.length);
  });

  it("fills a quarter more of the cell with each shade", () => {
    expect(["░", "▒", "▓", "█"].map(glyphCoverage)).toEqual([
      0.25, 0.5, 0.75, 1,
    ]);
  });
});

describe("typed characters", () => {
  it("keeps what the font can draw", () => {
    expect(asciiCharacters("Olá,  mundo!\n", 280, true)).toBe("Olá, mundo! ");
    expect(asciiCharacters("AÇÃO, lingüiça", 280, true)).toBe("AÇÃO, lingüiça");
    expect(asciiCharacters("  日本 ascii ✨", 280, true)).toBe("ascii ");
  });

  it("knows an accent apart from its letter, and drops the font's others", () => {
    expect(asciiCharacters("ação".normalize("NFD"), 280, true)).toBe("ação");
    expect(asciiCharacters("Señor Müller, Àgua ệ", 280, true)).toBe(
      "Senor Müller, Àgua e",
    );
  });

  it("keeps one space in a set, where the first was", () => {
    expect(asciiCharacters(" .: -=", 64, false)).toBe(" .:-=");
    expect(asciiCharacters("ab cd ef", 64, false)).toBe("ab cdef");
  });

  it("cuts at the most a field keeps", () => {
    const long = "x".repeat(400);
    expect(asciiCharacters(long, ASCII_LIMITS.text, true)).toHaveLength(280);
    expect(asciiCharacters(long, ASCII_LIMITS.custom, false)).toHaveLength(64);
  });
});

describe("character ramps", () => {
  it.each(["standard", "detailed", "blocks", "digits"] as const)(
    "sorts the %s set from the blank to the heaviest character",
    (set) => {
      const ramp = [...characters(asciiRamp({ set, custom: "" }))];
      expect(ramp[0]).toBe(" ");
      const ink = ramp.map(glyphCoverage);
      expect(ink).toEqual([...ink].sort((a, b) => a - b));
      expect(new Set(ramp).size).toBe(ramp.length);
    },
  );

  it("orders the classic ramp by the ink of this font", () => {
    expect(characters(asciiRamp({ set: "standard", custom: "" }))).toBe(
      " .-:+=*%@#",
    );
  });

  it("has every character in the detailed set, the shades in blocks", () => {
    expect(asciiRamp({ set: "detailed", custom: "" })).toHaveLength(95);
    expect(characters(asciiRamp({ set: "blocks", custom: "" }))).toBe(" ░▒▓█");
    expect(asciiRamp({ set: "digits", custom: "" })).toHaveLength(11);
  });

  it("takes a custom set in any order, each character once", () => {
    expect(characters(asciiRamp({ set: "custom", custom: "#@@..  " }))).toBe(
      " .@#",
    );
  });

  it("gives a lone character the space for company", () => {
    expect(characters(asciiRamp({ set: "custom", custom: "@" }))).toBe(" @");
  });

  it("draws nothing with no characters", () => {
    expect(characters(asciiRamp({ set: "custom", custom: " " }))).toBe(" ");
    expect(characters(asciiRamp({ set: "custom", custom: "" }))).toBe(" ");
    const bits = asciiBits(
      new Float32Array(24 * 16).fill(255),
      24,
      16,
      { ...OPTIONS, set: "custom", custom: "" },
      { light: true },
    );
    expect(bits.some(Boolean)).toBe(false);
  });

  it("leaves the line characters to Edge ASCII's edges", () => {
    expect(characters(asciiRamp({ set: "standard", custom: "" }, true))).toBe(
      " .:+=*%@#",
    );
    expect(asciiRamp({ set: "detailed", custom: "" }, true)).toHaveLength(91);
    expect(
      characters(asciiRamp({ set: "custom", custom: "|/-\\" }, true)),
    ).toBe(" ");
  });
});

describe("the grid of cells", () => {
  it("cuts the image into cells of 6 × 8 pixels per character size", () => {
    expect(asciiGrid(60, 40, 1)).toEqual({
      width: 6,
      height: 8,
      left: 0,
      top: 0,
      columns: 10,
      rows: 5,
    });
    expect(asciiGrid(60, 40, 2)).toMatchObject({
      width: 12,
      height: 16,
      columns: 5,
      rows: 3,
    });
  });

  it("gives the pixels left over a cell of their own", () => {
    expect(asciiGrid(61, 41, 1)).toMatchObject({ columns: 11, rows: 6 });
  });

  it("counts the characters the way the controls announce them", () => {
    for (const [width, height, size] of [
      [1800, 1200, 1],
      [1800, 1200, 2],
      [61, 41, 1],
      [100, 70, 4],
      [5, 5, 3],
    ]) {
      const { columns, rows } = asciiGrid(width, height, size);
      expect(characterCount(width, height, size)).toEqual({ columns, rows });
    }
  });

  it("shifts by half a cell per phase", () => {
    expect(asciiGrid(60, 40, 1, 1)).toMatchObject({
      left: -3,
      top: 0,
      columns: 11,
      rows: 5,
    });
    expect(asciiGrid(60, 40, 1, 2)).toMatchObject({
      left: 0,
      top: -4,
      columns: 10,
      rows: 6,
    });
    expect(asciiGrid(60, 40, 2, 3)).toMatchObject({ left: -6, top: -8 });
  });

  it("takes each cell's mean, leaving transparent pixels out", () => {
    const gray = grayOf(12, 8, (x) => (x < 3 ? 0 : x < 6 ? 100 : 255));
    const grid = asciiGrid(12, 8, 1);
    expect([...cellMeans(gray, 12, 8, grid, null)]).toEqual([50, 255]);
    // The left cell's dark half is transparent, and all of the right cell.
    const transparent = Uint8Array.from(
      gray,
      (_, p) => +(p % 12 < 3 || p % 12 >= 6),
    );
    const means = cellMeans(gray, 12, 8, grid, transparent);
    expect(means[0]).toBe(100);
    expect(means[1]).toBeNaN();
  });
});

describe("characters by tone", () => {
  const width = 24;
  const height = 16;
  const flat = (value: number) => new Float32Array(width * height).fill(value);

  it("draws lit characters, heavier for more light", () => {
    const pictures = [0, 128, 255].map((value) =>
      cellPicture(
        width,
        2,
        1,
        lit(asciiBits(flat(value), width, height, OPTIONS, { light: true })),
      ),
    );
    expect(pictures).toEqual([" ", "=", "#"].map(glyphPicture));
  });

  it("draws unlit characters, heavier for less light", () => {
    const pictures = [255, 128, 0].map((value) =>
      cellPicture(
        width,
        2,
        1,
        unlit(asciiBits(flat(value), width, height, OPTIONS, { light: false })),
      ),
    );
    expect(pictures).toEqual([" ", "+", "#"].map(glyphPicture));
  });

  it.each([true, false])(
    "outputs only 0 and 255, lighter as the gray rises (light: %s)",
    (light) => {
      const means = [0, 40, 90, 140, 190, 255].map((value) => {
        const bits = asciiBits(flat(value), width, height, OPTIONS, { light });
        expect(bits.every((bit) => bit === 0 || bit === 255)).toBe(true);
        return bits.reduce((sum, bit) => sum + bit, 0) / bits.length;
      });
      expect(means).toEqual([...means].sort((a, b) => a - b));
      expect(new Set(means).size).toBe(means.length);
    },
  );

  it("moves the tone with the threshold, as the other dithers do", () => {
    const picture = (threshold: number) =>
      cellPicture(
        width,
        0,
        0,
        lit(
          dither(
            flat(128),
            width,
            height,
            "ascii",
            1,
            { ...DEFAULT_SETTINGS.screen, light: true },
            0,
            null,
            { threshold, ascii: ASCII },
          ),
        ),
      );
    expect(picture(128)).toEqual(glyphPicture("="));
    // A higher threshold lights fewer pixels.
    expect(picture(192)).toEqual(glyphPicture("-"));
    expect(picture(64)).toEqual(glyphPicture("%"));
  });

  it("draws each pixel of the font as a block at larger sizes", () => {
    const bits = asciiBits(
      new Float32Array(24 * 32).fill(255),
      24,
      32,
      { ...OPTIONS, size: 2 },
      { light: true },
    );
    expect(cellPicture(24, 1, 1, lit(bits), 2)).toEqual(glyphPicture("#"));
    const blocks = bits.every(
      (bit, p) => bit === bits[(((p / 24) | 0) & ~1) * 24 + ((p % 24) & ~1)],
    );
    expect(blocks).toBe(true);
  });

  it("cuts the characters at the image's border", () => {
    // 20 × 12: the last column is 2 pixels wide, the last row 4 tall.
    const bits = asciiBits(
      new Float32Array(20 * 12).fill(255),
      20,
      12,
      OPTIONS,
      { light: true },
    );
    expect(bits).toHaveLength(240);
    const hash = glyphPicture("#");
    const row = (y: number) =>
      Array.from({ length: 20 }, (_, x) => (bits[y * 20 + x] ? "#" : ".")).join(
        "",
      );
    expect(row(0)).toBe(hash[0].repeat(4).slice(0, 20));
    expect(row(11)).toBe(hash[3].repeat(4).slice(0, 20));
  });

  it("draws nothing where a cell has no opaque pixel", () => {
    const gray = new Float32Array(12 * 8).fill(255);
    const transparent = Uint8Array.from(gray, (_, p) => +(p % 12 < 6));
    const bits = asciiBits(gray, 12, 8, OPTIONS, { light: true }, transparent);
    expect(cellPicture(12, 0, 0, lit(bits))).toEqual(glyphPicture(" "));
    expect(cellPicture(12, 1, 0, lit(bits))).toEqual(glyphPicture("#"));
  });

  it("shifts the grid by half a cell per phase, for the inks of CMYK", () => {
    const gray = new Float32Array(48 * 32);
    const [first, across, down, both] = [0, 1, 2, 3].map((phase) =>
      dither(
        gray,
        48,
        32,
        "ascii",
        1,
        { ...DEFAULT_SETTINGS.screen, light: false },
        phase,
        null,
        { ascii: ASCII },
      ),
    );
    const same = (shifted: Uint8Array, dx: number, dy: number) =>
      Array.from({ length: 24 * 40 }, (_, n) => {
        const x = n % 40;
        const y = (n / 40) | 0;
        return shifted[y * 48 + x] === first[(y + dy) * 48 + x + dx];
      }).every(Boolean);
    expect(same(across, 3, 0)).toBe(true);
    expect(same(down, 0, 4)).toBe(true);
    expect(same(both, 3, 4)).toBe(true);
    expect(same(across, 0, 0)).toBe(false);
  });
});

describe("a text as characters", () => {
  const text = (value: string): AsciiOptions => ({
    ...OPTIONS,
    set: "text",
    text: value,
  });

  it("flows across the cells in reading order, repeating", () => {
    const cells = asciiCells(
      new Float32Array(10).fill(1),
      asciiGrid(30, 16, 1),
      text("AB"),
    );
    expect(cellsText(cells)).toBe("AB AB\n AB A\n");
  });

  it("is bolder where the tone is fuller, and absent where it is empty", () => {
    const cells = asciiCells(
      Float32Array.of(0.1, 0.3, 0.6, 0.9),
      asciiGrid(24, 8, 1),
      text("HHHH"),
    );
    expect([...cells.weights]).toEqual([0, 1, 2, 3]);
    expect(cellsText(cells)).toBe(" HHH\n");
    const drawn = drawCells(cells, 24, 8, 1);
    const ink = [1, 2, 3, 4].map(
      (cell) => drawn.filter((value) => value === cell).length,
    );
    expect(ink[0]).toBe(0);
    expect(ink[1]).toBe(glyphCoverage("H") * CELL.width * CELL.height);
    expect(ink[2]).toBeGreaterThan(ink[1]);
    expect(ink[3]).toBeGreaterThan(ink[2]);
  });

  it("thickens the strokes to the right, then downward", () => {
    // A dash: five pixels in a row, then six, then two rows of six.
    const cells = asciiCells(
      Float32Array.of(0.3, 0, 0.6, 0, 0.9, 0),
      asciiGrid(36, 8, 1),
      text("-"),
    );
    const drawn = drawCells(cells, 36, 8, 1);
    const ink = (cell: number) =>
      drawn.filter((value) => value === cell + 1).length;
    expect([ink(0), ink(2), ink(4)]).toEqual([5, 6, 12]);
  });

  it("has more weights to give at larger sizes", () => {
    const heaviest = (size: number) =>
      asciiCells(Float32Array.of(1), asciiGrid(6 * size, 8 * size, size), {
        ...text("W"),
        size,
      }).weights[0];
    expect([1, 2, 4].map(heaviest)).toEqual([3, 5, 9]);
  });

  it("draws nothing for an empty text", () => {
    const cells = asciiCells(
      new Float32Array(4).fill(1),
      asciiGrid(24, 8, 1),
      text("  "),
    );
    expect(cellsText(cells)).toBe("    \n");
    expect([...cells.weights]).toEqual([0, 0, 0, 0]);
  });
});

describe("Edge ASCII", () => {
  const width = 30;
  const height = 24;
  const grid = asciiGrid(width, height, 1);
  /** The line characters of the 5 × 3 cells, "." for none. */
  const edgesOf = (
    gray: Float32Array,
    edges = 50,
    transparent: Uint8Array | null = null,
  ) =>
    Array.from({ length: grid.rows }, (_, row) =>
      Array.from(
        cellEdges(gray, width, height, grid, transparent, edges).subarray(
          row * grid.columns,
          (row + 1) * grid.columns,
        ),
        (code) => (code ? String.fromCharCode(code) : "."),
      ).join(""),
    );
  const step = (low: number, high: number) =>
    grayOf(width, height, (x) => (x < 15 ? low : high));

  it("draws an upright edge as |", () => {
    expect(edgesOf(step(40, 200))).toEqual(["..|..", "..|..", "..|.."]);
  });

  it("draws a level edge as -", () => {
    const gray = grayOf(width, height, (_, y) => (y < 12 ? 40 : 200));
    expect(edgesOf(gray)).toEqual([".....", "-----", "....."]);
  });

  it("draws slanted edges as / and \\, the way they run on screen", () => {
    // From the bottom left up to the top right, then the other way.
    const rising = edgesOf(
      grayOf(width, height, (x, y) => (x + y < 27 ? 40 : 200)),
    ).join("");
    const falling = edgesOf(
      grayOf(width, height, (x, y) => (x - y < 3 ? 40 : 200)),
    ).join("");
    expect(rising).toMatch(/^[./]+$/);
    expect(rising.split("/").length - 1).toBeGreaterThanOrEqual(3);
    expect(falling).toMatch(/^[.\\]+$/);
    expect(falling.split("\\").length - 1).toBeGreaterThanOrEqual(3);
  });

  it("asks for more contrast the lower the setting", () => {
    const drawn = (gray: Float32Array, edges: number) =>
      edgesOf(gray, edges).join("").includes("|");
    // A faint step shows only near the top of the range.
    expect(drawn(step(100, 130), 50)).toBe(false);
    expect(drawn(step(100, 130), 100)).toBe(true);
    // A strong one all the way down, but for the very end: black on white.
    expect(drawn(step(40, 200), 50)).toBe(true);
    expect(drawn(step(40, 200), 0)).toBe(false);
    expect(drawn(step(0, 255), 0)).toBe(true);
  });

  it("asks about the same of a contour at every character size", () => {
    // The lowest setting that draws the same step, in characters 1×, 2×, 4×.
    const lowest = [1, 2, 4].map((size) => {
      const [w, h] = [30 * size, 24 * size];
      const gray = grayOf(w, h, (x) => (x < 15 * size ? 90 : 170));
      for (let edges = 0; edges <= 100; edges++) {
        if (cellEdges(gray, w, h, asciiGrid(w, h, size), null, edges)[2]) {
          return edges;
        }
      }
      return Infinity;
    });
    expect(Math.max(...lowest) - Math.min(...lowest)).toBeLessThan(10);
  });

  it("leaves a corner to its tone", () => {
    const gray = grayOf(width, height, (x, y) =>
      x >= 15 && y >= 12 ? 200 : 40,
    );
    expect(edgesOf(gray)).toEqual([".....", "...--", "..|.."]);
  });

  it("leaves fine grain to its tone", () => {
    // Single pixels, light and dark in turn: contrast everywhere, no contour.
    const gray = grayOf(width, height, (x, y) => ((x + y) & 1 ? 40 : 200));
    expect(edgesOf(gray).join("")).toBe(".".repeat(15));
  });

  it("takes no edge from a cutout's own border", () => {
    // Opaque on the right only; what hides on the left is black.
    const gray = step(0, 200);
    const transparent = Uint8Array.from(gray, (_, p) => +(p % width < 15));
    expect(edgesOf(gray, 100, transparent).join("")).toBe(".".repeat(15));
  });

  it("draws an edge's line in place of the cell's tone", () => {
    const bits = asciiBits(step(40, 200), width, height, OUTLINE, {
      light: true,
    });
    expect(cellPicture(width, 0, 1, lit(bits))).toEqual(glyphPicture("."));
    expect(cellPicture(width, 2, 1, lit(bits))).toEqual(glyphPicture("|"));
    expect(cellPicture(width, 4, 1, lit(bits))).toEqual(glyphPicture("@"));
  });

  it("draws the edges alone with no characters to shade with", () => {
    const bits = asciiBits(
      step(40, 200),
      width,
      height,
      { ...OUTLINE, set: "custom", custom: "" },
      { light: true },
    );
    expect(cellPicture(width, 2, 1, lit(bits))).toEqual(glyphPicture("|"));
    expect(cellPicture(width, 4, 1, lit(bits))).toEqual(glyphPicture(" "));
  });

  it("keeps the line characters for the edges", () => {
    // A quarter gray is a dash in ASCII; here, the next character.
    const gray = new Float32Array(24 * 16).fill(64);
    const tone = { light: true };
    expect(
      cellPicture(24, 0, 0, lit(asciiBits(gray, 24, 16, OPTIONS, tone))),
    ).toEqual(glyphPicture("-"));
    expect(
      cellPicture(24, 0, 0, lit(asciiBits(gray, 24, 16, OUTLINE, tone))),
    ).toEqual(glyphPicture(":"));
  });
});

describe("ASCII in a palette", () => {
  const BLACK: Rgb = [0, 0, 0];
  const WHITE: Rgb = [255, 255, 255];
  const RED: Rgb = [255, 0, 0];
  const BLUE: Rgb = [0, 0, 255];
  /** The colors a cell of a 12 × 8 image uses. */
  const colorsOf = (indices: Uint8Array, column: number) =>
    new Set(indices.filter((_, p) => Math.floor((p % 12) / 6) === column));

  it("draws what 1-bit draws with black and white", () => {
    // A cell of every tone of the ramp, away from where two tones meet.
    const tones = [10, 40, 64, 90, 115, 140, 165, 190, 215, 245];
    const src = imageOf(60, 8, (x) => {
      const value = tones[(x / 6) | 0];
      return [value, value, value];
    });
    const bits = asciiBits(luminance(src), 60, 8, OPTIONS, { light: true });
    expect([
      ...asciiToPalette(src, [BLACK, WHITE], "color", OPTIONS, false, null),
    ]).toEqual(Array.from(bits, (bit) => bit / 255));
    // In the palette's own order.
    expect([
      ...asciiToPalette(src, [WHITE, BLACK], "color", OPTIONS, false, null),
    ]).toEqual(Array.from(bits, (bit) => 1 - bit / 255));
  });

  it("puts the darkest color behind, or the lightest for dark characters", () => {
    const src = imageOf(12, 8, () => RED);
    const palette = [WHITE, RED, BLACK];
    const light = asciiToPalette(src, palette, "color", OPTIONS, false, null);
    expect(colorsOf(light, 0)).toEqual(new Set([1, 2]));
    expect(cellPicture(12, 0, 0, (p) => light[p] === 1)).toEqual(
      glyphPicture("#"),
    );
    const dark = asciiToPalette(
      src,
      palette,
      "color",
      { ...OPTIONS, dark: true },
      false,
      null,
    );
    expect(colorsOf(dark, 0)).toEqual(new Set([0, 1]));
    expect(cellPicture(12, 0, 0, (p) => dark[p] === 1)).toEqual(
      glyphPicture("#"),
    );
  });

  it("gives each cell two colors: the one behind and the nearest to it", () => {
    const src = imageOf(12, 8, (x) => (x < 6 ? [200, 40, 40] : [40, 40, 200]));
    const indices = asciiToPalette(
      src,
      [BLACK, RED, BLUE, WHITE],
      "color",
      OPTIONS,
      false,
      null,
    );
    expect(colorsOf(indices, 0)).toEqual(new Set([0, 1]));
    expect(colorsOf(indices, 1)).toEqual(new Set([0, 2]));
  });

  it("matched by brightness, takes the dimmest color that reaches", () => {
    const grays: Rgb[] = [BLACK, [85, 85, 85], [170, 170, 170], WHITE];
    // 60 is within the first step; 120 is past it, within the second.
    const src = imageOf(12, 8, (x) => (x < 6 ? [60, 60, 60] : [120, 120, 120]));
    const indices = asciiToPalette(
      src,
      grays,
      "brightness",
      OPTIONS,
      false,
      null,
    );
    expect(colorsOf(indices, 0)).toEqual(new Set([0, 1]));
    expect(colorsOf(indices, 1)).toEqual(new Set([0, 2]));
    // Both seven tenths of the way to their color.
    expect(cellPicture(12, 0, 0, (p) => indices[p] === 1)).toEqual(
      glyphPicture("%"),
    );
    expect(cellPicture(12, 1, 0, (p) => indices[p] === 2)).toEqual(
      glyphPicture("%"),
    );
  });

  it("draws its heaviest character past the brightest color", () => {
    const indices = asciiToPalette(
      imageOf(12, 8, () => WHITE),
      [BLACK, [100, 100, 100]],
      "brightness",
      OPTIONS,
      false,
      null,
    );
    expect(cellPicture(12, 0, 0, (p) => indices[p] === 1)).toEqual(
      glyphPicture("#"),
    );
  });

  it("has nothing to draw with a single color", () => {
    const indices = asciiToPalette(
      imageOf(12, 8, () => RED),
      [BLUE],
      "color",
      OPTIONS,
      false,
      null,
    );
    expect(new Set(indices)).toEqual(new Set([0]));
  });
});

describe("ASCII through the pipeline", () => {
  const settings: EditorSettings = {
    ...DEFAULT_SETTINGS,
    algorithm: "ascii",
    ascii: ASCII,
  };
  // Two cells of black, one of mid-gray, two of white, in two rows.
  const src = imageOf(30, 16, (x) => {
    const value = x < 12 ? 0 : x < 18 ? 128 : 255;
    return [value, value, value];
  });
  const inked: EditorSettings = {
    ...settings,
    background: "#FFFFFF",
    tones: {
      ...settings.tones,
      highlights: { ...settings.tones.highlights, color: "#000000" },
    },
  };

  it("writes the characters as text, a line per row of cells", () => {
    expect(renderText(src, settings)).toBe("  =##\n  =##\n");
  });

  it("reads the tone the way the image draws it", () => {
    // Dark characters on a light background: the dark side is the heavy one.
    expect(renderText(src, inked)).toBe("##+  \n##+  \n");
  });

  it.each([
    ["light on dark", settings, 255],
    ["dark on light", inked, 0],
  ])("writes the very characters of a 1-bit image (%s)", (_, look, ink) => {
    const { pixels } = renderPixels(src, look, { dither: true });
    const lines = renderText(src, look).split("\n");
    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < 5; column++) {
        expect(
          cellPicture(30, column, row, (p) => pixels.data[p * 4] === ink),
        ).toEqual(glyphPicture(lines[row][column]));
      }
    }
  });

  it("writes text for the ASCII algorithms only", () => {
    expect(() =>
      renderText(src, { ...settings, algorithm: "atkinson" }),
    ).toThrow("Not ASCII");
    expect(renderText(src, { ...settings, algorithm: "edge-ascii" })).toMatch(
      /^(.{5}\n){2}$/,
    );
  });

  it("gives each character one color of the tone map", () => {
    // Three dot colors over a ramp: pixel by pixel, the bands would blend.
    const ramp = imageOf(120, 16, (x) => {
      const value = Math.round((x / 119) * 255);
      return [value, value, value];
    });
    const { pixels } = renderPixels(
      ramp,
      { ...settings, colorCount: 3 },
      { dither: true },
    );
    const used = new Set<string>();
    for (let cell = 0; cell < 40; cell++) {
      const colors = new Set<string>();
      for (let n = 0; n < 48; n++) {
        const x = (cell % 20) * 6 + (n % 6);
        const y = ((cell / 20) | 0) * 8 + ((n / 6) | 0);
        const i = (y * 120 + x) * 4;
        const color = pixels.data.slice(i, i + 3).join();
        if (color !== "0,0,0") colors.add(color);
      }
      expect(colors.size).toBeLessThanOrEqual(1);
      colors.forEach((color) => used.add(color));
    }
    expect(used.size).toBe(3);
  });

  it("overprints the characters of four inks in CMYK", () => {
    const { pixels } = renderPixels(
      imageOf(48, 32, () => [90, 60, 40]),
      { ...settings, color: { ...settings.color, mode: "cmyk" } },
      { dither: true },
    );
    const colors = new Set<string>();
    for (let i = 0; i < pixels.data.length; i += 4) {
      colors.add(pixels.data.slice(i, i + 3).join());
    }
    // Paper, single inks and what they make where their characters cross.
    expect(colors.has("255,255,255")).toBe(true);
    expect(colors.size).toBeGreaterThan(4);
  });
});
