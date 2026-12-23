import { describe, expect, it } from "vitest";
import { fitTitle, widestWord } from "@/lib/fit-title";

describe("the size a title fits its column at", () => {
  // Measured in Geist Bold: a little more keeps the word in, a lot more would
  // make titles small for nothing.
  it.each([
    ["Ostromoukhov", 6.65],
    ["computadores", 6.56],
    ["aglomerados", 5.84],
    ["Commodore", 5.49],
    ["Riemersma", 5.02],
    ["Retículas", 4.24],
  ])("knows how wide %s is", (word, em) => {
    const width = widestWord([word]);
    expect(width).toBeGreaterThanOrEqual(em);
    expect(width).toBeLessThan(em * 1.06);
  });

  it("goes by the widest word of all, which can end in a dash", () => {
    expect(widestWord(["Dithering Ostromoukhov"])).toBe(
      widestWord(["Ostromoukhov"]),
    );
    expect(widestWord(["Jarvis–Judice–Ninke"])).toBe(widestWord(["Judice–"]));
    expect(widestWord(["ASCII", "Ordenados"])).toBe(widestWord(["Ordenados"]));
  });

  it("shares the column among its letters", () => {
    expect(fitTitle(["mm"])).toEqual({
      "--title-fit": "calc((100cqi) / 1.70)",
    });
    expect(fitTitle(["mm"], "25vw - 2rem")).toEqual({
      "--title-fit": "calc((25vw - 2rem) / 1.70)",
    });
  });
});
