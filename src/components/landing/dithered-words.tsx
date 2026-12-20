import type { CSSProperties, ReactNode } from "react";

/** Bayer 4×4 thresholds, 0–15. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * A mask of square cells over the words, lit by a 4×4 ordered dither whose
 * density thins from solid on the left to about a third on the right: one
 * pattern per density level, painted in bands of columns.
 */
function ditherMask(columns: number, rows: number): string {
  const level = (x: number) =>
    Math.round(16 * (1 - 0.64 * smoothstep(0.12, 1, (x + 0.5) / columns)));
  const levels = new Set<number>();
  let bands = "";
  for (let x = 0; x < columns; ) {
    const lit = level(x);
    let end = x + 1;
    while (end < columns && level(end) === lit) end++;
    levels.add(lit);
    bands += `<rect x="${x}" width="${end - x}" height="${rows}" fill="url(#l${lit})"/>`;
    x = end;
  }
  let patterns = "";
  for (const lit of levels) {
    let cells = "";
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        if (BAYER[y][x] < lit) cells += `M${x} ${y}h1v1h-1z`;
      }
    }
    patterns += `<pattern id="l${lit}" width="4" height="4" patternUnits="userSpaceOnUse"><path d="${cells}"/></pattern>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none" shape-rendering="crispEdges"><defs>${patterns}</defs>${bands}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Cells the mask reaches past the words' box, to the right and below: the
 * mask clips to the box, and the glyphs overhang it a little (the period's
 * edge, the descenders of g and y).
 */
const OVERHANG_RIGHT = 1;
const OVERHANG_BELOW = 2;
const inEm = (cells: number) => `${cells / 32}em`;

/**
 * Words drawn through an ordered dither, still real text. `columns` and
 * `rows` are the words' box in cells of 1/32 em (measured for the font), so
 * the cells stay square at every size.
 */
export function DitheredWords({
  children,
  columns,
  rows,
}: {
  children: ReactNode;
  columns: number;
  rows: number;
}) {
  const mask = ditherMask(columns + OVERHANG_RIGHT, rows + OVERHANG_BELOW);
  // Padding grows the box the mask covers; the negative margins keep the
  // layout the words' own.
  const style: CSSProperties = {
    paddingRight: inEm(OVERHANG_RIGHT),
    marginRight: inEm(-OVERHANG_RIGHT),
    paddingBottom: inEm(OVERHANG_BELOW),
    marginBottom: inEm(-OVERHANG_BELOW),
    maskImage: mask,
    WebkitMaskImage: mask,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
  return (
    <span className="inline-block" style={style}>
      {children}
    </span>
  );
}
