/**
 * Canvas zoom, measured in device pixels per rendered pixel: at 1 (1:1)
 * every pixel of the result, the image saved at ×1, covers exactly one
 * screen pixel, so the dither shows as it really is. "fit" follows the
 * viewport and the image.
 */
export type Zoom = number | "fit";

/** Zoom levels offered by name ("1:1", "2×"…), besides Fit. */
export const ZOOM_PRESETS = [1, 2, 4, 8] as const;

/** One step of zoom in or out (buttons, keys). */
export const ZOOM_STEP = 1.25;

/** Zoom of a mouse wheel's notch, which browsers report as 100 px. */
export const WHEEL_ZOOM = 1.1;
const WHEEL_NOTCH = 100;

/** Pixels in each unit a wheel event can measure in: a pixel, a line, a page. */
const WHEEL_UNITS = [1, WHEEL_NOTCH / 3, WHEEL_NOTCH * 8];

/** Largest zoom: a rendered pixel at most this many screen pixels wide. */
export const MAX_ZOOM = 64;

/** A difference in zoom that can't show: 0.1 px over 10,000. */
const ZOOM_PRECISION = 1e-5;

/** Share of the viewport an image shrunk to fit it fills. */
export const FIT_PADDING = 0.92;

/**
 * Past this share, a fitted image has no margin left. One enlarged many
 * times takes a step less then, which makes it only a little smaller; for
 * one enlarged a few times, a step is worth more than the margin.
 */
const SNUG = 0.97;
const MANY_STEPS = 8;

/** How much of the image panning leaves in the view, in CSS pixels. */
export const KEPT_IN_VIEW = 48;

type Size = { width: number; height: number };
type Point = { x: number; y: number };

/**
 * The zoom that fits a result of `result` pixels in `view` (CSS pixels) on
 * a screen with `dpr` device pixels per CSS pixel. An image the view has
 * room for is enlarged in whole steps, so that all of its dots come out the
 * same size: at 1.5× some would be twice as large as others, a pattern that
 * isn't in the image. A larger one shrinks to fit, smoothly.
 */
export function fitZoom(view: Size, result: Size, dpr: number): number {
  if (!view.width || !view.height || !result.width || !result.height) {
    return 1;
  }
  const full =
    Math.min(view.width / result.width, view.height / result.height) * dpr;
  // Rounding must not cost a step: a view of exactly twice the image.
  const steps = Math.floor(full + ZOOM_PRECISION);
  if (steps < 1) return full * FIT_PADDING;
  return steps >= MANY_STEPS && steps / full > SNUG ? steps - 1 : steps;
}

/**
 * A side of the canvas in device pixels: `snapped`, the browser's own count,
 * where it differs from the CSS size times the ratio only as rounding does.
 * Safari gives none, and Chrome showing a page as a phone would counts CSS
 * pixels: taken as they came, the image was drawn three times too large for
 * its canvas, and Fit cut it.
 */
export function canvasSide(css: number, dpr: number, snapped?: number) {
  const side = Math.round(css * dpr);
  return snapped !== undefined && Math.abs(snapped - side) <= 1
    ? snapped
    : side;
}

/**
 * Where the image goes on a canvas `canvas` device pixels in size, all in
 * device pixels: its size straight from the zoom (at 1:1 exactly the
 * result's), centered and moved by `position` (CSS pixels), its corner on a
 * whole pixel. The original is laid over the same rectangle as the result,
 * whatever the processing scale.
 */
export function placeImage(
  zoom: number,
  result: Size,
  canvas: Size,
  position: Point,
  dpr: number,
) {
  const width = zoom * result.width;
  const height = zoom * result.height;
  return {
    left: Math.round((canvas.width - width) / 2 + position.x * dpr),
    top: Math.round((canvas.height - height) / 2 + position.y * dpr),
    width,
    height,
  };
}

/**
 * The pan offset that keeps the same point of the image at the view's
 * center when, at a set zoom, the result changes size (another processing
 * scale): the image grows or shrinks around the view's center.
 */
export function rescalePosition(position: Point, from: Size, to: Size): Point {
  if (!from.width || !from.height) return position;
  return {
    x: position.x * (to.width / from.width),
    y: position.y * (to.height / from.height),
  };
}

/**
 * Keeps a zoom between a tenth of the fitted size (and never above 1:1 at
 * that end, so small images can still be seen 1:1) and {@link MAX_ZOOM} (or
 * the fit, for images smaller than the view). Many small steps that lead to
 * a level offered by name land on it, not on 0.9999997 of it.
 */
export function clampZoom(zoom: number, fit: number): number {
  const min = Math.min(1, fit) / 10;
  const max = Math.max(MAX_ZOOM, fit);
  const level = ZOOM_PRESETS.find(
    (preset) => Math.abs(zoom / preset - 1) < ZOOM_PRECISION,
  );
  return Math.min(max, Math.max(min, level ?? zoom));
}

/**
 * How much a wheel event zooms: by the distance scrolled up or down, so the
 * many small events of a trackpad and the few large ones of a mouse zoom the
 * same over the same distance, and a sideways scroll doesn't zoom.
 *
 * Browsers send a trackpad's pinch as a wheel event with Ctrl down, whose
 * distance is 100 × the natural logarithm of how far the fingers spread.
 * Undone here, the image follows the fingers. A mouse's notch with Ctrl held
 * is far longer than any pinch: it counts as one {@link ZOOM_STEP}.
 */
export function wheelZoom({
  deltaY,
  deltaMode,
  ctrlKey,
}: Pick<WheelEvent, "deltaY" | "deltaMode" | "ctrlKey">): number {
  const distance = deltaY * (WHEEL_UNITS[deltaMode] ?? 1);
  if (!ctrlKey) return WHEEL_ZOOM ** (-distance / WHEEL_NOTCH);
  return Math.min(
    ZOOM_STEP,
    Math.max(1 / ZOOM_STEP, Math.exp(-distance / 100)),
  );
}

/**
 * Zooms by `factor` with what is at `from` in the view (CSS pixels from its
 * corner) going to `to`: the same point under a wheel, the middle of the
 * fingers before and after a pinch moved them.
 */
export function zoomAround(
  { zoom, position }: { zoom: number; position: Point },
  factor: number,
  { view, fit, from, to }: { view: Size; fit: number; from: Point; to: Point },
): { zoom: number; position: Point } {
  const next = clampZoom(zoom * factor, fit);
  // The image's center moves away from the point by the same ratio.
  const ratio = next / zoom;
  const along = (length: number, at: number, start: number, end: number) =>
    end + (length / 2 + at - start) * ratio - length / 2;
  return {
    zoom: next,
    position: {
      x: along(view.width, position.x, from.x, to.x),
      y: along(view.height, position.y, from.y, to.y),
    },
  };
}

/**
 * The nearest pan offset that leaves some of the image in the view, on each
 * axis: {@link KEPT_IN_VIEW} of it, or all of an image smaller than that.
 */
export function clampPosition(
  position: Point,
  zoom: number,
  result: Size,
  view: Size,
  dpr: number,
): Point {
  const clamp = (offset: number, pixels: number, length: number) => {
    const shown = (zoom * pixels) / dpr;
    const most = (length + shown) / 2 - Math.min(KEPT_IN_VIEW, shown, length);
    return Math.min(most, Math.max(-most, offset));
  };
  return {
    x: clamp(position.x, result.width, view.width),
    y: clamp(position.y, result.height, view.height),
  };
}

/**
 * The zoom as shown: the whole steps by name ("1:1", "2×"), any other as a
 * percentage of 1:1 ("125%", "37%", "0.5%").
 */
export function formatZoom(zoom: number): string {
  if (zoom === 1) return "1:1";
  if (Number.isInteger(zoom)) return `${zoom}×`;
  const percent = zoom * 100;
  return `${percent < 10 ? Number(percent.toFixed(1)) : Math.round(percent)}%`;
}
