import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";

/**
 * The 404 page's picture: the number, modeled in 3D, drawn by the editor's
 * ASCII with the words it stands for. Two cuts of it, both on empty ground
 * so any crop works. Their scenes are in src/assets/not-found, by id.
 */
export const NOT_FOUND = [
  { id: "narrow", src: "/not-found-narrow.png", width: 640, height: 240 },
  { id: "wide", src: "/not-found-wide.png", width: 960, height: 240 },
] as const;

export const NOT_FOUND_TEXT = "PAGE NOT FOUND ";

/** What draws it, over the whole of each scene. */
export const notFoundSettings = (): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  scale: 1,
  algorithm: "ascii",
  ascii: {
    ...DEFAULT_SETTINGS.ascii,
    size: 1,
    set: "text",
    text: NOT_FOUND_TEXT,
  },
  // The ink on the mat it is hung on.
  background: "#0E0E0E",
  tones: {
    ...DEFAULT_SETTINGS.tones,
    highlights: { ...DEFAULT_SETTINGS.tones.highlights, color: "#F2F2F2" },
  },
});
