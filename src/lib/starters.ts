/**
 * The works the empty editor starts from, one in each of three color modes
 * (RGB, a palette, 1-bit), and where each thumbnail's crop centers.
 */
export const STARTERS = [
  { slug: "jellyfish", focus: "40% 42%" },
  { slug: "whiskers", focus: "33% 54%" },
  { slug: "small-wave", focus: "52% 45%" },
] as const;

export type StarterSlug = (typeof STARTERS)[number]["slug"];
