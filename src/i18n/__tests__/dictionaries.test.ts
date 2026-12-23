import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { DEMO as DEMO_EN } from "@/i18n/en/demo";
import { EDITOR as EDITOR_EN } from "@/i18n/en/editor";
import { STUDIO as STUDIO_EN } from "@/i18n/en/studio";
import type { Locale } from "@/i18n/locale";
import {
  algorithmTexts,
  effectTexts,
  galleryTexts,
  homeTexts,
  methodTexts,
  paletteTexts,
  panelTexts,
  privacyTexts,
  recipeTexts,
  shellTexts,
  siteTexts,
} from "@/i18n/pages";
import { DEMO as DEMO_PT_BR } from "@/i18n/pt-br/demo";
import { EDITOR as EDITOR_PT_BR } from "@/i18n/pt-br/editor";
import { STUDIO as STUDIO_PT_BR } from "@/i18n/pt-br/studio";
import { WORK_TITLES } from "@/i18n/pt-br/work-titles";
import { WORK_WORDS } from "@/i18n/pt-br/works";
import { WORK_GUIDES } from "@/lib/work-guides";
import { WORKS } from "@/lib/works";

/** Every dictionary, in English and in Portuguese. */
const DICTIONARIES: [name: string, english: unknown, portuguese: unknown][] = [
  ["editor's", EDITOR_EN, EDITOR_PT_BR],
  ["studio's", STUDIO_EN, STUDIO_PT_BR],
  ["demo's", DEMO_EN, DEMO_PT_BR],
  ...Object.entries({
    "algorithms'": algorithmTexts,
    "effects'": effectTexts,
    "gallery's": galleryTexts,
    "home's": homeTexts,
    "methods'": methodTexts,
    "palettes'": paletteTexts,
    "panel's": panelTexts,
    "privacy page's": privacyTexts,
    "recipes'": recipeTexts,
    "shell's": shellTexts,
    "site's": siteTexts,
  } satisfies Record<string, (locale: Locale) => unknown>).map(
    ([name, texts]): [string, unknown, unknown] => [
      name,
      texts("en"),
      texts("pt-br"),
    ],
  ),
];

/** Every text of a dictionary by its place: "bar.undo", "topics.0.title". */
function leaves(value: unknown, at = ""): [string, unknown][] {
  if (typeof value !== "object" || value === null || isValidElement(value)) {
    return [[at, value]];
  }
  return Object.entries(value).flatMap(([key, inner]) =>
    leaves(inner, at ? `${at}.${key}` : key),
  );
}

/** What reads the same in both languages, on purpose. */
const SAME = new Set([
  // Names of people, of methods, of machines and of formats.
  ...["Floyd–Steinberg", "Jarvis–Judice–Ninke", "Stucki", "Burkes", "Sierra"],
  ...["Sierra Lite", "Atkinson", "Riemersma", "Ostromoukhov", "Knoll"],
  ...["Bayer 2×2", "Bayer 4×4", "Bayer 8×8", "Yliluoma", "Void-and-Cluster"],
  ...["Game Boy", "Game Boy Pocket", "PICO-8", "Apple II hi-res", "CGA", "EGA"],
  ...["ZX Spectrum", "Commodore 64", "MSX", "NES", "Google Analytics"],
  ...["ASCII", "CMYK", "PNG", "SVG", "GIF", "(GIF)", "CC0", "Sobel, 3×3"],
  "google-analytics",
  "Game Boy · Bayer 4×4 · 160 × 144",
  // Words Portuguese shares, or took from English.
  ...["1-bit", "Pixel art", "Pixels", "pixel", "Zoom", "Site", "Editor"],
  ...["Original", "Magenta", "Hardware", "mm", "cm"],
  // Keys.
  ...["Command", "Control", "Shift"],
]);

describe.each(DICTIONARIES)("the %s texts", (_, english, portuguese) => {
  const en = new Map(leaves(english));
  const pt = new Map(leaves(portuguese));

  it("are as many in every language, in the same places", () => {
    expect([...pt.keys()].sort()).toEqual([...en.keys()].sort());
    for (const [place, text] of en) {
      expect(typeof pt.get(place), place).toBe(typeof text);
      // Neither is empty alone.
      expect(!pt.get(place), place).toBe(!text);
    }
  });

  it("have nothing left in English", () => {
    const left = [...en].filter(
      ([place, text]) =>
        typeof text === "string" &&
        /\p{L}{2}/u.test(text) &&
        !place.endsWith("href") &&
        pt.get(place) === text &&
        !SAME.has(text),
    );
    expect(left).toEqual([]);
  });
});

describe("the gallery's pictures", () => {
  it("have a title and a description in every language", () => {
    const slugs = WORKS.map(({ slug }) => slug).sort();
    for (const words of [WORK_GUIDES, WORK_WORDS, WORK_TITLES]) {
      expect(Object.keys(words).sort()).toEqual(slugs);
    }
    for (const slug of slugs) {
      const { shows, blurb } = WORK_WORDS[slug];
      expect(shows, slug).not.toBe(WORK_GUIDES[slug].shows);
      expect(blurb, slug).not.toBe(WORK_GUIDES[slug].blurb);
    }
  });
});
