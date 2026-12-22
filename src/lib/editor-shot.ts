/**
 * The photographs of the editor the home shows: a gallery work open in it, in
 * a window tall enough for the whole panel, and the same on a phone.
 * scripts/editor-shot.mjs takes them again when the editor changes.
 */

export const EDITOR_SHOT_WORK = "kickflip";

/** Each file is there at this size and, where noted, at twice it. */
export const EDITOR_SHOTS = {
  desktop: {
    src: "/editor/desktop.webp",
    src2x: "/editor/desktop@2x.webp",
    width: 1280,
    height: 1314,
  },
  phone: { src: "/editor/phone@2x.webp", width: 390, height: 780 },
} as const;
