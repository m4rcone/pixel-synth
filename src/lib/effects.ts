import type { Locale } from "@/i18n/locale";
import { localePath } from "@/i18n/paths";

/**
 * The effects the site presents, in the order it lists them: what people
 * come looking for, as opposed to the algorithms that make it. Each has a
 * page, /effects/<id> (its copy in effect-guides.ts; its address in the
 * other languages in i18n/paths.ts), and every gallery work belongs to one.
 * An id is a public URL: never change one.
 */
export const EFFECTS = [
  { id: "halftone", name: { en: "Halftone", "pt-br": "Retícula" } },
  { id: "risograph", name: { en: "Risograph", "pt-br": "Risografia" } },
  {
    id: "cmyk-halftone",
    name: { en: "CMYK halftone", "pt-br": "Retícula CMYK" },
  },
  { id: "1-bit", name: { en: "1-bit", "pt-br": "1-bit" } },
  { id: "pixel-art", name: { en: "Pixel art", "pt-br": "Pixel art" } },
  { id: "ascii-art", name: { en: "ASCII art", "pt-br": "Arte ASCII" } },
  { id: "engraving", name: { en: "Engraving", "pt-br": "Gravura" } },
  {
    id: "dithered-gif",
    name: { en: "Dithered GIF", "pt-br": "GIF com dithering" },
  },
] as const satisfies readonly { id: string; name: Record<Locale, string> }[];

export type Effect = (typeof EFFECTS)[number];
export type EffectId = Effect["id"];

export function getEffect(id: string): Effect | undefined {
  return EFFECTS.find((effect) => effect.id === id);
}

export function effectName(id: EffectId, locale: Locale): string {
  return EFFECTS.find((effect) => effect.id === id)!.name[locale];
}

export const effectHref = (id: EffectId) => `/effects/${id}`;

/** The last part of an effect's address in a language. */
export const effectSlug = (id: EffectId, locale: Locale) =>
  localePath(locale, effectHref(id)).split("/").at(-1)!;

export const effectBySlug = (slug: string, locale: Locale) =>
  EFFECTS.find(({ id }) => effectSlug(id, locale) === slug);
