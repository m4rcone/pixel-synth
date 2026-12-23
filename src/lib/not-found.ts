import type { Locale } from "@/i18n/locale";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";

/**
 * The 404 page's picture: the number, modeled in 3D, drawn by the editor's
 * ASCII with the words it stands for. Two cuts of it, both on empty ground
 * so any crop works. Their scenes are in src/assets/not-found, by id.
 */
export const NOT_FOUND = [
  { id: "narrow", width: 640, height: 240 },
  { id: "wide", width: 960, height: 240 },
] as const;

/** Those words, in each language. */
export const NOT_FOUND_TEXT: Record<Locale, string> = {
  en: "PAGE NOT FOUND ",
  "pt-br": "PÁGINA NÃO ENCONTRADA ",
};

/** The file of a cut, written in a language. */
export const notFoundPicture = (
  id: (typeof NOT_FOUND)[number]["id"],
  locale: Locale,
) => `/not-found-${id}${locale === "en" ? "" : `-${locale}`}.png`;

/** What draws it, over the whole of each scene. */
export const notFoundSettings = (locale: Locale): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  scale: 1,
  algorithm: "ascii",
  ascii: {
    ...DEFAULT_SETTINGS.ascii,
    size: 1,
    set: "text",
    text: NOT_FOUND_TEXT[locale],
  },
  // The ink on the mat it is hung on.
  background: "#0E0E0E",
  tones: {
    ...DEFAULT_SETTINGS.tones,
    highlights: { ...DEFAULT_SETTINGS.tones.highlights, color: "#F2F2F2" },
  },
});
