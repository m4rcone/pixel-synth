/** Blue outline on keyboard focus, for links and custom controls. */
export const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Underlined inline link in the accent blue. */
export const textLink = `text-accent decoration-accent/40 hover:decoration-accent underline underline-offset-4 transition-colors ${focusRing}`;
