import { describe, expect, it } from "vitest";
import {
  clampPrintWidth,
  convertPrint,
  defaultPrintFactor,
  formatMm,
  pixelMm,
  pixelsPerMeter,
  printDpi,
  printFactors,
  printHeight,
  screenLpi,
} from "../print";

describe("print size", () => {
  it("measures density, pixel size and screen ruling", () => {
    const print = { width: 254, unit: "mm" } as const;
    // 254 mm is 10 inches.
    expect(printDpi(3000, print)).toBeCloseTo(300);
    expect(pixelsPerMeter(3000, print)).toBe(11811);
    expect(pixelMm(1000, print)).toBeCloseTo(0.254);
    // 100 pixels per inch, cells 8 pixels apart.
    expect(screenLpi(1000, print, 8)).toBeCloseTo(12.5);
    expect(printHeight({ width: 800, height: 600 }, print)).toBe(191);
  });

  it("converts between units", () => {
    expect(convertPrint({ width: 254, unit: "mm" }, "in")).toEqual({
      width: 10,
      unit: "in",
    });
    expect(convertPrint({ width: 8.5, unit: "in" }, "cm")).toEqual({
      width: 21.6,
      unit: "cm",
    });
  });

  it("keeps a typed width inside what a print can be", () => {
    expect(clampPrintWidth(200, "mm")).toBe(200);
    expect(clampPrintWidth(0.1, "cm")).toBe(0.5);
    expect(clampPrintWidth(9999, "in")).toBe(196.85);
    expect(clampPrintWidth(Number.NaN, "mm")).toBeNull();
    expect(clampPrintWidth(-3, "mm")).toBeNull();
  });

  it("offers the whole factors that reach each density", () => {
    // 800 pixels across 8 inches: 100 DPI at ×1.
    const factors = printFactors(
      { width: 800, height: 600 },
      { width: 8, unit: "in" },
    );
    expect(factors).toEqual([
      { factor: 2, dpi: 200, target: 150 },
      { factor: 3, dpi: 300, target: 300 },
      { factor: 6, dpi: 600, target: 600 },
      { factor: 12, dpi: 1200, target: 1200 },
    ]);
    expect(defaultPrintFactor(factors)).toBe(3);
  });

  it("drops factors too large to save and repeats none", () => {
    // Already 1000 DPI at ×1: three targets share ×1.
    expect(
      printFactors({ width: 1000, height: 1000 }, { width: 1, unit: "in" }),
    ).toEqual([
      { factor: 1, dpi: 1000, target: 150 },
      { factor: 2, dpi: 2000, target: 1200 },
    ]);
    // A poster: 1200 DPI would be past what browsers save.
    const poster = printFactors(
      { width: 2000, height: 2000 },
      { width: 500, unit: "mm" },
    );
    expect(poster.map(({ factor }) => factor)).toEqual([2, 3]);
    expect(defaultPrintFactor(poster)).toBe(3);
    expect(defaultPrintFactor([])).toBeUndefined();
  });

  it("writes millimeters with the digits they deserve", () => {
    expect(formatMm(0.254)).toBe("0.25 mm");
    expect(formatMm(2.54)).toBe("2.5 mm");
    expect(formatMm(25.4)).toBe("25 mm");
  });
});
