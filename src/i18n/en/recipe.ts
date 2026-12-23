import type { AsciiSet } from "@/lib/editor/settings";
import { spellNumber } from "@/lib/spell-number";

/**
 * How the pages read a look back (lib/recipe.ts), around the names that its
 * controls have in the panel (panel.ts).
 */
export const RECIPE = {
  /** A switch's value, where a recipe lists it. */
  on: "On",
  /** A palette of the visitor's own, in a recipe. */
  customPalette: (colors: number) => `Custom, ${spellNumber(colors)} colors`,

  /** A look in one phrase: "Halftone, 6 px dots at 45°, in white on black". */
  caption: {
    screen: (what: "dots" | "lines", size: string, angle: string | null) =>
      `${size} ${what}${angle ? ` at ${angle}` : ""}`,
    characters: {
      standard: "standard characters",
      detailed: "detailed characters",
      blocks: "blocks characters",
      digits: "digits",
      custom: "custom characters",
      text: "words",
    } satisfies Record<AsciiSet, string> as Record<AsciiSet, string>,
    cmyk: "in CMYK",
    rgb: "in RGB",
    custom: (colors: number) => `in ${spellNumber(colors)} colors`,
    extracted: "in the image’s own colors",
    palette: (name: string) => `in the ${name} palette`,
    dotColors: (colors: number) => `in ${spellNumber(colors)} dot colors`,
    whiteOnBlack: "in white on black",
    blackOnWhite: "in black on white",
    noPaper: "in one ink, with no paper",
    oneInk: "in one ink on colored paper",
  },
};

export type RecipeTexts = typeof RECIPE;
