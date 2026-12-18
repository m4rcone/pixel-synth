import { describe, expect, it } from "vitest";
import {
  clampZoom,
  FIT_PADDING,
  fitZoom,
  formatZoom,
  MAX_ZOOM,
  placeImage,
  presetLabel,
  rescalePosition,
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

  it("fits the result in the view", () => {
    const view = { width: 1000, height: 1000 };
    const fit = fitZoom(view, result, 2);
    const canvas = { width: 2000, height: 2000 };
    expect(
      placeImage(fit, result, canvas, { x: 0, y: 0 }, 2).width / 2,
    ).toBeCloseTo(1000 * FIT_PADDING);
    // A tall view: the width limits.
    expect(fitZoom({ width: 300, height: 1000 }, result, 1)).toBeCloseTo(
      (300 / 900) * FIT_PADDING,
    );
    expect(fitZoom({ width: 0, height: 0 }, result, 2)).toBe(1);
  });

  it("clamps between a tenth of the fit and the largest zoom", () => {
    expect(clampZoom(0.001, 0.5)).toBe(0.05);
    expect(clampZoom(1000, 0.5)).toBe(MAX_ZOOM);
    // Tiny images: the fit can exceed the largest zoom, and 1:1 stays in.
    expect(clampZoom(1000, 200)).toBe(200);
    expect(clampZoom(1, 200)).toBe(1);
  });

  it("names the zoom", () => {
    expect(formatZoom(1)).toBe("100%");
    expect(formatZoom(0.374)).toBe("37%");
    expect(formatZoom(0.0549)).toBe("5.5%");
    expect(presetLabel(1)).toBe("1:1");
    expect(presetLabel(4)).toBe("4×");
    expect(presetLabel(3)).toBeNull();
  });
});
