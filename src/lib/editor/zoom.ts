/**
 * Canvas zoom, measured in device pixels per rendered pixel: at 1 (1:1)
 * every pixel of the result, the image saved at ×1, covers exactly one
 * screen pixel, so the dither shows as it really is. "fit" follows the
 * viewport and the image.
 */
export type Zoom = number | "fit";

/** Zoom levels offered by name ("1:1", "2×"…), besides Fit. */
export const ZOOM_PRESETS = [1, 2, 4, 8] as const;

/** One step of zoom in or out (buttons, keys, wheel notch). */
export const ZOOM_STEP = 1.25;

/** Largest zoom: a rendered pixel at most this many screen pixels wide. */
export const MAX_ZOOM = 64;

/** Share of the viewport the image fills when fitted. */
export const FIT_PADDING = 0.92;

type Size = { width: number; height: number };
type Point = { x: number; y: number };

/**
 * The zoom that fits a result of `result` pixels in `view` (CSS pixels) on
 * a screen with `dpr` device pixels per CSS pixel.
 */
export function fitZoom(view: Size, result: Size, dpr: number): number {
  if (!view.width || !view.height || !result.width || !result.height) {
    return 1;
  }
  return (
    Math.min(view.width / result.width, view.height / result.height) *
    FIT_PADDING *
    dpr
  );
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
 * the fit, for images smaller than the view).
 */
export function clampZoom(zoom: number, fit: number): number {
  const min = Math.min(1, fit) / 10;
  const max = Math.max(MAX_ZOOM, fit);
  return Math.min(max, Math.max(min, zoom));
}

/** The zoom as shown, a percentage of 1:1 ("200%", "37%", "0.5%"). */
export function formatZoom(zoom: number): string {
  const percent = zoom * 100;
  return `${percent < 10 ? Number(percent.toFixed(1)) : Math.round(percent)}%`;
}

/** The name of a preset ("1:1", "2×"), or null for any other zoom. */
export function presetLabel(zoom: number): string | null {
  if (!ZOOM_PRESETS.includes(zoom as (typeof ZOOM_PRESETS)[number])) {
    return null;
  }
  return zoom === 1 ? "1:1" : `${zoom}×`;
}
