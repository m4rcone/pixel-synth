/**
 * The effects the site presents, in the order it lists them: what people
 * come looking for, as opposed to the algorithms that make it. Each has a
 * page, /effects/<id> (its copy in effect-guides.ts), and every gallery work
 * belongs to one. An id is a public URL: never change one.
 */
export const EFFECTS = [
  { id: "halftone", name: "Halftone" },
  { id: "risograph", name: "Risograph" },
  { id: "cmyk-halftone", name: "CMYK halftone" },
  { id: "1-bit", name: "1-bit" },
  { id: "pixel-art", name: "Pixel art" },
  { id: "ascii-art", name: "ASCII art" },
  { id: "engraving", name: "Engraving" },
  { id: "dithered-gif", name: "Dithered GIF" },
] as const;

export type Effect = (typeof EFFECTS)[number];
export type EffectId = Effect["id"];

export function getEffect(id: string): Effect | undefined {
  return EFFECTS.find((effect) => effect.id === id);
}

export function effectName(id: EffectId) {
  return EFFECTS.find((effect) => effect.id === id)!.name;
}

export const effectHref = (id: EffectId) => `/effects/${id}`;
