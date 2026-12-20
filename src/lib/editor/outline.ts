/**
 * Shapes as SVG path data: the outline of a mask's pixels, or of the region
 * where a continuous field is positive. Both come in pieces (a path of a
 * million dots is tens of megabytes: never one string), to be written one
 * after the other, and both wind ink clockwise and holes the other way, so
 * either fill rule paints them.
 */

const RIGHT = 1;
const DOWN = 2;
const LEFT = 4;
const UP = 8;

/** Characters gathered before a piece of path data is set aside. */
const PIECE = 1 << 16;

/**
 * The outline of a mask's pixels, in pixel units: every run of pixels that
 * touch by a side is one shape (pixels that only meet at a corner are two),
 * with its holes, drawn with horizontal and vertical lines only.
 */
export function pixelOutline(
  mask: Uint8Array,
  width: number,
  height: number,
): string[] {
  // The edges between an ink pixel and none, each one leaving its start
  // corner clockwise around the ink: per corner, the directions they leave.
  const stride = width + 1;
  const edges = new Uint8Array(stride * (height + 1));
  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      if (!mask[p]) continue;
      const corner = y * stride + x;
      if (y === 0 || !mask[p - width]) edges[corner] |= RIGHT;
      if (x === width - 1 || !mask[p + 1]) edges[corner + 1] |= DOWN;
      if (y === height - 1 || !mask[p + width]) {
        edges[corner + stride + 1] |= LEFT;
      }
      if (x === 0 || !mask[p - 1]) edges[corner + stride] |= UP;
    }
  }

  const pieces: string[] = [];
  let piece = "";
  let first = true;
  // Where the last shape started: the next one starts relative to it.
  let lastX = 0;
  let lastY = 0;
  for (let start = 0; start < edges.length; start++) {
    // In reading order a shape is met at its top left corner: a true
    // corner, so the last run closes it.
    while (edges[start]) {
      const leaving = edges[start] & -edges[start];
      const x = start % stride;
      const y = (start - x) / stride;
      piece += first ? `M${x} ${y}` : `m${x - lastX} ${y - lastY}`;
      first = false;
      lastX = x;
      lastY = y;
      let at = start;
      let heading = leaving;
      let run = 0;
      for (;;) {
        edges[at] &= ~heading;
        at +=
          heading === RIGHT
            ? 1
            : heading === DOWN
              ? stride
              : heading === LEFT
                ? -1
                : -stride;
        run++;
        // Where two shapes meet at a corner, the tightest turn stays on
        // this one.
        const right = heading === UP ? RIGHT : heading << 1;
        const left = heading === RIGHT ? UP : heading >> 1;
        const open = at === start ? edges[at] | leaving : edges[at];
        const next = open & right ? right : open & heading ? heading : left;
        if (at === start && next === leaving) break;
        if (!(open & next)) break;
        if (next !== heading) {
          piece +=
            heading === RIGHT
              ? `h${run}`
              : heading === LEFT
                ? `h-${run}`
                : heading === DOWN
                  ? `v${run}`
                  : `v-${run}`;
          run = 0;
          heading = next;
        }
      }
      piece += "z";
      if (piece.length >= PIECE) {
        pieces.push(piece);
        piece = "";
      }
    }
  }
  if (piece) pieces.push(piece);
  return pieces;
}

/** A field over the image, in pixels: positive where the ink prints. */
export type InkField = (x: number, y: number) => number;

/** How far an outline may sit from the field's own, in pixels. */
const TOLERANCE = 0.02;
/** How far a dot's outline may sit from a circle to be drawn as one. */
const ROUND_TOLERANCE = 0.03;
/** Points a dot needs before it is taken for a circle. */
const ROUND_POINTS = 8;
/** Points simplified at a time, so a long line costs what its length does. */
const SPAN = 256;

/** A length in hundredths of a pixel as path data writes it: ".5", "-12.25". */
function hundredths(value: number) {
  const sign = value < 0 ? "-" : "";
  const size = Math.abs(value);
  const whole = Math.trunc(size / 100);
  const rest = size % 100;
  if (!rest) return `${sign}${whole}`;
  const digits = rest % 10 ? (rest < 10 ? `0${rest}` : `${rest}`) : rest / 10;
  return `${sign}${whole || ""}.${digits}`;
}

/** Numbers of path data in a row: a minus sign separates as well as a space. */
function numbers(values: number[]) {
  let out = "";
  for (let k = 0; k < values.length; k++) {
    const text = hundredths(values[k]);
    out += k > 0 && text[0] !== "-" ? ` ${text}` : text;
  }
  return out;
}

/**
 * The outline of the region where `field` is positive, in pixel units to a
 * hundredth: marching squares over samples `step` pixels apart, each
 * crossing refined on the field itself. Round dots are drawn as circles,
 * the rest as polygons with the points a straight line would hide dropped.
 * Past the image's edge there is no ink, so shapes close along it.
 */
export function fieldOutline(
  field: InkField,
  width: number,
  height: number,
  step: number,
): string[] {
  const columns = Math.max(1, Math.ceil(width / step));
  const rows = Math.max(1, Math.ceil(height / step));
  // Sample positions, with a ring just outside that carries no ink: its
  // positions are the edge's own, so shapes end exactly there.
  const xs = new Float64Array(columns + 3);
  const ys = new Float64Array(rows + 3);
  for (let i = 0; i <= columns; i++) xs[i + 1] = (i * width) / columns;
  for (let j = 0; j <= rows; j++) ys[j + 1] = (j * height) / rows;
  xs[columns + 2] = width;
  ys[rows + 2] = height;
  const across = columns + 3;
  const sample = (row: Float64Array, j: number) => {
    const outside = j === 0 || j === rows + 2;
    for (let i = 0; i < across; i++) {
      row[i] =
        outside || i === 0 || i === across - 1 ? -1 : field(xs[i], ys[j]);
    }
  };

  // Every crossing of the outline with the grid, and the one after it,
  // keeping the ink on the right.
  let capacity = 1 << 12;
  let px = new Float32Array(capacity);
  let py = new Float32Array(capacity);
  let after = new Int32Array(capacity);
  let count = 0;
  const cross = (
    xa: number,
    ya: number,
    va: number,
    xb: number,
    yb: number,
    vb: number,
  ) => {
    if (count === capacity) {
      capacity *= 2;
      const grow = <T extends Float32Array | Int32Array>(old: T) => {
        const next = new (old.constructor as new (n: number) => T)(capacity);
        next.set(old);
        return next;
      };
      px = grow(px);
      py = grow(py);
      after = grow(after);
    }
    let x = xa;
    let y = ya;
    if (xa !== xb || ya !== yb) {
      // Between the two samples where the field changes sign: a straight
      // guess, then twice closer on the field itself.
      let x0 = xa;
      let y0 = ya;
      let v0 = va;
      let x1 = xb;
      let y1 = yb;
      let v1 = vb;
      for (let pass = 0; ; pass++) {
        const t = v0 / (v0 - v1);
        x = x0 + (x1 - x0) * t;
        y = y0 + (y1 - y0) * t;
        if (pass === 2) break;
        const v = field(x, y);
        if (v === 0) break;
        if (v > 0 === v0 > 0) {
          x0 = x;
          y0 = y;
          v0 = v;
        } else {
          x1 = x;
          y1 = y;
          v1 = v;
        }
      }
    }
    px[count] = x;
    py[count] = y;
    after[count] = -1;
    return count++;
  };

  let above = new Float64Array(across);
  let below = new Float64Array(across);
  sample(above, 0);
  // The crossing on the top side of each cell of the row being read.
  const tops = new Int32Array(across - 1).fill(-1);
  for (let j = 0; j < rows + 2; j++) {
    sample(below, j + 1);
    let leftPoint = -1;
    for (let i = 0; i < across - 1; i++) {
      const tl = above[i];
      const tr = above[i + 1];
      const bl = below[i];
      const br = below[i + 1];
      const shape =
        (tl > 0 ? 8 : 0) |
        (tr > 0 ? 4 : 0) |
        (br > 0 ? 2 : 0) |
        (bl > 0 ? 1 : 0);
      const top = tops[i];
      const left = leftPoint;
      let right = -1;
      let bottom = -1;
      if (tr > 0 !== br > 0) {
        right = cross(xs[i + 1], ys[j], tr, xs[i + 1], ys[j + 1], br);
      }
      if (bl > 0 !== br > 0) {
        bottom = cross(xs[i], ys[j + 1], bl, xs[i + 1], ys[j + 1], br);
      }
      tops[i] = bottom;
      leftPoint = right;
      switch (shape) {
        case 1:
          after[left] = bottom;
          break;
        case 2:
          after[bottom] = right;
          break;
        case 3:
          after[left] = right;
          break;
        case 4:
          after[right] = top;
          break;
        case 6:
          after[bottom] = top;
          break;
        case 7:
          after[left] = top;
          break;
        case 8:
          after[top] = left;
          break;
        case 9:
          after[top] = bottom;
          break;
        case 11:
          after[top] = right;
          break;
        case 12:
          after[right] = left;
          break;
        case 13:
          after[right] = bottom;
          break;
        case 14:
          after[bottom] = left;
          break;
        case 5:
        case 10: {
          // Two corners opposite each other: joined when the middle of the
          // cell is ink too.
          const middle =
            field((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2) > 0;
          if (shape === 5) {
            if (middle) {
              after[left] = top;
              after[right] = bottom;
            } else {
              after[left] = bottom;
              after[right] = top;
            }
          } else if (middle) {
            after[top] = right;
            after[bottom] = left;
          } else {
            after[top] = left;
            after[bottom] = right;
          }
          break;
        }
      }
    }
    [above, below] = [below, above];
  }

  const pieces: string[] = [];
  let piece = "";
  let first = true;
  // The start of the last shape, in hundredths.
  let lastX = 0;
  let lastY = 0;
  const loopX: number[] = [];
  const loopY: number[] = [];
  const keep: number[] = [];
  const move = (x: number, y: number) => {
    piece += first
      ? `M${numbers([x, y])}`
      : `m${numbers([x - lastX, y - lastY])}`;
    first = false;
    lastX = x;
    lastY = y;
  };
  for (let from = 0; from < count; from++) {
    if (after[from] < 0) continue;
    // One closed outline, every crossing taken once; points a hundredth
    // apart or less are one.
    loopX.length = 0;
    loopY.length = 0;
    for (let at = from; at >= 0 && after[at] >= 0; ) {
      const x = px[at];
      const y = py[at];
      const last = loopX.length - 1;
      if (
        last < 0 ||
        Math.abs(x - loopX[last]) > 0.005 ||
        Math.abs(y - loopY[last]) > 0.005
      ) {
        loopX.push(x);
        loopY.push(y);
      }
      const next = after[at];
      after[at] = -1;
      at = next;
    }
    const size = loopX.length;
    if (size < 3) continue;

    const circle = size >= ROUND_POINTS ? roundDot(loopX, loopY) : null;
    if (circle) {
      const r = Math.round(circle.r * 100);
      if (r < 1) continue;
      move(Math.round(circle.x * 100) - r, Math.round(circle.y * 100));
      // Two half turns, the way the outline went: a hole stays a hole.
      const arc = `a${numbers([r, r])} 0 1 ${circle.hole ? 0 : 1} `;
      piece += `${arc}${numbers([2 * r, 0])}${arc}${numbers([-2 * r, 0])}z`;
    } else {
      simplify(loopX, loopY, keep);
      const startX = Math.round(loopX[keep[0]] * 100);
      const startY = Math.round(loopY[keep[0]] * 100);
      let x = startX;
      let y = startY;
      const deltas: number[] = [];
      for (let k = 1; k < keep.length; k++) {
        const nx = Math.round(loopX[keep[k]] * 100);
        const ny = Math.round(loopY[keep[k]] * 100);
        if (nx === x && ny === y) continue;
        deltas.push(nx - x, ny - y);
        x = nx;
        y = ny;
      }
      // Less than a triangle once rounded: nothing to draw.
      if (deltas.length < 4) continue;
      move(startX, startY);
      piece += `l${numbers(deltas)}z`;
    }
    if (piece.length >= PIECE) {
      pieces.push(piece);
      piece = "";
    }
  }
  if (piece) pieces.push(piece);
  return pieces;
}

/**
 * The circle a closed outline is, when every point sits on one to within
 * {@link ROUND_TOLERANCE}: around the centroid of its area, at the mean
 * distance.
 */
function roundDot(xs: number[], ys: number[]) {
  const size = xs.length;
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let k = 0; k < size; k++) {
    const n = k + 1 === size ? 0 : k + 1;
    const part = xs[k] * ys[n] - xs[n] * ys[k];
    area += part;
    cx += (xs[k] + xs[n]) * part;
    cy += (ys[k] + ys[n]) * part;
  }
  if (Math.abs(area) < 1e-6) return null;
  cx /= 3 * area;
  cy /= 3 * area;
  let r = 0;
  for (let k = 0; k < size; k++) r += Math.hypot(xs[k] - cx, ys[k] - cy);
  r /= size;
  for (let k = 0; k < size; k++) {
    const off = Math.hypot(xs[k] - cx, ys[k] - cy) - r;
    if (off > ROUND_TOLERANCE || off < -ROUND_TOLERANCE) return null;
  }
  // Ink is wound clockwise on screen (a positive area, y pointing down), a
  // hole the other way.
  return { x: cx, y: cy, r, hole: area < 0 };
}

/**
 * The points of a closed outline worth keeping, in order, into `keep`:
 * Douglas-Peucker over spans of {@link SPAN} points, to within
 * {@link TOLERANCE}.
 */
function simplify(xs: number[], ys: number[], keep: number[]) {
  const size = xs.length;
  keep.length = 0;
  const stack: number[] = [];
  for (let start = 0; start < size; start += SPAN) {
    const end = Math.min(size, start + SPAN);
    keep.push(start);
    // The span from `start` to `end`, which is the first point again once
    // the outline has gone around.
    stack.push(start, end);
    const kept: number[] = [];
    while (stack.length) {
      const b = stack.pop()!;
      const a = stack.pop()!;
      if (b - a < 2) continue;
      const ax = xs[a];
      const ay = ys[a];
      const bx = xs[b % size];
      const by = ys[b % size];
      const dx = bx - ax;
      const dy = by - ay;
      const length = dx * dx + dy * dy;
      let far = -1;
      let most = TOLERANCE * TOLERANCE;
      for (let k = a + 1; k < b; k++) {
        const ex = xs[k] - ax;
        const ey = ys[k] - ay;
        // Distance to the segment, or to the point both ends are.
        let d = ex * ex + ey * ey;
        if (length > 0) {
          const t = Math.min(1, Math.max(0, (ex * dx + ey * dy) / length));
          const fx = ex - t * dx;
          const fy = ey - t * dy;
          d = fx * fx + fy * fy;
        }
        if (d > most) {
          most = d;
          far = k;
        }
      }
      if (far < 0) continue;
      kept.push(far);
      stack.push(a, far, far, b);
    }
    kept.sort((m, n) => m - n);
    for (const k of kept) keep.push(k);
  }
}
