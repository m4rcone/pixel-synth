/** Ink outline on keyboard focus, for links and custom controls. */
export const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Underlined inline link in ink: a 1 px underline, offset. */
export const textLink = `text-fg decoration-fg/45 hover:decoration-fg underline decoration-1 underline-offset-4 transition-colors ${focusRing}`;
