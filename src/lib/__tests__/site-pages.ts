import { ALGORITHMS } from "@/lib/algorithms";
import { effectHref, EFFECTS } from "@/lib/effects";
import { PALETTE_GUIDES } from "@/lib/palette-guides";
import { WORKS } from "@/lib/works";

/**
 * Every page of the site but the editor, by kind and English address: each
 * is in every language, at `localePath()`.
 */
export const SITE = {
  "the home and privacy": ["/", "/privacy"],
  effects: ["/effects", ...EFFECTS.map(({ id }) => effectHref(id))],
  algorithms: [
    "/algorithms",
    ...ALGORITHMS.map(({ slug }) => `/algorithms/${slug}`),
  ],
  palettes: [
    "/palettes",
    ...PALETTE_GUIDES.map(({ slug }) => `/palettes/${slug}`),
  ],
  gallery: ["/gallery", ...WORKS.map(({ slug }) => `/gallery/${slug}`)],
};

/** All of them, and the editor. */
export const PAGES = ["/editor", ...Object.values(SITE).flat()];
