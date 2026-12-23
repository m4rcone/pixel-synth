/**
 * The picture the site compares the algorithms on: a marble bust under two
 * colored lights, the original of the gallery's "Marble", through each of
 * them with everything else at its default. scripts/generate-previews.mjs
 * renders them (`--specimens` for these alone); a unit test checks the
 * files. The swatches the editor lists are a gray ramp instead.
 */

import type { Locale } from "@/i18n/locale";
import { panelTexts, shellTexts } from "@/i18n/pages";
import {
  getAlgorithm,
  type AlgorithmId,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { encodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { ascii, palette } from "@/lib/patches";
import type { PaletteId } from "@/lib/palettes";

/** The gallery's work whose original it is, for the editor to open. */
export const SPECIMEN_WORK = "marble";

export const SPECIMEN_SIZE = { width: 400, height: 500 } as const;

/** The original, at the specimens' size. */
export const SPECIMEN_ORIGINAL = "/bust/original.jpg";

export const specimen = (algorithm: AlgorithmId) => `/bust/${algorithm}.png`;

/** Drawn with characters: a cell of them takes the place of 48 pixels. */
export const inCharacters = (algorithm: AlgorithmId) =>
  getAlgorithm(algorithm)!.category === "ascii";

/**
 * The specimen for a place as tall as the window. Characters need twice the
 * pixels to draw a face there; dots are easier to see enlarged.
 */
export function largeSpecimen(algorithm: AlgorithmId) {
  const { width, height } = SPECIMEN_SIZE;
  return inCharacters(algorithm)
    ? {
        src: `/bust/${algorithm}-large.png`,
        width: width * 2,
        height: height * 2,
      }
    : { src: specimen(algorithm), width, height };
}

/**
 * What a specimen is made with: 1-bit, white on black, or the palette an
 * algorithm needs to differ from others (Knoll, Yliluoma). Characters are at
 * the font's own size, so a face still reads in them.
 */
export function specimenSettings(
  algorithm: AlgorithmId,
  width: number = SPECIMEN_SIZE.width,
): EditorSettings {
  const { previewPalette }: AlgorithmInfo = getAlgorithm(algorithm)!;
  return {
    ...DEFAULT_SETTINGS,
    algorithm,
    ...ascii({ size: 1 }),
    ...(previewPalette &&
      palette(DEFAULT_SETTINGS, previewPalette.id as PaletteId, "color")),
    // The original is 960 pixels wide.
    scale: width / 960,
  };
}

/** The editor on the bust, with the specimen's settings. */
export const specimenHref = (algorithm: AlgorithmId, width?: number) =>
  `/editor?work=${SPECIMEN_WORK}&${SHARE_PARAM}=${encodeSettings(specimenSettings(algorithm, width))}`;

/** What a specimen shows, for people who can't see it. */
export function specimenAlt(algorithm: AlgorithmId, locale: Locale) {
  const { previewPalette }: AlgorithmInfo = getAlgorithm(algorithm)!;
  const { algorithms, palettes } = panelTexts(locale);
  return shellTexts(locale).specimen(
    algorithms[algorithm],
    previewPalette ? palettes[previewPalette.id as PaletteId] : null,
  );
}
