/**
 * What the browser needs on the studio's pages, whichever of them it is on:
 * the question before leaving work behind, the short confirmations, and
 * what opening an image can say.
 */
export const STUDIO = {
  dismiss: "Dismiss",
  undo: "Undo",

  leave: {
    title: "Leave without saving?",
    text: "Leaving discards the image and all its adjustments. Export the image first to keep the result.",
    stay: "Stay",
    leave: "Leave",
  },

  /** A failed render; the editor's alert offers to render again. */
  renderFailed: "Rendering failed. Try a smaller image or another setting.",

  imageAndSettingsReplaced: "Image and settings replaced.",
  imageReplaced: "Image replaced. The settings stay.",
};

export type StudioTexts = typeof STUDIO;
