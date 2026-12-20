import { smoothChannel } from "./filters";
import {
  MIN_THRESHOLD,
  SPOTS,
  TABLE,
  type ScreenImage,
  type ScreenSpot,
} from "./screen";
import type { ScreenSettings } from "./settings";

/**
 * The share of a cell's area whose spot value is lower, for every cell of
 * the folded quarter: the threshold a screen gives a point by area, not by
 * its rank on the pixel grid. Equal values share the middle of their group.
 */
function spotAreas(spot: ScreenSpot) {
  const fn = SPOTS[spot];
  const count = TABLE * TABLE;
  const values = new Float64Array(count);
  for (let j = 0; j < TABLE; j++) {
    for (let i = 0; i < TABLE; i++) {
      values[j * TABLE + i] = fn((i + 0.5) / TABLE, (j + 0.5) / TABLE);
    }
  }
  const order = Array.from({ length: count }, (_, k) => k).sort(
    (x, y) => values[x] - values[y],
  );
  const areas = new Float32Array(count);
  for (let start = 0; start < count; ) {
    let end = start + 1;
    while (end < count && values[order[end]] === values[order[start]]) end++;
    const share = (start + end) / 2 / count;
    for (let k = start; k < end; k++) areas[order[k]] = share;
    start = end;
  }
  return areas;
}

const areaCache = new Map<ScreenSpot, Float32Array>();

/**
 * A screen's threshold (0–1) as a continuous field: at any point, in pixels
 * (a pixel's center is at .5), the share of its cell the dot has covered by
 * the time it reaches that point. The outlines a vector export draws are
 * this field's level lines. On the pixel grid the dither ranks pixels
 * instead (`screenThreshold`), so the two agree in tone everywhere and in
 * shape wherever a cell is many pixels wide.
 */
export function screenField(
  screen: ScreenSettings,
  spot: ScreenSpot,
  light: boolean,
  image?: ScreenImage,
): (x: number, y: number) => number {
  const { size, angle, displace, wave, wavelength } = screen;
  const radians = (angle * Math.PI) / 180;
  const cos = Math.cos(radians) / size;
  const sin = Math.sin(radians) / size;
  const clamp = (t: number) =>
    Math.min(1, Math.max(MIN_THRESHOLD, light ? t : 1 - t));

  if (spot === "line") {
    // Lines bend as the dither's do (`warpedScreenThreshold`).
    const warped = !!image && (displace > 0 || wave > 0);
    let push: Float32Array | null = null;
    if (image && displace > 0) {
      push = Float32Array.from(image.gray);
      smoothChannel(push, image.width, image.height, Math.round(size / 2));
    }
    const lift = displace / 255;
    const turn = (2 * Math.PI) / wavelength;
    return (x, y) => {
      let v = x * sin + y * cos;
      if (warped) {
        if (push) {
          v += sampleBilinear(push, image.width, image.height, x, y) * lift;
        }
        if (wave > 0) v += wave * Math.sin((x * cos - y * sin) * turn);
      }
      return clamp(Math.abs(v - Math.floor(v) - 0.5) * 2);
    };
  }

  let areas = areaCache.get(spot);
  if (!areas) areaCache.set(spot, (areas = spotAreas(spot)));
  const table = areas;
  const last = TABLE - 1;
  return (x, y) => {
    const u = x * cos - y * sin;
    const v = x * sin + y * cos;
    // Folded: from the cell's center (0) to its edge (1), in table cells.
    const a = Math.abs(u - Math.floor(u) - 0.5) * 2 * TABLE - 0.5;
    const b = Math.abs(v - Math.floor(v) - 0.5) * 2 * TABLE - 0.5;
    const i = Math.min(last, Math.max(0, Math.floor(a)));
    const j = Math.min(last, Math.max(0, Math.floor(b)));
    const i1 = Math.min(last, i + 1);
    const j1 = Math.min(last, j + 1);
    const fa = Math.min(1, Math.max(0, a - i));
    const fb = Math.min(1, Math.max(0, b - j));
    const top = table[j * TABLE + i] * (1 - fa) + table[j * TABLE + i1] * fa;
    const bottom =
      table[j1 * TABLE + i] * (1 - fa) + table[j1 * TABLE + i1] * fa;
    return clamp(top * (1 - fb) + bottom * fb);
  };
}

/**
 * A plane of one value per pixel read at any point, in pixels (a pixel's
 * center is at .5), between the four pixels around it; past the edge, the
 * edge's value.
 */
export function sampleBilinear(
  plane: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
) {
  const fx = Math.min(width - 1, Math.max(0, x - 0.5));
  const fy = Math.min(height - 1, Math.max(0, y - 0.5));
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const top = plane[y0 * width + x0] * (1 - tx) + plane[y0 * width + x1] * tx;
  const bottom =
    plane[y1 * width + x0] * (1 - tx) + plane[y1 * width + x1] * tx;
  return top * (1 - ty) + bottom * ty;
}
