import { describe, expect, it } from "vitest";
import {
  CENTERED,
  DECIMALS,
  DEGREES,
  LINES,
  multipleOf,
  numberIn,
  PERCENT,
  PIXELS,
  typedValue,
  WHOLE,
  WHOLE_PERCENT,
  type Readout,
} from "../readouts";

describe("numberIn", () => {
  it.each([
    ["0.25", 0.25],
    ["55%", 55],
    ["8 px", 8],
    ["52.5°", 52.5],
    ["0.20 lines", 0.2],
    // A comma is a point, where people type one.
    ["1,5", 1.5],
    [",5", 0.5],
    [".5", 0.5],
    ["5.", 5],
    ["-0.2", -0.2],
    // The minus signs a phone or a document gives.
    ["−0,2", -0.2],
    ["– 0.2", -0.2],
    ["  12 ", 12],
  ])("reads %j as %d", (text, number) => {
    expect(numberIn(text)).toBe(number);
  });

  it.each(["", " ", "-", "%", "abc", "."])("finds none in %j", (text) => {
    expect(numberIn(text)).toBeNull();
  });
});

describe("typedValue", () => {
  /** Every value a slider stops at, as Radix rounds them. */
  const stops = (min: number, max: number, step: number) =>
    Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) =>
      Number((min + i * step).toFixed(2)),
    );

  it.each<[string, Readout, number, number, number]>([
    ["decimals", DECIMALS, -1, 1, 0.01],
    ["centered", CENTERED, 0, 2, 0.01],
    ["percent", PERCENT, 0, 1, 0.01],
    ["whole", WHOLE, 0, 255, 1],
    ["pixels", PIXELS, 4, 64, 1],
    ["whole percent", WHOLE_PERCENT, 0, 100, 1],
    ["multiples of a height", multipleOf(8), 1, 4, 1],
    ["degrees", DEGREES, 0, 180, 7.5],
    ["lines", LINES, 0, 4, 0.05],
  ])(
    "%s: what a stop shows, typed, is that stop",
    (_, readout, min, max, step) => {
      for (const value of stops(min, max, step)) {
        const shown = readout.show(value);
        expect(typedValue(shown, readout, { min, max }), shown).toBe(value);
      }
    },
  );

  it("keeps the value within the range", () => {
    const range = { min: 0, max: 2 };
    expect(typedValue("9", CENTERED, range)).toBe(2);
    expect(typedValue("-9", CENTERED, range)).toBe(0);
    expect(typedValue("900%", PERCENT, { min: 0.05, max: 1 })).toBe(1);
    expect(typedValue("1", PERCENT, { min: 0.05, max: 1 })).toBe(0.05);
  });

  it("goes between a slider's stops only where the setting does", () => {
    expect(typedValue("37.25", DEGREES, { min: 0, max: 180 })).toBe(37.3);
    expect(typedValue("0.33", LINES, { min: 0, max: 4 })).toBe(0.33);
    expect(typedValue("12.6", PIXELS, { min: 4, max: 64 })).toBe(13);
    expect(typedValue("0.123", DECIMALS, { min: 0, max: 1 })).toBe(0.12);
    expect(typedValue("20", multipleOf(8), { min: 1, max: 4 })).toBe(3);
  });

  it("asks a scale only for what its ends show", () => {
    const log: Readout = {
      show: (v) => (10 ** v).toFixed(2),
      read: (n) => Math.log10(n),
    };
    const range = { min: -1, max: 1 };
    expect(typedValue("0", log, range)).toBe(-1);
    expect(typedValue("-5", log, range)).toBe(-1);
    expect(typedValue("99", log, range)).toBe(1);
    expect(typedValue("1", log, range)).toBe(0);
  });

  it("has no value for a text without a number", () => {
    expect(typedValue("", DECIMALS, { min: 0, max: 1 })).toBeNull();
    expect(typedValue("much", DECIMALS, { min: 0, max: 1 })).toBeNull();
  });
});
