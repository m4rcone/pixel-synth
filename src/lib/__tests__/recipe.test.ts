import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { panelTexts } from "@/i18n/pages";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import {
  ascii,
  filters,
  ink,
  inks,
  mode,
  palette,
  screen,
} from "@/lib/patches";
import { recipeCaption, recipeColors, recipeSections } from "@/lib/recipe";
import { workSettings, WORKS } from "@/lib/works";

const base = DEFAULT_SETTINGS;
const size = { width: 400, height: 500 };

const settings = (patch: Partial<EditorSettings>): EditorSettings => ({
  ...base,
  ...patch,
});

/** A recipe as the panel would list it: "Section / Control: value". */
const lines = (patch: Partial<EditorSettings>) =>
  recipeSections(settings(patch), size, "en").flatMap(({ name, rows }) =>
    rows.map(({ label, value }) => `${name} / ${label}: ${value}`),
  );

describe("a recipe", () => {
  it("lists what a look sets, in the panel's order", () => {
    expect(
      lines({
        algorithm: "halftone",
        ...screen({ size: 6, angle: 22.5, shape: "diamond" }),
        ...ink("#d9261c", "#f3e9d2"),
        ...filters({ contrast: 0.3, saturation: 1.2, gamma: 3 }),
      }),
    ).toEqual([
      "Dither / Algorithm: Halftone",
      "Dither / Screen size: 6 px",
      "Dither / Screen angle: 22.5°",
      "Dither / Dot shape: Diamond",
      "Adjust / Contrast: 0.30",
      "Adjust / Gamma: 3.00",
      "Adjust / Saturation: 0.20",
      "Color / Color mode: 1-bit",
      "Color / Dots: #D9261C",
      "Color / Background: #F3E9D2",
      "Size / Output size: 400 × 500 px",
    ]);
  });

  it("leaves out the controls a mode doesn't have", () => {
    // CMYK turns each ink's screen to its own angle, and a palette takes no
    // threshold.
    expect(
      lines({ algorithm: "halftone", ...mode(base, "cmyk") }).join("\n"),
    ).not.toContain("Screen angle");
    expect(
      lines({ threshold: 90, ...palette(base, "pico8") }).join("\n"),
    ).not.toContain("Threshold");
    expect(lines({ threshold: 90 })).toContain("Dither / Threshold: 90");
  });

  it("tells characters by their set, or by the words typed", () => {
    expect(
      lines({ algorithm: "ascii", ...ascii({ set: "text", text: "MEOW " }) }),
    ).toEqual(
      expect.arrayContaining([
        "Dither / Character set: Your text",
        "Dither / Your text: MEOW",
      ]),
    );
  });

  it.each(LOCALES)("names every control as the panel does (%s)", (locale) => {
    // What the panel's components show, of its texts.
    const folder = join(process.cwd(), "src/components/editor");
    const code = readdirSync(folder)
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => readFileSync(join(folder, name), "utf8"))
      .join("\n");
    const shown = Object.entries(panelTexts(locale))
      .filter(([key]) => new RegExp(`\\bpanel\\.${key}\\b`).test(code))
      .flatMap(([, text]) =>
        typeof text === "object" ? Object.values(text) : text,
      );
    const labels = new Set(
      WORKS.flatMap((work) =>
        recipeSections(workSettings(work), size, locale).flatMap(
          ({ name, rows }) => [name, ...rows.map(({ label }) => label)],
        ),
      ),
    );
    expect(labels.size).toBeGreaterThan(20);
    expect([...labels].filter((label) => !shown.includes(label))).toEqual([]);
  });
});

describe("a recipe's colors", () => {
  it("are what it prints with, its paper last", () => {
    const orange = ink("#ff5a1f", "#0b1026");
    expect(recipeColors(settings(orange))).toEqual(["#ff5a1f", "#0b1026"]);
    expect(recipeColors(settings({ ...orange, background: null }))).toEqual([
      "#ff5a1f",
    ]);
    expect(recipeColors(settings(mode(base, "cmyk")))).toHaveLength(5);
  });

  it("take an image's own palette from the page", () => {
    const own = ["#101010", "#808080", "#f0f0f0"];
    const look = settings({
      color: { ...base.color, mode: "palette", palette: "extracted" },
    });
    expect(recipeColors(look, own).sort()).toEqual(own);
  });
});

describe("a caption", () => {
  it.each([
    [{}, "Floyd–Steinberg, in white on black"],
    [ink("#000000", "#ffffff"), "Floyd–Steinberg, in black on white"],
    [
      {
        algorithm: "halftone",
        ...screen({ size: 6 }),
        ...ink("#111111", "#fff000"),
      },
      "Halftone, 6 px dots at 45°, in one ink on colored paper",
    ],
    [
      {
        algorithm: "line-screen",
        ...screen({ size: 5 }),
        ...mode(base, "rgb"),
      },
      "Line Screen, 5 px lines, in RGB",
    ],
    [
      { algorithm: "ascii", ...ascii({ set: "text", text: "PURR " }) },
      "ASCII, words, in white on black",
    ],
    [
      {
        algorithm: "atkinson",
        ...inks(base, ["#000000", "#ff0000", "#ffffff"]),
      },
      "Atkinson, in three colors",
    ],
    [
      { algorithm: "bayer-4-4", ...palette(base, "gameboy") },
      "Bayer 4×4, in the Game Boy palette",
    ],
  ] as [Partial<EditorSettings>, string][])("reads %#", (patch, caption) => {
    expect(recipeCaption(settings(patch), "en")).toBe(caption);
  });
});
