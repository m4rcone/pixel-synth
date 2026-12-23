import { describe, expect, it } from "vitest";
import {
  canvasSide,
  clampPosition,
  clampZoom,
  FIT_PADDING,
  fitZoom,
  formatZoom,
  KEPT_IN_VIEW,
  MAX_ZOOM,
  placeImage,
  rescalePosition,
  WHEEL_ZOOM,
  wheelZoom,
  ZOOM_STEP,
  zoomAround,
} from "../zoom";

describe("zoom", () => {
  const result = { width: 900, height: 600 };

  it("measures 1:1 in screen pixels per rendered pixel", () => {
    const canvas = { width: 2000, height: 1000 };
    const centered = { x: 0, y: 0 };
    // Whatever the screen, 1:1 is the result's own size in device pixels.
    expect(placeImage(1, result, canvas, centered, 2)).toEqual({
      left: 550,
      top: 200,
      width: 900,
      height: 600,
    });
    expect(placeImage(4, result, canvas, centered, 1)).toMatchObject({
      width: 3600,
      height: 2400,
    });
    // At fractional ratios too: no rounding trip through CSS pixels.
    for (const dpr of [1.1, 1.25, 1.75, 2.625, 2.75]) {
      for (const width of [1359, 1414, 1798, 1003]) {
        const size = { width, height: 943 };
        const placed = placeImage(1, size, canvas, { x: 13.3, y: 7.1 }, dpr);
        expect(placed.width).toBe(width);
        expect(placed.height).toBe(943);
        expect(Number.isInteger(placed.left)).toBe(true);
        expect(Number.isInteger(placed.top)).toBe(true);
      }
    }
  });

  it("pans in CSS pixels", () => {
    const canvas = { width: 2000, height: 1000 };
    expect(placeImage(1, result, canvas, { x: 10, y: -5 }, 2)).toMatchObject({
      left: 570,
      top: 190,
    });
  });

  it("keeps the point at the view's center when the result changes size", () => {
    const position = { x: 300, y: -120 };
    expect(
      rescalePosition(position, result, { width: 450, height: 300 }),
    ).toEqual({ x: 150, y: -60 });
    expect(rescalePosition(position, result, result)).toEqual(position);
    expect(rescalePosition(position, { width: 0, height: 0 }, result)).toEqual(
      position,
    );
  });

  it("shrinks a result larger than the view to fit it, with a margin", () => {
    // The side that has less room limits it.
    expect(fitZoom({ width: 300, height: 1000 }, result, 1)).toBeCloseTo(
      (300 / 900) * FIT_PADDING,
    );
    expect(fitZoom({ width: 900, height: 150 }, result, 2)).toBeCloseTo(
      0.5 * FIT_PADDING,
    );
    expect(fitZoom({ width: 0, height: 0 }, result, 2)).toBe(1);
  });

  it("enlarges a result the view has room for in whole steps", () => {
    const fit = (width: number, height: number, dpr = 1) =>
      fitZoom({ width, height }, result, dpr);
    // From the room it needs to the room for one more, the same step: even
    // with nothing left around it, as half the size would be a poor trade.
    expect(fit(900, 600)).toBe(1);
    expect(fit(1799, 1199)).toBe(1);
    expect(fit(1800, 1200)).toBe(2);
    expect(fit(899, 600)).toBeLessThan(1);
    // In the screen's own pixels: laptops show 900 × 600 twice as large.
    expect(fit(1080, 628, 2)).toBe(2);
    expect(fit(390, 244, 3)).toBe(1);
    // Browser zoom gives ratios that don't divide: 1.1 × 1636.363….
    expect(fit(1800 / 1.1, 1200 / 1.1, 1.1)).toBe(2);
  });

  it("keeps a margin where a step less is only a little smaller", () => {
    const small = { width: 100, height: 100 };
    const fit = (side: number) =>
      fitZoom({ width: side, height: 5000 }, small, 1);
    expect(fit(700)).toBe(7);
    expect(fit(800)).toBe(7);
    expect(fit(824)).toBe(7);
    expect(fit(830)).toBe(8);
    expect(fit(1600)).toBe(15);
    expect(fit(1670)).toBe(16);
  });

  it("never goes past the view, nor leaves half of it for a step", () => {
    for (let side = 40; side < 4000; side += 7) {
      const zoom = fitZoom({ width: side, height: 9999 }, small(), 1.5);
      const share = (zoom * 90) / (side * 1.5);
      expect(share, `${side} px`).toBeLessThanOrEqual(1 + 1e-6);
      expect(share, `${side} px`).toBeGreaterThan(0.5);
    }
    function small() {
      return { width: 90, height: 60 };
    }
  });

  it("takes the browser's count of a canvas's pixels only as a rounding", () => {
    // Browser zoom at 110%: the browser knows which way the edge snapped.
    expect(canvasSide(1079.5, 1.1, 1187)).toBe(1187);
    expect(canvasSide(1079.5, 1.1, 1188)).toBe(1188);
    // Safari gives none.
    expect(canvasSide(390, 3)).toBe(1170);
    // Chrome's phone view counts CSS pixels, and a screen just left counts
    // the ones it had.
    expect(canvasSide(390, 3, 390)).toBe(1170);
    expect(canvasSide(1080, 1, 2160)).toBe(1080);
  });

  it("clamps between a tenth of the fit and the largest zoom", () => {
    expect(clampZoom(0.001, 0.5)).toBe(0.05);
    expect(clampZoom(1000, 0.5)).toBe(MAX_ZOOM);
    // Tiny images: the fit can exceed the largest zoom, and 1:1 stays in.
    expect(clampZoom(1000, 200)).toBe(200);
    expect(clampZoom(1, 200)).toBe(1);
  });

  it("lands on the named levels, rounding errors aside", () => {
    expect(clampZoom(0.9999997, 0.5)).toBe(1);
    expect(clampZoom(4.000002, 0.5)).toBe(4);
    // Any other zoom is left alone, however close.
    expect(clampZoom(2.001, 0.5)).toBe(2.001);
  });

  it("names the zoom", () => {
    expect(formatZoom(1)).toBe("1:1");
    expect(formatZoom(3)).toBe("3×");
    expect(formatZoom(1.25)).toBe("125%");
    expect(formatZoom(0.374)).toBe("37%");
    expect(formatZoom(0.0549)).toBe("5.5%");
  });
});

describe("a wheel", () => {
  const scroll = (deltaY: number, deltaMode = 0) =>
    wheelZoom({ deltaY, deltaMode, ctrlKey: false });
  const pinch = (deltaY: number) =>
    wheelZoom({ deltaY, deltaMode: 0, ctrlKey: true });

  it("zooms by the distance, however many events carry it", () => {
    expect(scroll(-100)).toBeCloseTo(WHEEL_ZOOM);
    expect(scroll(100)).toBeCloseTo(1 / WHEEL_ZOOM);
    // A trackpad's stream of small steps, and one notch of a mouse.
    expect(scroll(-4) ** 25).toBeCloseTo(scroll(-100));
    // Three lines are a notch, the way Firefox counts them.
    expect(scroll(-3, 1)).toBeCloseTo(scroll(-100));
  });

  it("doesn't zoom on a sideways scroll", () => {
    expect(scroll(0)).toBe(1);
    expect(pinch(0)).toBe(1);
  });

  it("follows the fingers of a trackpad pinch", () => {
    // Chromium sends 100 × the natural logarithm of each step's spread.
    const steps = [1.02, 1.05, 1.1, 1.08];
    const zoomed = steps.reduce(
      (zoom, step) => zoom * pinch(-100 * Math.log(step)),
      1,
    );
    expect(zoomed).toBeCloseTo(1.02 * 1.05 * 1.1 * 1.08);
    // Ctrl and a mouse's notch come the same way, with a distance no pinch
    // has in one event: one step.
    expect(pinch(-120)).toBe(ZOOM_STEP);
    expect(pinch(120)).toBe(1 / ZOOM_STEP);
  });
});

describe("zooming around a point", () => {
  const view = { width: 800, height: 600 };
  /** Where a point of the image (from its center, at 1:1) is in the view. */
  const shown = (
    { zoom, position }: ReturnType<typeof zoomAround>,
    point: { x: number; y: number },
  ) => ({
    x: view.width / 2 + position.x + point.x * zoom,
    y: view.height / 2 + position.y + point.y * zoom,
  });

  it("keeps what is under the pointer there", () => {
    const start = { zoom: 2, position: { x: 30, y: -10 } };
    const from = shown(start, { x: 100, y: 50 });
    const next = zoomAround(start, 1.5, { view, fit: 1, from, to: from });
    expect(next.zoom).toBe(3);
    expect(shown(next, { x: 100, y: 50 }).x).toBeCloseTo(from.x);
    expect(shown(next, { x: 100, y: 50 }).y).toBeCloseTo(from.y);
  });

  it("moves with the fingers, as far as they go", () => {
    const start = { zoom: 1, position: { x: 0, y: 0 } };
    const from = { x: 500, y: 200 };
    const to = { x: 460, y: 260 };
    const next = zoomAround(start, 2, { view, fit: 1, from, to });
    // The point that was between the fingers still is.
    const point = { x: from.x - 400, y: from.y - 300 };
    expect(shown(next, point)).toEqual(to);
  });

  it("stops at the limits without sliding the image", () => {
    const start = { zoom: MAX_ZOOM, position: { x: 12, y: 34 } };
    const from = { x: 700, y: 20 };
    expect(zoomAround(start, 1.5, { view, fit: 1, from, to: from })).toEqual(
      start,
    );
  });
});

describe("panning", () => {
  const view = { width: 800, height: 600 };
  const result = { width: 1000, height: 100 };

  it("leaves part of the image in the view, on every side", () => {
    for (const [dpr, zoom] of [
      [1, 1],
      [2, 2],
      [2, 1],
    ]) {
      const width = (result.width * zoom) / dpr;
      const height = (result.height * zoom) / dpr;
      const far = clampPosition({ x: 1e6, y: 1e6 }, zoom, result, view, dpr);
      // The image's left edge is that far from the view's right one.
      const left = view.width / 2 + far.x - width / 2;
      const top = view.height / 2 + far.y - height / 2;
      expect(view.width - left).toBeCloseTo(KEPT_IN_VIEW);
      expect(view.height - top).toBeCloseTo(KEPT_IN_VIEW);
      // The other way too, the same distance from the center.
      expect(
        clampPosition({ x: -1e6, y: -1e6 }, zoom, result, view, dpr),
      ).toEqual({ x: -far.x, y: -far.y });
    }
  });

  it("keeps an image smaller than that whole", () => {
    const icon = { width: 16, height: 16 };
    const far = clampPosition({ x: 1e6, y: 0 }, 1, icon, view, 1);
    expect(view.width / 2 + far.x + icon.width / 2).toBe(view.width);
  });

  it("leaves a position within the limits as it is", () => {
    const position = { x: 212.5, y: -90 };
    expect(clampPosition(position, 1, result, view, 2)).toEqual(position);
  });
});
